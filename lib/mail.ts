import "server-only"
import crypto from "node:crypto"
import { query } from "@/lib/db"
import { formatFrom, getMailAccount } from "@/lib/mail-accounts"
import { escapeHtml, rateLimit } from "@/lib/security"

const RESEND = "https://api.resend.com"
const headers = () => ({ Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" })
export const mailConfigured = () => Boolean(process.env.RESEND_API_KEY)
export const MAX_RECIPIENTS = 20
// Mail received before the fresh start for the client (2026-11-28) belongs to testing and is never imported into the mailbox.
export const MAIL_SYNC_SINCE = new Date("2026-11-28T06:20:00Z").getTime()
export const DAILY_SEND_CAP = 80 // keeps us inside Resend's free allowance (100 per day)

export interface SendInput {
  accountId: string
  to: string[]
  cc?: string[]
  bcc?: string[]
  subject: string
  body: string
  branded: boolean
  inReplyTo?: string | null
  template?: string | null
  enquiryId?: string | null
  sentBy: string
}

/** Plain text to simple HTML paragraphs (all user text is escaped). */
const toParagraphs = (text: string) =>
  text.split(/\n{2,}/).map((p) => `<p style="margin:0 0 14px">${escapeHtml(p).replace(/\n/g, "<br>")}</p>`).join("")

function buildHtml(body: string, signature: string, branded: boolean) {
  const content = `${toParagraphs(body)}<p style="margin:22px 0 0;color:#667789;font-size:13px">${escapeHtml(signature).replace(/\n/g, "<br>")}</p>`
  if (!branded) return `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#142b3a">${content}</div>`
  return `<!doctype html><html><body style="margin:0;background:#f4f6f8;font-family:Arial,Helvetica,sans-serif;color:#142b3a"><div style="max-width:600px;margin:0 auto;background:#fff"><div style="background:#142b3a;color:#fff;padding:18px 26px"><div style="font-size:12px;letter-spacing:2px;color:#f3c7cc">DHA KARACHI VILLAS</div></div><div style="padding:26px;font-size:15px;line-height:1.6">${content}</div></div></body></html>`
}

export async function sendMail(input: SendInput): Promise<{ ok: boolean; id?: string; error?: string }> {
  const account = getMailAccount(input.accountId)
  if (!account) return { ok: false, error: "Unknown sender account" }
  if (!mailConfigured()) return { ok: false, error: "Email is not configured" }
  const to = input.to, cc = input.cc ?? [], bcc = input.bcc ?? []
  if (to.length + cc.length + bcc.length > MAX_RECIPIENTS) return { ok: false, error: `At most ${MAX_RECIPIENTS} recipients per message` }
  if (!(await rateLimit("mail-send-day", "all", DAILY_SEND_CAP, 86400))) return { ok: false, error: "Daily sending limit reached. Try again tomorrow." }

  const html = buildHtml(input.body, account.signature, input.branded)
  const text = `${input.body}\n\n${account.signature}`
  const messageId = `<${crypto.randomUUID()}@dhakv.com>`
  const extra: Record<string, string> = { "Message-ID": messageId }
  if (input.inReplyTo) {
    // Mail apps thread by In-Reply-To plus the References chain, so include the parent's own parent when we know it.
    const parent = (await query<{ in_reply_to: string | null }>("select in_reply_to from public.emails where message_id = $1 limit 1", [input.inReplyTo]).catch(() => []))[0]
    extra["In-Reply-To"] = input.inReplyTo
    extra["References"] = [parent?.in_reply_to, input.inReplyTo].filter(Boolean).join(" ")
  }

  let resendId: string | null = null
  let error: string | null = null
  try {
    const res = await fetch(`${RESEND}/emails`, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({ from: formatFrom(account), to, cc: cc.length ? cc : undefined, bcc: bcc.length ? bcc : undefined, subject: input.subject, html, text, reply_to: account.address, headers: extra }),
    })
    const data = (await res.json().catch(() => ({}))) as { id?: string; message?: string }
    if (res.ok) resendId = data.id ?? null
    else error = data.message || `Resend responded ${res.status}`
  } catch {
    error = "Network error while sending"
  }

  await query(
    `insert into public.emails (direction, resend_id, message_id, in_reply_to, from_addr, from_name, to_addrs, cc_addrs, bcc_addrs, reply_to, subject, body_text, body_html, status, error, is_read, sent_by, template, enquiry_id, received_at)
     values ('out', $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, true, $15, $16, $17, now())`,
    [resendId, messageId, input.inReplyTo ?? null, account.address, account.name, to, cc, bcc, account.address, input.subject, input.body, html, error ? "failed" : "sent", error, input.sentBy, input.template ?? null, input.enquiryId ?? null],
  )
  return error ? { ok: false, error } : { ok: true, id: resendId ?? undefined }
}

// ---- inbound ---------------------------------------------------------------------------------------
const parseAddr = (v: unknown): { addr: string; name: string | null } => {
  const s = String(v ?? "")
  const m = s.match(/^\s*"?([^"<]*?)"?\s*<([^>]+)>\s*$/)
  return m ? { addr: m[2].trim().toLowerCase(), name: m[1].trim() || null } : { addr: s.trim().toLowerCase(), name: null }
}
const addrList = (v: unknown): string[] => (Array.isArray(v) ? v : v ? [v] : []).map((x) => parseAddr(x).addr).filter(Boolean)

