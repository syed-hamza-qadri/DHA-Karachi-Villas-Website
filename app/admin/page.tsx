"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import type { LucideIcon } from "lucide-react"
import { AlertTriangle, ArrowRight, Building2, CheckCircle2, Film, Image as ImageIcon, Mail, MessageSquare, PenSquare, PlusCircle, Gauge } from "lucide-react"
import { BarList, Card, Donut, Empty, LineChart, Stat, Tabs, gradeLcp, palette } from "@/components/admin/charts"
import { useAdmin } from "@/components/admin/shell"
import { getArea } from "@/lib/locations"

interface Dash {
  props: Record<string, number>
  byType: { type: string; n: number }[]
  byArea: { area_slug: string; n: number }[]
  growth: { label: string; value: number }[]
  enquiries: Record<string, number>
  enquiriesDaily: { d: string; n: number }[]
  mail: Record<string, number>
  users: number
  storage: { bytes: number; objects: number }
  recentActivity: { at: string; actor: string; action: string; entity: string; entity_id: string | null }[]
  recentEnquiries: { id: string; created_at: string; name: string; purpose: string | null; status: string }[]
  perf: { path: string; samples: number; lcp_p75: number | null; ttfb: number | null }[]
  logs: { total: number; last: string | null }
}

const ago = (iso: string) => {
  const s = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 1000))
  if (s < 90) return "just now"
  if (s < 3600) return `${Math.round(s / 60)} min ago`
  if (s < 86400) return `${Math.round(s / 3600)} h ago`
  return `${Math.round(s / 86400)} d ago`
}
const gb = (b: number) => (b / 1000 ** 3).toFixed(2)
const verb: Record<string, string> = { login: "Signed in", "property-create": "Added a listing", "property-update": "Edited a listing", "property-delete": "Deleted a listing", "email-send": "Sent an email", "user-add": "Added a team member", "user-update": "Changed team access" }
const greeting = () => { const h = new Date().getHours(); return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening" }

type Icon = LucideIcon

export default function DashboardPage() {
  const { role } = useAdmin()
  const [d, setD] = useState<Dash | null>(null)
  const [err, setErr] = useState("")
  const [trend, setTrend] = useState<"listings" | "enquiries">("listings")
  const [split, setSplit] = useState<"status" | "purpose" | "type">("status")
  const [recent, setRecent] = useState<"activity" | "enquiries">("activity")
  useEffect(() => { void fetch("/api/admin/dashboard", { cache: "no-store" }).then(async (r) => (r.ok ? setD(await r.json()) : setErr("Could not load the dashboard."))).catch(() => setErr("Could not load the dashboard.")) }, [])

  if (err) return <p className="text-red-600">{err}</p>
  if (!d) return (
    <div className="space-y-4" aria-busy="true">
      <div className="adm-skeleton h-40 rounded-3xl" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="adm-skeleton h-32 rounded-3xl" />)}</div>
      <div className="adm-skeleton h-72 rounded-3xl" />
    </div>
  )
  const p = d.props
  const pct = Math.min(100, (d.storage.bytes / 10e9) * 100)
  const slow = d.perf.filter((r) => (r.lcp_p75 ?? 0) > 2500).length

  const todo: { text: string; href: string; tone: string; tint: string; icon: Icon }[] = []
  if (d.enquiries.new > 0) todo.push({ text: `${d.enquiries.new} new ${d.enquiries.new === 1 ? "enquiry" : "enquiries"} waiting`, href: "/admin/enquiries", tone: palette.green, tint: "#e5f3eb", icon: MessageSquare })
  if (d.mail.unread > 0) todo.push({ text: `${d.mail.unread} unread ${d.mail.unread === 1 ? "email" : "emails"}`, href: "/admin/emails", tone: palette.amber, tint: "#fdf1dc", icon: Mail })
  if (d.mail.failed > 0) todo.push({ text: `${d.mail.failed} ${d.mail.failed === 1 ? "email" : "emails"} could not be sent`, href: "/admin/emails", tone: palette.coral, tint: "#fdecee", icon: AlertTriangle })
  if (pct >= 70) todo.push({ text: `Storage is ${pct.toFixed(0)}% full. Delete old or sold listings`, href: "/admin/properties", tone: pct >= 90 ? palette.coral : palette.amber, tint: pct >= 90 ? "#fdecee" : "#fdf1dc", icon: AlertTriangle })
  if (slow > 0) todo.push({ text: `${slow} ${slow === 1 ? "page is" : "pages are"} loading slowly`, href: "/admin/performance", tone: palette.amber, tint: "#fdf1dc", icon: Gauge })

  const donut = split === "status"
    ? { value: p.total, label: "properties", slices: [
        { label: "Available", value: p.active, color: palette.green }, { label: "Under offer", value: p.under_offer, color: palette.amber },
        { label: "Sold", value: p.sold, color: palette.coral }, { label: "Rented", value: p.rented, color: palette.soft }, { label: "Hidden", value: p.hidden, color: "#9aa8b5" } ] }
    : split === "purpose"
      ? { value: p.total, label: "listings", slices: [{ label: "For sale", value: p.for_sale, color: palette.navy }, { label: "For rent", value: p.for_rent, color: palette.coral }] }
      : { value: p.total, label: "listings", slices: d.byType.slice(0, 5).map((t, i) => ({ label: t.type, value: t.n, color: [palette.navy, palette.coral, palette.green, palette.amber, "#9aa8b5"][i] })) }

  return (
    <div className="space-y-5">
      {/* Hero */}
      <section className="adm-rise relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#142b3a] via-[#1b3a4e] to-[#274457] p-6 text-white sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-[#c83b4d]/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-white/10 blur-3xl" />
        <div className="relative">
          <p className="text-sm text-white/70">{new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">{greeting()}, welcome back</h1>
          <p className="mt-1 max-w-xl text-sm text-white/75">{todo.length ? `${todo.length} ${todo.length === 1 ? "thing needs" : "things need"} your attention today.` : "Everything is running smoothly. Nothing needs your attention."}</p>
          <div className="mt-5 flex flex-wrap gap-2.5">
            <Link href="/admin/properties/new" className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-[#142b3a] transition hover:-translate-y-0.5 hover:shadow-lg"><PlusCircle size={16} />Add property</Link>
            <Link href="/admin/emails" className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2.5 text-sm font-semibold text-white ring-1 ring-white/25 transition hover:-translate-y-0.5 hover:bg-white/25"><PenSquare size={16} />Write an email</Link>
            <Link href="/admin/enquiries" className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2.5 text-sm font-semibold text-white ring-1 ring-white/25 transition hover:-translate-y-0.5 hover:bg-white/25"><MessageSquare size={16} />See enquiries</Link>
          </div>
        </div>
      </section>

      {/* Needs attention */}
      {todo.length ? (
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {todo.map((t) => (
            <Link key={t.text} href={t.href} className="adm-rise group flex items-center gap-3 rounded-2xl border border-[#e8edf1] bg-white px-4 py-3 text-sm font-semibold shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl" style={{ background: t.tint, color: t.tone }}><t.icon size={17} /></span>
              <span className="flex-1">{t.text}</span><ArrowRight size={16} className="text-[#9aa8b5] transition group-hover:translate-x-1 group-hover:text-[#142b3a]" />
            </Link>
          ))}
        </div>
      ) : (
        <div className="adm-rise flex items-center gap-3 rounded-2xl border border-[#cfe7d9] bg-[#f1f9f4] px-4 py-3 text-sm font-semibold text-[#2f7d4f]"><CheckCircle2 size={18} />All clear. No new enquiries, no unread mail, storage is healthy.</div>
      )}

      {/* Numbers */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Properties" value={p.total} hint={`${p.for_sale} for sale · ${p.for_rent} for rent`} icon={Building2} tone="navy" href="/admin/properties" spark={d.growth.map((g) => g.value)} />
        <Stat label="Photos" value={p.images} hint={`about ${p.total ? Math.round(p.images / p.total) : 0} per listing`} icon={ImageIcon} tone="coral" />
        <Stat label="Videos" value={p.videos} hint={p.videos ? "on listings" : "none added yet"} icon={Film} tone="amber" />
        <Stat label="Enquiries this week" value={d.enquiries.last7} hint={`${d.enquiries.total} in total`} icon={MessageSquare} tone="green" href="/admin/enquiries" spark={d.enquiriesDaily.map((e) => e.n)} />
      </div>

      {/* Charts */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2" title={trend === "listings" ? "Listings over time" : "Enquiries, last 30 days"} subtitle="Hover or touch the line to see exact numbers" action={<Tabs tabs={[{ id: "listings", label: "Listings" }, { id: "enquiries", label: "Enquiries" }]} value={trend} onChange={setTrend} />}>
          {trend === "listings"
            ? <LineChart key="l" data={d.growth} color={palette.navy} height={340} />
            : <LineChart key="e" data={d.enquiriesDaily.map((e) => ({ label: e.d, value: e.n }))} color={palette.coral} height={340} />}
        </Card>
        <Card title="Breakdown" action={<Tabs tabs={[{ id: "status", label: "Status" }, { id: "purpose", label: "Sale/Rent" }, { id: "type", label: "Type" }]} value={split} onChange={setSplit} />}>
          <Donut key={split} centerValue={donut.value} centerLabel={donut.label} slices={donut.slices} />
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Top areas" subtitle="Where your listings are">
          <BarList items={d.byArea.slice(0, 6).map((a) => ({ label: getArea(a.area_slug)?.name ?? a.area_slug, value: a.n }))} color={palette.coral} />
        </Card>
        <Card title="Recent" action={<Tabs tabs={[{ id: "activity", label: "Activity" }, { id: "enquiries", label: "Enquiries" }]} value={recent} onChange={setRecent} />}>
          {recent === "activity"
            ? (d.recentActivity.length ? <ul className="space-y-3 text-sm">{d.recentActivity.slice(0, 6).map((a, i) => <li key={i} className="flex justify-between gap-2"><span className="min-w-0"><span className="block truncate font-semibold">{verb[a.action] ?? a.action}</span><span className="block truncate text-xs text-[#667789]">{a.actor}</span></span><span className="shrink-0 text-xs text-[#667789]">{ago(a.at)}</span></li>)}</ul> : <Empty />)
            : (d.recentEnquiries.length ? <ul className="space-y-3 text-sm">{d.recentEnquiries.map((e) => <li key={e.id} className="flex justify-between gap-2"><span className="min-w-0 truncate font-semibold">{e.name}{e.purpose ? <span className="font-normal text-[#667789]"> · {e.purpose}</span> : null}</span><span className="shrink-0 text-xs text-[#667789]">{ago(e.created_at)}</span></li>)}</ul> : <Empty text="No enquiries yet." />)}
          <Link href={recent === "activity" ? "/admin/activity" : "/admin/enquiries"} className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#c83b4d] hover:underline">See all<ArrowRight size={13} /></Link>
        </Card>
        <Card title="Health check" subtitle="Quick look at the essentials">
          <ul className="space-y-4 text-sm">
            <li>
              <div className="mb-1.5 flex justify-between"><span className="font-semibold">Storage</span><span className="text-[#667789]">{gb(d.storage.bytes)} of 10 GB</span></div>
              <div className="h-2.5 overflow-hidden rounded-full bg-[#eef2f5]"><div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${Math.max(2, pct)}%`, background: pct >= 90 ? palette.coral : pct >= 70 ? palette.amber : palette.green }} /></div>
            </li>
            <li className="flex items-center justify-between"><span className="font-semibold">Activity log</span><span className="rounded-full bg-[#e5f3eb] px-2.5 py-0.5 text-xs font-semibold text-[#2f7d4f]">On · {d.logs.total} events</span></li>
            <li className="flex items-center justify-between"><span className="font-semibold">Team</span>{role === "owner" ? <Link href="/admin/users" className="text-[#142b3a] hover:underline">{d.users} {d.users === 1 ? "person" : "people"}</Link> : <span>{d.users} people</span>}</li>
            <li className="flex items-center justify-between"><span className="font-semibold">Page speed</span>
              {d.perf.length ? <Link href="/admin/performance" className="rounded-full px-2.5 py-0.5 text-xs font-semibold text-white" style={{ background: slow ? palette.amber : palette.green }}>{slow ? `${slow} slow` : gradeLcp(d.perf[0].lcp_p75).label}</Link> : <span className="text-xs text-[#667789]">Waiting for visitors</span>}
            </li>
          </ul>
        </Card>
      </div>
    </div>
  )
}
