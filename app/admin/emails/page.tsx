"use client"

import { Suspense, useCallback, useEffect, useMemo, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Archive, ArchiveRestore, CornerUpLeft, Inbox, Mail, MailOpen, PenSquare, RefreshCw, Search, Send, X } from "lucide-react"
import { useAdmin } from "@/components/admin/shell"
import { Pagination } from "@/components/pagination"
import { emailTemplates, fillTemplate, getTemplate } from "@/lib/email-templates"
import { getMailAccount, mailAccounts } from "@/lib/mail-accounts"

interface Row { id: string; direction: "in" | "out"; from_addr: string; from_name: string | null; to_addrs: string[]; cc_addrs: string[]; subject: string; preview: string; status: string; error: string | null; is_read: boolean; archived: boolean; sent_by: string | null; received_at: string }
interface Full extends Row { bcc_addrs: string[]; body_text: string | null; body_html: string | null; message_id: string | null }
interface Draft { accountId: "info" | "farhan"; to: string[]; cc: string[]; bcc: string[]; subject: string; body: string; branded: boolean; inReplyTo: string | null; enquiryId: string | null; template: string | null; name: string; property: string }

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const when = (iso: string) => new Date(iso).toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short" })
const blank = (over: Partial<Draft> = {}): Draft => ({ accountId: "info", to: [], cc: [], bcc: [], subject: "", body: "", branded: true, inReplyTo: null, enquiryId: null, template: null, name: "", property: "", ...over })

function Chips({ label, values, onChange, placeholder }: { label: string; values: string[]; onChange: (v: string[]) => void; placeholder?: string }) {
  const [text, setText] = useState("")
  const [bad, setBad] = useState(false)
  const commit = () => {
    const parts = text.split(/[,\s;]+/).map((p) => p.trim().toLowerCase()).filter(Boolean)
    if (!parts.length) return
    const ok = parts.filter((p) => emailRe.test(p)), nope = parts.filter((p) => !emailRe.test(p))
    if (ok.length) onChange(Array.from(new Set([...values, ...ok])))
    setBad(nope.length > 0); setText(nope.join(" "))
  }
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#667789]">{label}</span>
      <div className={`flex flex-wrap items-center gap-1.5 rounded-xl border bg-white px-2 py-1.5 ${bad ? "border-red-400" : "border-slate-300"}`}>
        {values.map((v) => <span key={v} className="inline-flex items-center gap-1 rounded-full bg-[#eef2f5] px-2.5 py-1 text-xs">{v}<button type="button" aria-label={`Remove ${v}`} onClick={() => onChange(values.filter((x) => x !== v))}><X size={12} /></button></span>)}
        <input value={text} onChange={(e) => { setText(e.target.value); setBad(false) }} onBlur={commit} onKeyDown={(e) => { if (["Enter", ",", " ", ";"].includes(e.key)) { e.preventDefault(); commit() } else if (e.key === "Backspace" && !text && values.length) onChange(values.slice(0, -1)) }} placeholder={values.length ? "" : placeholder} className="min-w-[10rem] flex-1 bg-transparent px-1 py-1 text-sm outline-none" />
      </div>
      {bad ? <span className="mt-1 block text-xs text-red-600">That does not look like an email address.</span> : null}
    </label>
  )
}

