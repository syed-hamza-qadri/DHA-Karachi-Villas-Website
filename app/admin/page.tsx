"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { BarList, Card, Donut, Empty, LineChart, Stat, gradeLcp, palette } from "@/components/admin/charts"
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

export default function DashboardPage() {
  const { email, role } = useAdmin()
  const [d, setD] = useState<Dash | null>(null)
  const [err, setErr] = useState("")
  useEffect(() => { void fetch("/api/admin/dashboard", { cache: "no-store" }).then(async (r) => (r.ok ? setD(await r.json()) : setErr("Could not load the dashboard."))).catch(() => setErr("Could not load the dashboard.")) }, [])

  if (err) return <p className="text-red-600">{err}</p>
  if (!d) return <div className="flex min-h-[50vh] items-center justify-center"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#c83b4d]" /></div>
  const p = d.props
  const pct = Math.min(100, (d.storage.bytes / 10e9) * 100)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <p className="text-sm text-[#667789]">Welcome back, {email}. Here is how the business looks right now.</p>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Properties" value={p.total} hint={`${p.active} available`} href="/admin/properties" />
        <Stat label="For sale / rent" value={`${p.for_sale} / ${p.for_rent}`} hint="listings by purpose" />
        <Stat label="Images" value={p.images} hint="photos on listings" tone="coral" />
        <Stat label="Videos" value={p.videos} hint={p.videos ? "on listings" : "none added yet"} tone="coral" />
        <Stat label="New enquiries" value={d.enquiries.new} hint={`${d.enquiries.total} total, ${d.enquiries.last7} this week`} tone="green" href="/admin/enquiries" />
        <Stat label="Unread emails" value={d.mail.unread} hint={`${d.mail.inbox} received, ${d.mail.sent} sent`} tone="amber" href="/admin/emails" />
        <Stat label="Team members" value={d.users} hint="with admin access" href={role === "owner" ? "/admin/users" : undefined} />
        <Stat label="Storage used" value={`${gb(d.storage.bytes)} GB`} hint={`of 10 GB free (${pct.toFixed(1)}%)`} tone={pct >= 90 ? "coral" : pct >= 70 ? "amber" : "green"} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Listings by status" subtitle="Where every property stands">
          <Donut centerValue={p.total} centerLabel="properties" slices={[
            { label: "Available", value: p.active, color: palette.green },
            { label: "Under offer", value: p.under_offer, color: palette.amber },
            { label: "Sold", value: p.sold, color: palette.coral },
            { label: "Rented", value: p.rented, color: palette.soft },
            { label: "Hidden (draft)", value: p.hidden, color: palette.grey },
          ]} />
        </Card>
        <Card title="Sale and rent" subtitle="Split of all listings">
          <Donut centerValue={p.total} centerLabel="listings" slices={[{ label: "For sale", value: p.for_sale, color: palette.navy }, { label: "For rent", value: p.for_rent, color: palette.coral }]} />
        </Card>
        <Card title="Listings over time" subtitle="Total properties by month added">
          <LineChart data={d.growth} color={palette.navy} />
        </Card>
        <Card title="Enquiries, last 30 days" subtitle="New website enquiries per day">
          <LineChart data={d.enquiriesDaily.map((e) => ({ label: e.d, value: e.n }))} color={palette.coral} />
        </Card>
        <Card title="Top areas" subtitle="Properties per area">
          <BarList items={d.byArea.map((a) => ({ label: getArea(a.area_slug)?.name ?? a.area_slug, value: a.n }))} />
        </Card>
        <Card title="Property types">
          <BarList items={d.byType.map((t) => ({ label: t.type, value: t.n }))} color={palette.coral} />
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Page speed" subtitle="Slowest-first look at the busiest pages (last 7 days)" action={<Link href="/admin/performance" className="whitespace-nowrap text-xs text-[#c83b4d] underline">All pages</Link>}>
          {d.perf.length ? (
            <ul className="space-y-2 text-sm">{d.perf.slice(0, 6).map((r) => { const g = gradeLcp(r.lcp_p75); return <li key={r.path} className="flex items-center justify-between gap-2"><span className="truncate">{r.path}</span><span className="shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold text-white" style={{ background: g.color }}>{r.lcp_p75 != null ? `${(r.lcp_p75 / 1000).toFixed(1)} s` : "no data"}</span></li> })}</ul>
          ) : <Empty text="Speed samples appear here as visitors load pages." />}
        </Card>
        <Card title="Recent activity" subtitle={`${d.logs.total} events recorded${d.logs.last ? `, latest ${ago(d.logs.last)}` : ""}`} action={<Link href="/admin/activity" className="text-xs text-[#c83b4d] underline">Full log</Link>}>
          {d.recentActivity.length ? <ul className="space-y-2 text-sm">{d.recentActivity.map((a, i) => <li key={i} className="flex justify-between gap-2"><span className="truncate"><strong>{a.action}</strong> {a.entity}{a.entity_id ? ` ${a.entity_id.slice(0, 12)}` : ""}<span className="block text-xs text-[#667789]">{a.actor}</span></span><span className="shrink-0 text-xs text-[#667789]">{ago(a.at)}</span></li>)}</ul> : <Empty />}
        </Card>
        <Card title="Latest enquiries" action={<Link href="/admin/enquiries" className="text-xs text-[#c83b4d] underline">All enquiries</Link>}>
          {d.recentEnquiries.length ? <ul className="space-y-2 text-sm">{d.recentEnquiries.map((e) => <li key={e.id} className="flex justify-between gap-2"><span className="truncate"><strong>{e.name}</strong>{e.purpose ? ` (${e.purpose})` : ""}</span><span className="shrink-0 text-xs text-[#667789]">{ago(e.created_at)}</span></li>)}</ul> : <Empty text="No enquiries yet." />}
        </Card>
      </div>
    </div>
  )
}
