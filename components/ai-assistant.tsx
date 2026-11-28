"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { BotMessageSquare, MessageCircle, RotateCcw, Send, ShieldAlert, X } from "lucide-react"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { MediaImage } from "@/components/media-image"
import { whatsappLink } from "@/lib/site"
import type { AssistantAction, AssistantReply, ChatTurn, CompareTable, PropertyCard } from "@/lib/assistant/types"

interface Msg {
  role: "assistant" | "visitor"
  text: string
  cards?: PropertyCard[]
  compare?: CompareTable
  actions?: AssistantAction[]
  tone?: "normal" | "warning" | "locked"
}

const SESSION_KEY = "dhakv-assistant-session"
const LOCK_KEY = "dhakv-assistant-lock"

const newSession = () => {
  const bytes = new Uint8Array(16)
  try { crypto.getRandomValues(bytes) } catch { for (let i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256) }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")
}

function chipsFor(path: string): string[] {
  const p = path.replace(/\/+$/, "") || "/"
  if (p.startsWith("/properties/")) return ["Price and size", "Key features", "Request a viewing", "Similar properties"]
  if (p === "/properties") return ["Help me search", "Houses for rent", "Plots for sale"]
  if (p.startsWith("/areas") || p === "/dha-phase-6" || p === "/dha-phase-8") return ["Show listings here", "Contact the team"]
  if (p === "/sell") return ["How do I list?", "What details do you need?"]
  if (p === "/contact") return ["Office hours", "Where is the office?"]
  if (p === "/faq") return ["How do I request a viewing?", "Do you give legal advice?"]
  return ["Find a property", "List my property", "Request a viewing", "Contact the team"]
}

const opening = (path: string): Msg => ({
  role: "assistant",
  text: path.startsWith("/properties/")
    ? "Assalam o Alaikum. Ask me anything about this property: price, size, features, location, or request a viewing. Availability is always confirmed by a person."
    : "Assalam o Alaikum. I can help you find properties, answer questions about a listing, and connect you with the team. Availability is always confirmed by a person.",
})