function Compose({ initial, onClose, onSent }: { initial: Draft; onClose: () => void; onSent: () => void }) {
  const [d, setD] = useState<Draft>(initial)
  const [more, setMore] = useState(initial.cc.length > 0 || initial.bcc.length > 0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const account = getMailAccount(d.accountId)!
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((cur) => ({ ...cur, [k]: v }))

  const applyTemplate = (id: string) => {
    const t = getTemplate(id)
    if (!t) return
    setD((cur) => ({ ...cur, template: id === "blank" ? null : id, subject: id === "blank" ? cur.subject : fillTemplate(t.subject, cur), body: id === "blank" ? cur.body : fillTemplate(t.body, cur) }))
  }
  async function send() {
    setError("")
    if (!d.to.length) return setError("Add at least one recipient in To.")
    if (!d.subject.trim()) return setError("Add a subject.")
    if (!d.body.trim()) return setError("Write a message.")
    setBusy(true)
    const res = await fetch("/api/admin/emails", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ accountId: d.accountId, to: d.to, cc: d.cc, bcc: d.bcc, subject: d.subject, body: d.body, branded: d.branded, inReplyTo: d.inReplyTo, template: d.template, enquiryId: d.enquiryId }) })
    setBusy(false)
    if (!res.ok) return setError((await res.json().catch(() => null))?.error || "Could not send the message.")
    onSent()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label="Compose email">
      <div className="flex max-h-[95vh] w-full max-w-3xl flex-col rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3"><h2 className="text-base font-semibold">New message</h2><button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 hover:bg-slate-100"><X size={18} /></button></div>
        <div className="space-y-3 overflow-y-auto px-5 py-4">
          <label className="block"><span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#667789]">From</span>
            <select value={d.accountId} onChange={(e) => set("accountId", e.target.value as Draft["accountId"])} className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm">{mailAccounts.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}</select></label>
          <Chips label="To" values={d.to} onChange={(v) => set("to", v)} placeholder="name@example.com" />
          <button type="button" onClick={() => setMore((m) => !m)} className="text-xs font-medium text-[#c83b4d] underline">{more ? "Hide" : "Show"} Cc, Bcc and more options</button>
          {more ? (
            <div className="space-y-3 rounded-xl bg-[#f4f6f8] p-3">
              <Chips label="Cc" values={d.cc} onChange={(v) => set("cc", v)} placeholder="Copy to" />
              <Chips label="Bcc" values={d.bcc} onChange={(v) => set("bcc", v)} placeholder="Hidden copy to" />
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block"><span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#667789]">Recipient name (for templates)</span><input value={d.name} onChange={(e) => set("name", e.target.value)} className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm" /></label>
                <label className="block"><span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#667789]">Property (for templates)</span><input value={d.property} onChange={(e) => set("property", e.target.value)} className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm" /></label>
              </div>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={d.branded} onChange={(e) => set("branded", e.target.checked)} />Use the DHA Karachi Villas letterhead</label>
            </div>
          ) : null}
          <label className="block"><span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#667789]">Template</span>
            <select value={d.template ?? "blank"} onChange={(e) => applyTemplate(e.target.value)} className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm">{emailTemplates.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}</select></label>
          <label className="block"><span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#667789]">Subject</span><input value={d.subject} onChange={(e) => set("subject", e.target.value)} maxLength={200} className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm" /></label>
          <label className="block"><span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#667789]">Message</span><textarea value={d.body} onChange={(e) => set("body", e.target.value)} rows={10} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm" /></label>
          <pre className="whitespace-pre-wrap rounded-xl bg-[#f4f6f8] p-3 text-xs text-[#667789]">{account.signature}</pre>
          {error ? <p className="text-sm text-red-600" role="alert">{error}</p> : null}
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-slate-200 px-5 py-3">
          <span className="text-xs text-[#667789]">Replies arrive in this inbox at {account.address}.</span>
          <div className="flex gap-2"><button type="button" onClick={onClose} className="rounded-xl border border-slate-300 px-4 py-2 text-sm">Cancel</button><button type="button" onClick={send} disabled={busy} className="inline-flex items-center gap-2 rounded-xl bg-[#142b3a] px-5 py-2 text-sm font-semibold text-white disabled:opacity-60"><Send size={15} />{busy ? "Sending..." : "Send"}</button></div>
        </div>
      </div>
    </div>
  )
}

const MAIL_PAGE = 25

