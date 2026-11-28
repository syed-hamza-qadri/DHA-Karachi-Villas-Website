"use client"

import { useCallback, useEffect, useState } from "react"
import { Bot, MessageSquare, ShieldAlert, Sparkles } from "lucide-react"
import { BarList, Card, Empty, LineChart, palette, Stat, Tabs } from "@/components/admin/charts"
import { Pagination } from "@/components/pagination"

interface Row { id: number; at: string; page: string | null; question: string; flag: string | null; source: string; answered: boolean; intent: string | null }
interface Data {
  stats: { total: number; today: number; chats: number; answered: number; blocked: number; ai: number; locked: number }
  perDay: { d: string; n: number }[]
  intents: { intent: string; n: number }[]
  flags: { flag: string; n: number }[]
  rows: Row[]
  found: number
}
const SIZE = 25
const intentLabel: Record<string, string> = { search: "Property search", property: "About a listing", contact: "Contact details", hours: "Office hours", faq: "FAQ", viewing: "Viewing request", lead: "Leave details", sell: "List a property", compare: "Compare", similar: "Similar listings", convert: "Converter", greeting: "Greeting", thanks: "Thanks", legal: "Legal or advice", fallback: "Could not answer", ai: "Answered by AI", about: "About us", office: "Office address", social: "Social links", areas: "Areas covered", management: "Management", page: "About this page", guide: "Guides", ack: "Acknowledgement" }
const flagLabel: Record<string, string> = { off_topic: "Off topic", injection: "Attack attempt", sensitive: "Private information", abuse: "Abusive", locked: "Chat was locked", limited: "Too many messages" }
const flagTone: Record<string, string> = { off_topic: "bg-[#fdf1dc] text-[#8a5500]", injection: "bg-[#fdecee] text-[#a22d3d]", sensitive: "bg-[#fdecee] text-[#a22d3d]", abuse: "bg-[#fdecee] text-[#a22d3d]", locked: "bg-[#eef2f5] text-[#4c5f70]", limited: "bg-[#eef2f5] text-[#4c5f70]" }

export default function AssistantPage() {
  const [filter, setFilter] = useState<"all" | "unanswered" | "blocked" | "ai">("all")
  const [page, setPage] = useState(1)
  const [d, setD] = useState<Data | null>(null)
  const [err, setErr] = useState("")
  const load = useCallback(async () => {
    const r = await fetch(`/api/admin/assistant?filter=${filter}&limit=${SIZE}&offset=${(page - 1) * SIZE}`, { cache: "no-store" })
    if (!r.ok) return setErr("Could not load the assistant questions.")
    setErr(""); setD(await r.json())
  }, [filter, page])
  useEffect(() => { void load() }, [load])
  if (err) return <p className="text-red-600">{err}</p>

  const s = d?.stats
  const pct = s && s.total ? Math.round((s.answered / s.total) * 100) : 0
  const unanswered = s ? Math.max(0, s.total - s.answered - s.blocked) : 0
  return (
    <div className="space-y-5">
      <div><h1 className="adm-h1">Assistant</h1><p className="text-sm text-[#667789]">What visitors ask the chat assistant on the website. Only the question is kept (phone numbers and emails are hidden) and it is deleted after 90 days. Questions it could not answer show you what to add to the website.</p></div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Questions asked" value={s?.total ?? 0} hint={`${s?.today ?? 0} today · ${s?.chats ?? 0} visitors`} icon={MessageSquare} tone="navy" spark={d?.perDay.map((x) => x.n)} />
        <Stat label="Answered" value={pct} suffix="%" hint={`${s?.ai ?? 0} by AI, the rest from website facts`} icon={Sparkles} tone="green" />
        <Stat label="Could not answer" value={unanswered} hint="Worth adding to the website or FAQ" icon={Bot} tone="amber" />
        <Stat label="Blocked" value={s?.blocked ?? 0} hint={`${s?.locked ?? 0} chats locked right now`} icon={ShieldAlert} tone="coral" />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2" title="Questions per day" subtitle="Last 14 days"><LineChart data={(d?.perDay ?? []).map((x) => ({ label: x.d, value: x.n }))} color={palette.navy} height={220} /></Card>
        <Card title="What people ask" subtitle="By topic">{d?.intents.length ? <BarList items={d.intents.map((x) => ({ label: intentLabel[x.intent] ?? x.intent, value: x.n }))} color={palette.coral} /> : <Empty text="No questions yet." />}</Card>
      </div>
      <Tabs tabs={[{ id: "all", label: "All" }, { id: "unanswered", label: "Could not answer" }, { id: "blocked", label: "Blocked" }, { id: "ai", label: "AI answers" }]} value={filter} onChange={(v) => { setFilter(v); setPage(1) }} />
      <div className="overflow-x-auto rounded-2xl border border-[#e3e9ee] bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#f4f6f8] text-xs uppercase tracking-wider text-[#667789]"><tr><th className="px-4 py-3">When</th><th className="px-4 py-3">Question</th><th className="px-4 py-3">Page</th><th className="px-4 py-3">Result</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {!d ? <tr><td colSpan={4} className="px-4 py-8 text-center text-[#667789]">Loading...</td></tr> : d.rows.length === 0 ? <tr><td colSpan={4} className="px-4 py-8 text-center text-[#667789]">Nothing here yet.</td></tr> : null}
            {d?.rows.map((r) => (
              <tr key={r.id}>
                <td className="whitespace-nowrap px-4 py-3 text-[#667789]">{new Date(r.at).toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short" })}</td>
                <td className="max-w-md break-words px-4 py-3 font-medium">{r.question}</td>
                <td className="px-4 py-3 text-xs text-[#667789]">{r.page ?? ""}</td>
                <td className="px-4 py-3">{r.flag ? <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${flagTone[r.flag] ?? "bg-[#eef2f5] text-[#4c5f70]"}`}>{flagLabel[r.flag] ?? r.flag}</span> : r.answered ? <span className="rounded-full bg-[#e5f3eb] px-2.5 py-0.5 text-xs font-semibold text-[#2f7d4f]">{r.source === "ai" ? "AI answer" : intentLabel[r.intent ?? ""] ?? "Answered"}</span> : <span className="rounded-full bg-[#fdf1dc] px-2.5 py-0.5 text-xs font-semibold text-[#8a5500]">Could not answer</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination page={page} pageCount={Math.max(1, Math.ceil((d?.found ?? 0) / SIZE))} total={d?.found ?? 0} size={SIZE} label="questions" onChange={(p) => { setPage(p); window.scrollTo({ top: 0, behavior: "smooth" }) }} />
    </div>
  )
}
