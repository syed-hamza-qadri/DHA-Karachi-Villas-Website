import { NextResponse } from "next/server"
import { z } from "zod"
import { authorize, logAudit } from "@/lib/admin-auth"
import { query } from "@/lib/db"
import { sendMail } from "@/lib/mail"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
const noStore = { "Cache-Control": "no-store" }

export async function GET(req: Request) {
  const auth = await authorize(req)
  if ("response" in auth) return auth.response
  const sp = new URL(req.url).searchParams
  const folder = sp.get("folder") || "inbox"
  const q = (sp.get("q") || "").trim().slice(0, 80)
  const limit = Math.min(100, Math.max(10, Number(sp.get("limit")) || 50))
  const offset = Math.max(0, Number(sp.get("offset")) || 0)
  const where = folder === "sent" ? "direction = 'out'" : folder === "archived" ? "archived" : "direction = 'in' and not archived"
  const rows = await query(
    `select id, direction, from_addr, from_name, to_addrs, cc_addrs, subject, left(coalesce(body_text, ''), 160) preview, status, error, is_read, archived, sent_by, received_at
     from public.emails where ${where} and ($1 = '' or subject ilike '%' || $1 || '%' or from_addr ilike '%' || $1 || '%' or body_text ilike '%' || $1 || '%')
     order by received_at desc limit $2 offset $3`,
    [q, limit, offset],
  )
  const found = (await query<{ n: number }>(`select count(*)::int n from public.emails where ${where} and ($1 = '' or subject ilike '%' || $1 || '%' or from_addr ilike '%' || $1 || '%' or body_text ilike '%' || $1 || '%')`, [q]))[0].n
  const counts = (await query<Record<string, number>>(`select count(*) filter (where direction='in' and not archived and not is_read)::int unread,
      count(*) filter (where direction='in' and not archived)::int inbox, count(*) filter (where direction='out')::int sent, count(*) filter (where archived)::int archived from public.emails`))[0]
  return NextResponse.json({ emails: rows, counts, found, limit }, { headers: noStore })
}

const addr = z.string().trim().toLowerCase().email().max(200)
const sendSchema = z.object({
  accountId: z.enum(["info", "farhan"]),
  to: z.array(addr).min(1).max(20),
  cc: z.array(addr).max(20).default([]),
  bcc: z.array(addr).max(20).default([]),
  subject: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(20000),
  branded: z.boolean().default(true),
  inReplyTo: z.string().max(300).nullable().optional(),
  template: z.string().max(40).nullable().optional(),
  enquiryId: z.string().uuid().nullable().optional(),
})

export async function POST(req: Request) {
  const auth = await authorize(req)
  if ("response" in auth) return auth.response
  const parsed = sendSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check the recipients, subject and message", field: parsed.error.issues[0]?.path.join(".") }, { status: 400, headers: noStore })
  const result = await sendMail({ ...parsed.data, sentBy: auth.session.email })
  await logAudit(auth.session.email, "email-send", "email", result.id ?? null, { from: parsed.data.accountId, to: parsed.data.to.length, cc: parsed.data.cc.length, bcc: parsed.data.bcc.length, ok: result.ok })
  if (!result.ok) return NextResponse.json({ error: result.error ?? "Could not send" }, { status: 502, headers: noStore })
  return NextResponse.json({ ok: true }, { status: 201, headers: noStore })
}