export function AiAssistant() {
  const path = usePathname() || "/"
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState("")
  const [messages, setMessages] = useState<Msg[]>(() => [opening("/")])
  const [busy, setBusy] = useState(false)
  const [lockUntil, setLockUntil] = useState(0)
  const [now, setNow] = useState(() => Date.now())
  const [leadFor, setLeadFor] = useState<{ index: number; mode: "enquiry" | "viewing"; propertyId?: string } | null>(null)
  const sessionRef = useRef("")
  const scroller = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const started = useRef(false)

  // anonymous browser session (kept only in this browser) and a lock that survives a page reload
  useEffect(() => {
    try {
      let s = localStorage.getItem(SESSION_KEY)
      if (!s || !/^[a-f0-9]{32}$/.test(s)) { s = newSession(); localStorage.setItem(SESSION_KEY, s) }
      sessionRef.current = s
      const l = Number(localStorage.getItem(LOCK_KEY) || 0)
      if (l > Date.now()) setLockUntil(l)
    } catch { sessionRef.current = sessionRef.current || newSession() }
  }, [])
  useEffect(() => { if (!started.current) { started.current = true; setMessages([opening(path)]) } }, [path])

  const locked = lockUntil > now
  useEffect(() => {
    if (lockUntil <= Date.now()) return
    const t = window.setInterval(() => { const n = Date.now(); setNow(n); if (n >= lockUntil) { setLockUntil(0); try { localStorage.removeItem(LOCK_KEY) } catch {} window.clearInterval(t) } }, 1000)
    return () => window.clearInterval(t)
  }, [lockUntil])

  useEffect(() => {
    if (!open || !scroller.current) return
    const f = window.requestAnimationFrame(() => scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" }))
    return () => window.cancelAnimationFrame(f)
  }, [messages, open, busy, leadFor])
  useEffect(() => { if (open && !locked) window.setTimeout(() => inputRef.current?.focus(), 60) }, [open, locked])

  const history = useCallback((list: Msg[]): ChatTurn[] => list.slice(-6).map((m) => ({ role: m.role === "visitor" ? "user" : "assistant", text: m.text.slice(0, 400) })), [])

  const send = useCallback(async (text: string) => {
    const message = text.trim().slice(0, 500)
    if (!message || busy || locked) return
    setDraft(""); setLeadFor(null)
    const before = messages
    setMessages((m) => [...m, { role: "visitor", text: message }])
    setBusy(true)
    try {
      const res = await fetch("/api/assistant", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message, history: history(before.slice(before[0]?.role === "assistant" ? 1 : 0)), path, session: sessionRef.current }) })
      const data = (await res.json()) as AssistantReply
      if (data.lockUntil) { setLockUntil(data.lockUntil); setNow(Date.now()); try { localStorage.setItem(LOCK_KEY, String(data.lockUntil)) } catch {} }
      setMessages((m) => [...m, { role: "assistant", text: data.reply || "Sorry, I could not answer that.", cards: data.cards, compare: data.compare, actions: data.actions, tone: data.tone }])
    } catch {
      setMessages((m) => [...m, { role: "assistant", text: "I could not reach the server. Please check your connection, or call or WhatsApp the team.", actions: [{ kind: "whatsapp", label: "WhatsApp the team", href: whatsappLink() }] }])
    } finally {
      setBusy(false)
    }
  }, [busy, locked, messages, path, history])

  function reset() { setMessages([opening(path)]); setDraft(""); setLeadFor(null) }

  const mins = Math.max(0, Math.ceil((lockUntil - now) / 1000))
  const countdown = `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`
  const chips = useMemo(() => chipsFor(path), [path])
  const lastIsAssistant = messages[messages.length - 1]?.role === "assistant"
  const waText = useMemo(() => {
    const asked = messages.filter((m) => m.role === "visitor").slice(-2).map((m) => m.text).join(" / ")
    return asked ? `Hi, I was chatting on your website and asked: ${asked.slice(0, 200)}` : "Hi, I would like to know more about your properties."
  }, [messages])

  return <aside className={`catalog-ai${open ? " is-open" : ""}`} aria-label="DHA Assistant">
    {open ? <div className="catalog-ai-panel" role="dialog" aria-modal="false" aria-labelledby="catalog-ai-title">
      <header className="catalog-ai-panel-header"><div className="catalog-ai-avatar"><BotMessageSquare size={19} /></div><div><strong id="catalog-ai-title">DHA Assistant</strong></div><button type="button" onClick={() => setOpen(false)} aria-label="Close DHA Assistant"><X size={18} /></button></header>
      <div className="catalog-ai-messages" ref={scroller} aria-live="polite">
        {messages.map((m, i) => <div key={i} className={`catalog-ai-message ${m.role}${m.tone === "warning" ? " is-warning" : ""}${m.tone === "locked" ? " is-locked" : ""}`}>
          <p>{m.text}</p>
          {m.cards?.length ? <div className="catalog-ai-cards">{m.cards.map((c) => <Link key={c.id} href={c.url} className="catalog-ai-card" onClick={() => setOpen(false)}>
            <span className="catalog-ai-card-img">{c.image ? <MediaImage src={c.image} alt="" sizes="80px" width={80} height={80} className="w-full h-full object-cover" /> : null}</span>
            <span className="catalog-ai-card-body"><strong>{c.priceText}</strong><span>{c.title}</span><em>{c.location}{c.beds ? ` · ${c.beds} bed` : ""}{c.baths ? ` · ${c.baths} bath` : ""}{c.size ? ` · ${c.size}` : ""}</em></span>
          </Link>)}</div> : null}
          {m.compare ? <div className="catalog-ai-compare" role="table" aria-label="Comparison"><div className="row head" role="row"><span role="columnheader" /> {m.compare.heads.map((h) => <b key={h} role="columnheader">{h}</b>)}</div>{m.compare.rows.map((r) => <div className="row" role="row" key={r.label}><span role="rowheader">{r.label}</span>{r.values.map((v, j) => <span key={j} role="cell">{v}</span>)}</div>)}</div> : null}
          {m.actions?.length ? <div className="catalog-ai-actions">{m.actions.map((a, k) => a.kind === "lead"
            ? <button type="button" key={k} onClick={() => setLeadFor({ index: i, mode: a.mode, propertyId: a.propertyId })}>{a.label}</button>
            : a.kind === "link" && a.href.startsWith("/") ? <Link key={k} href={a.href} onClick={() => setOpen(false)}>{a.label}</Link>
            : <a key={k} href={a.href} target={a.href.startsWith("tel:") ? undefined : "_blank"} rel="noopener noreferrer">{a.label}</a>)}</div> : null}
          {leadFor?.index === i ? <LeadForm mode={leadFor.mode} propertyId={leadFor.propertyId} context={messages.filter((x) => x.role === "visitor").slice(-3).map((x) => x.text.slice(0, 280))} onDone={(text) => { setLeadFor(null); setMessages((x) => [...x, { role: "assistant", text }]) }} onCancel={() => setLeadFor(null)} /> : null}
        </div>)}
        {busy ? <div className="catalog-ai-typing" role="status" aria-label="DHA Assistant is typing"><i /><i /><i /></div> : null}
      </div>
      {locked ? <div className="catalog-ai-lockbar" role="status"><ShieldAlert size={15} /><span>Chat paused. Back in <b>{countdown}</b></span><a href={whatsappLink(waText)} target="_blank" rel="noopener noreferrer">WhatsApp the team</a></div> : <>
        {lastIsAssistant && !busy ? <div className="catalog-ai-quick" aria-label="Quick questions">{chips.map((c) => <button type="button" key={c} onClick={() => void send(c)}>{c}</button>)}</div> : null}
        <form className="catalog-ai-composer" onSubmit={(e) => { e.preventDefault(); void send(draft) }}>
          <input ref={inputRef} value={draft} maxLength={500} onChange={(e) => setDraft(e.target.value)} placeholder={busy ? "DHA Assistant is typing..." : "Type your question"} aria-label="Ask DHA Assistant" disabled={busy} autoComplete="off" />
          <button type="submit" aria-label="Send message" disabled={busy || !draft.trim()}><Send size={17} /></button>
        </form>
      </>}
      <div className="catalog-ai-foot"><button type="button" className="catalog-ai-reset" onClick={reset}><RotateCcw size={13} />Start over</button><a href={whatsappLink(waText)} target="_blank" rel="noopener noreferrer">Continue on WhatsApp</a></div>
    </div> : null}
    <a className="catalog-wa" href={whatsappLink("Hello DHA Karachi Villas, I would like to enquire about a property.")} target="_blank" rel="noopener noreferrer" aria-label="Chat with DHA Karachi Villas on WhatsApp">
      <svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true"><path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.22 3.08.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.69.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35zM12.04 2C6.52 2 2.05 6.47 2.05 11.99c0 1.76.46 3.48 1.34 4.99L2 22l5.14-1.35a9.95 9.95 0 0 0 4.9 1.25h.01c5.52 0 9.99-4.47 9.99-9.99C22.04 6.47 17.56 2 12.04 2zm0 18.15h-.01a8.3 8.3 0 0 1-4.23-1.16l-.3-.18-3.05.8.82-2.97-.2-.31a8.3 8.3 0 0 1-1.27-4.42c0-4.58 3.73-8.31 8.31-8.31 2.22 0 4.3.87 5.87 2.44a8.26 8.26 0 0 1 2.43 5.88c0 4.58-3.73 8.31-8.37 8.31z" /></svg>
    </a>
    <button className="catalog-ai-assistant" type="button" onClick={() => setOpen((v) => !v)} aria-label={open ? "Close DHA Assistant" : "Open DHA Assistant"} aria-expanded={open} data-label={open ? "Close assistant" : "Ask DHA Assistant"}>
      <span className="catalog-ai-orb" aria-hidden="true"><MessageCircle size={23} strokeWidth={1.9} /></span>
    </button>
  </aside>
}