function EmailsInner() {
  const { refreshBadges } = useAdmin()
  const router = useRouter()
  const sp = useSearchParams()
  const [folder, setFolder] = useState<"inbox" | "sent" | "archived">("inbox")
  const [rows, setRows] = useState<Row[]>([])
  const [counts, setCounts] = useState<Record<string, number>>({})
  const [q, setQ] = useState("")
  const [page, setPage] = useState(1)
  const [found, setFound] = useState(0)
  const [sel, setSel] = useState<Full | null>(null)
  const [syncing, setSyncing] = useState(false)
  const [note, setNote] = useState("")
  const [compose, setCompose] = useState<Draft | null>(null)

  const load = useCallback(async (f = folder, query = q, p = page) => {
    const r = await fetch(`/api/admin/emails?folder=${f}&q=${encodeURIComponent(query)}&limit=${MAIL_PAGE}&offset=${(p - 1) * MAIL_PAGE}`, { cache: "no-store" })
    if (!r.ok) return
    const d = await r.json()
    setRows(d.emails); setCounts(d.counts); setFound(d.found ?? d.emails.length); refreshBadges()
  }, [folder, q, page, refreshBadges])

  const sync = useCallback(async (silent = false) => {
    setSyncing(true); if (!silent) setNote("")
    const r = await fetch("/api/admin/emails/sync", { method: "POST" })
    const d = await r.json().catch(() => ({}))
    setSyncing(false)
    if (!r.ok) { if (!silent) setNote(d.error || "Could not check for new mail."); return }
    if (!silent) setNote(d.added ? `${d.added} new message${d.added === 1 ? "" : "s"} received.` : "Inbox is up to date.")
    await load()
  }, [load])

  useEffect(() => { void load().then(() => sync(true)) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { void load(folder, q, 1) }, [folder]) // eslint-disable-line react-hooks/exhaustive-deps

  // Pre-filled composer from the enquiries page (?compose=1&to=...&name=...&property=...&enquiry=...)
  useEffect(() => {
    if (sp.get("compose") !== "1") return
    const to = (sp.get("to") || "").toLowerCase()
    setCompose(blank({ to: emailRe.test(to) ? [to] : [], name: sp.get("name") || "", property: sp.get("property") || "", subject: sp.get("subject") || "", enquiryId: sp.get("enquiry") || null }))
    router.replace("/admin/emails")
  }, [sp, router])

  const open = async (id: string) => {
    const r = await fetch(`/api/admin/emails/${id}`, { cache: "no-store" })
    if (!r.ok) return
    setSel((await r.json()).email)
    setRows((cur) => cur.map((x) => (x.id === id ? { ...x, is_read: true } : x)))
    refreshBadges()
  }
  const patch = async (id: string, body: object) => { await fetch(`/api/admin/emails/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); setSel(null); await load() }
  const reply = (m: Full) => setCompose(blank({
    accountId: m.direction === "out" ? ((mailAccounts.find((a) => a.address === m.from_addr)?.id ?? "info") as Draft["accountId"]) : "info",
    to: [m.direction === "in" ? m.from_addr : m.to_addrs[0]].filter(Boolean),
    subject: /^re:/i.test(m.subject) ? m.subject : `Re: ${m.subject}`,
    body: `\n\nOn ${when(m.received_at)}, ${m.from_name || m.from_addr} wrote:\n${(m.body_text || "").split("\n").map((l) => `> ${l}`).join("\n")}`,
    inReplyTo: m.message_id,
  }))
  const tabs = useMemo(() => [{ id: "inbox" as const, label: "Inbox", icon: Inbox, n: counts.unread }, { id: "sent" as const, label: "Sent", icon: Send, n: 0 }, { id: "archived" as const, label: "Archived", icon: Archive, n: 0 }], [counts.unread])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="adm-h1">Emails</h1><p className="text-sm text-[#667789]">Send and receive as info@dhakv.com (company) or farhan@dhakv.com (personal).</p></div>
        <div className="flex gap-2">
          <button type="button" onClick={() => sync(false)} disabled={syncing} className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm disabled:opacity-60"><RefreshCw size={15} className={syncing ? "animate-spin" : ""} />Check for new mail</button>
          <button type="button" onClick={() => setCompose(blank())} className="inline-flex items-center gap-2 rounded-xl bg-[#142b3a] px-4 py-2 text-sm font-semibold text-white"><PenSquare size={15} />Compose</button>
        </div>
      </div>
      {note ? <p className="text-sm text-[#2f7d4f]" role="status">{note}</p> : null}

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:h-[calc(100vh-14rem)] lg:min-h-[28rem] lg:grid-cols-[24rem_minmax(0,1fr)]">
        <div className="flex min-h-0 flex-col rounded-3xl border border-[#e8edf1] bg-white shadow-sm">
          <div className="flex gap-1 border-b border-slate-200 p-2">
            {tabs.map(({ id, label, icon: Icon, n }) => <button key={id} type="button" onClick={() => { setFolder(id); setSel(null); setPage(1) }} className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-sm ${folder === id ? "bg-[#142b3a] text-white" : "text-[#667789] hover:bg-slate-100"}`}><Icon size={15} />{label}{n ? <span className="rounded-full bg-[#c83b4d] px-1.5 text-[10px] font-bold text-white">{n}</span> : null}</button>)}
          </div>
          <form className="relative border-b border-slate-200 p-2" onSubmit={(e) => { e.preventDefault(); setPage(1); void load(folder, q, 1) }}><Search size={15} className="absolute left-5 top-5 text-[#667789]" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search mail" aria-label="Search mail" className="h-10 w-full rounded-lg bg-[#f4f6f8] pl-9 pr-3 text-sm outline-none" /></form>
          <ul className="max-h-[60vh] min-h-0 divide-y divide-slate-100 overflow-y-auto lg:max-h-none lg:flex-1">
            {rows.length === 0 ? <li className="p-8 text-center text-sm text-[#667789]">{folder === "inbox" ? "No messages yet. Mail sent to info@dhakv.com appears here." : "Nothing here."}</li> : null}
            {rows.map((r) => (
              <li key={r.id}>
                <button type="button" onClick={() => open(r.id)} className={`block w-full px-4 py-3 text-left hover:bg-[#f4f6f8] ${sel?.id === r.id ? "bg-[#f4f6f8]" : ""}`}>
                  <div className="flex items-center justify-between gap-2"><span className={`truncate text-sm ${!r.is_read && r.direction === "in" ? "font-bold" : ""}`}>{r.direction === "out" ? `To: ${r.to_addrs[0] ?? ""}` : r.from_name || r.from_addr}</span><span className="shrink-0 text-[11px] text-[#667789]">{when(r.received_at)}</span></div>
                  <div className={`truncate text-sm ${!r.is_read && r.direction === "in" ? "font-semibold" : "text-[#142b3a]"}`}>{r.subject || "(no subject)"}</div>
                  <div className="truncate text-xs text-[#667789]">{r.status === "failed" ? <span className="text-red-600">Failed: {r.error}</span> : r.preview}</div>
                </button>
              </li>
            ))}
          </ul>
          <Pagination compact page={page} pageCount={Math.max(1, Math.ceil(found / MAIL_PAGE))} total={found} size={MAIL_PAGE} label="messages" onChange={(p) => { setPage(p); setSel(null); void load(folder, q, p) }} />
        </div>

        <div className="min-h-[24rem] min-w-0 overflow-y-auto rounded-3xl border border-[#e8edf1] bg-white p-5 shadow-sm lg:min-h-0">
          {!sel ? <div className="flex h-full min-h-[20rem] flex-col items-center justify-center text-center text-[#667789]"><Mail size={34} /><p className="mt-2 text-sm">Select a message to read it.</p></div> : (
            <article>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0"><h2 className="break-words text-lg font-semibold">{sel.subject || "(no subject)"}</h2>
                  <p className="mt-1 text-sm"><strong>{sel.from_name || sel.from_addr}</strong> <span className="text-[#667789]">&lt;{sel.from_addr}&gt;</span></p>
                  <p className="text-xs text-[#667789]">To: {sel.to_addrs.join(", ")}{sel.cc_addrs.length ? ` | Cc: ${sel.cc_addrs.join(", ")}` : ""}{sel.bcc_addrs?.length ? ` | Bcc: ${sel.bcc_addrs.join(", ")}` : ""} | {when(sel.received_at)}{sel.sent_by ? ` | sent by ${sel.sent_by}` : ""}</p></div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => reply(sel)} className="inline-flex items-center gap-1.5 rounded-lg bg-[#142b3a] px-3 py-1.5 text-sm text-white"><CornerUpLeft size={14} />Reply</button>
                  {sel.direction === "in" ? <button type="button" onClick={() => patch(sel.id, { is_read: false })} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"><MailOpen size={14} />Unread</button> : null}
                  <button type="button" onClick={() => patch(sel.id, { archived: !sel.archived })} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-sm">{sel.archived ? <ArchiveRestore size={14} /> : <Archive size={14} />}{sel.archived ? "Restore" : "Archive"}</button>
                </div>
              </div>
              <hr className="my-4" />
              {sel.direction === "in" && sel.body_html
                ? <iframe title="Message" sandbox="" srcDoc={sel.body_html} className="h-[26rem] w-full rounded-lg border border-slate-200 bg-white lg:h-[calc(100vh-24rem)]" />
                : <pre className="whitespace-pre-wrap break-words font-sans text-sm leading-relaxed">{sel.body_text || "(empty message)"}</pre>}
            </article>
          )}
        </div>
      </div>
      {compose ? <Compose initial={compose} onClose={() => setCompose(null)} onSent={() => { setCompose(null); setNote("Message sent."); setFolder("sent"); void load("sent", "") }} /> : null}
    </div>
  )
}

export default function EmailsPage() {
  return <Suspense fallback={null}><EmailsInner /></Suspense>
}