/** Pulls newly received messages from Resend's Receiving API into Neon (idempotent by Resend id). */
export async function syncInbox(): Promise<{ checked: number; added: number; error?: string }> {
  if (!mailConfigured()) return { checked: 0, added: 0, error: "Email is not configured" }
  let checked = 0, added = 0, after: string | undefined
  try {
    for (let page = 0; page < 3; page++) {
      const res = await fetch(`${RESEND}/emails/receiving?limit=50${after ? `&after=${after}` : ""}`, { headers: headers() })
      if (!res.ok) return { checked, added, error: `Resend responded ${res.status}` }
      const list = (await res.json()) as { data?: { id: string; created_at?: string }[]; has_more?: boolean }
      const items = (list.data ?? []).filter((i) => !(i.created_at && new Date(i.created_at).getTime() < MAIL_SYNC_SINCE))
      checked += items.length
      const known = items.length ? (await query<{ resend_id: string }>("select resend_id from public.emails where resend_id = any($1::text[])", [items.map((i) => i.id)])).map((r) => r.resend_id) : []
      for (const item of items.filter((i) => !known.includes(i.id))) {
        const r = await fetch(`${RESEND}/emails/receiving/${item.id}`, { headers: headers() })
        if (!r.ok) continue
        const d = (await r.json()) as Record<string, unknown>
        const from = parseAddr(d.from)
        const h = (d.headers ?? {}) as Record<string, unknown>
        const inReplyTo = typeof h["in-reply-to"] === "string" ? (h["in-reply-to"] as string) : null
        const when = d.created_at ? new Date(String(d.created_at)).toISOString() : new Date().toISOString()
        const rows = await query(
          `insert into public.emails (direction, resend_id, message_id, in_reply_to, from_addr, from_name, to_addrs, cc_addrs, subject, body_text, body_html, status, is_read, received_at)
           values ('in', $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'received', false, $11) on conflict (resend_id) do nothing returning id`,
          [item.id, (d.message_id as string) ?? null, inReplyTo, from.addr, from.name, addrList(d.to), addrList(d.cc), String(d.subject ?? ""), (d.text as string) ?? null, (d.html as string) ?? null, when],
        )
        added += rows.length
      }
      if (!list.has_more || !items.length) break
      after = items[items.length - 1].id
    }
  } catch {
    return { checked, added, error: "Could not reach the mail service" }
  }
  return { checked, added }
}

/** Verifies a Resend (Svix) webhook signature: HMAC-SHA256 of "id.timestamp.body" with the base64 secret. */
export function verifyWebhook(rawBody: string, h: Headers, secret: string): boolean {
  const id = h.get("svix-id"), ts = h.get("svix-timestamp"), sig = h.get("svix-signature")
  if (!id || !ts || !sig) return false
  if (Math.abs(Date.now() / 1000 - Number(ts)) > 300) return false
  const key = Buffer.from(secret.replace(/^whsec_/, ""), "base64")
  const expected = crypto.createHmac("sha256", key).update(`${id}.${ts}.${rawBody}`).digest("base64")
  return sig.split(" ").some((part) => {
    const v = part.split(",")[1] ?? ""
    return v.length === expected.length && crypto.timingSafeEqual(Buffer.from(v), Buffer.from(expected))
  })
}