function LeadForm({ mode, propertyId, context, onDone, onCancel }: { mode: "enquiry" | "viewing"; propertyId?: string; context: string[]; onDone: (text: string) => void; onCancel: () => void }) {
  const [f, setF] = useState({ name: "", phone: "", email: "", preferred: "", website: "" })
  const [state, setState] = useState<"idle" | "sending" | "error">("idle")
  const [error, setError] = useState("")
  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setState("sending"); setError("")
    try {
      const res = await fetch("/api/assistant/lead", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...f, mode, propertyId: propertyId ?? null, context }) })
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string }
      if (!res.ok || !data.ok) { setState("error"); setError(data.error || "Could not send. Please try again, or WhatsApp the team."); return }
      onDone(mode === "viewing" ? "Thank you. Your viewing request has been sent to the team. They will confirm availability and contact you soon." : "Thank you. The team has your details and will contact you soon.")
    } catch {
      setState("error"); setError("Could not send. Please try again, or WhatsApp the team.")
    }
  }
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF((v) => ({ ...v, [k]: e.target.value }))
  return <form className="catalog-ai-lead" onSubmit={submit}>
    <input type="text" name="website" value={f.website} onChange={set("website")} tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: "absolute", left: "-10000px", width: 1, height: 1, opacity: 0 }} />
    <label>Name<input required minLength={2} maxLength={80} value={f.name} onChange={set("name")} autoComplete="name" placeholder="Your name" /></label>
    <label>Phone<input required inputMode="tel" maxLength={30} value={f.phone} onChange={set("phone")} autoComplete="tel" placeholder="03xx xxxxxxx" /></label>
    <label>Email (optional)<input type="email" maxLength={200} value={f.email} onChange={set("email")} autoComplete="email" placeholder="you@email.com" /></label>
    {mode === "viewing" ? <label>Preferred day and time<input maxLength={120} value={f.preferred} onChange={set("preferred")} placeholder="For example Saturday afternoon" /></label> : null}
    <small>Your details go to the DHA Karachi Villas team only.</small>
    {error ? <p className="catalog-ai-lead-error" role="alert">{error}</p> : null}
    <div><button type="submit" disabled={state === "sending"}>{state === "sending" ? "Sending..." : mode === "viewing" ? "Send viewing request" : "Send my details"}</button><button type="button" className="ghost" onClick={onCancel}>Cancel</button></div>
  </form>
}
