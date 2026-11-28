"use client"

import { useEffect, useState } from "react"
import { Card, Empty, gradeLcp, palette } from "@/components/admin/charts"
import { useAdmin } from "@/components/admin/shell"

interface P { path: string; samples: number; ttfb: number | null; lcp_p75: number | null; load: number | null; mobile: number }
const sec = (ms: number | null) => (ms == null ? "-" : `${(ms / 1000).toFixed(2)} s`)

export default function PerformancePage() {
  const { developer } = useAdmin()
  const [days, setDays] = useState(7)
  const [pages, setPages] = useState<P[] | null>(null)
  useEffect(() => { if (!developer) return; setPages(null); void fetch(`/api/admin/performance?days=${days}`, { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((d) => setPages(d?.pages ?? [])).catch(() => setPages([])) }, [days, developer])
  const total = pages?.reduce((a, p) => a + p.samples, 0) ?? 0
  if (!developer) return <div className="rounded-2xl border border-slate-200 bg-white p-8"><h1 className="text-xl font-semibold">Not available</h1><p className="mt-2 text-sm text-[#667789]">This page is only for the developer account.</p></div>

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="adm-h1">Page speed</h1><p className="text-sm text-[#667789]">Measured in real visitors&apos; browsers (no personal data). LCP is how long the main content takes to appear.</p></div>
        <div className="flex gap-1.5">{[1, 7, 30].map((d) => <button key={d} type="button" onClick={() => setDays(d)} className={`rounded-full px-3 py-1.5 text-sm ${days === d ? "bg-[#142b3a] text-white" : "border border-slate-200 bg-white text-[#667789]"}`}>{d === 1 ? "24 hours" : `${d} days`}</button>)}</div>
      </div>
      <Card title="How to read this" subtitle={`${total} page loads measured in this period`}>
        <div className="flex flex-wrap gap-4 text-sm">
          <span><i className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full" style={{ background: palette.green }} />Good: main content under 2.5 s</span>
          <span><i className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full" style={{ background: palette.amber }} />Needs work: 2.5 to 4 s</span>
          <span><i className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full" style={{ background: palette.coral }} />Slow: over 4 s</span>
        </div>
        <p className="mt-2 text-xs text-[#667789]">LCP shown is the 75th percentile (what 3 in 4 visitors experience or better). TTFB is how fast the server replies.</p>
      </Card>
      <div className="overflow-x-auto rounded-2xl border border-[#e3e9ee] bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#f4f6f8] text-xs uppercase tracking-wider text-[#667789]"><tr><th className="px-4 py-3">Page</th><th className="px-4 py-3">Loads</th><th className="px-4 py-3">Main content (LCP)</th><th className="px-4 py-3">Server reply (TTFB)</th><th className="px-4 py-3">Fully loaded</th><th className="px-4 py-3">On phones</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {pages === null ? <tr><td colSpan={6} className="px-4 py-8 text-center text-[#667789]">Loading...</td></tr> : null}
            {pages && pages.length === 0 ? <tr><td colSpan={6} className="p-0"><Empty text="No speed samples yet. They appear after visitors open pages on the live website." /></td></tr> : null}
            {pages?.map((p) => { const g = gradeLcp(p.lcp_p75); return (
              <tr key={p.path}>
                <td className="px-4 py-3 font-medium">{p.path}</td><td className="px-4 py-3">{p.samples}</td>
                <td className="px-4 py-3"><span className="rounded-full px-2 py-0.5 text-xs font-semibold text-white" style={{ background: g.color }}>{sec(p.lcp_p75)}</span> <span className="text-xs text-[#667789]">{g.label}</span></td>
                <td className="px-4 py-3">{sec(p.ttfb)}</td><td className="px-4 py-3">{sec(p.load)}</td><td className="px-4 py-3">{Math.round((p.mobile / p.samples) * 100)}%</td>
              </tr>) })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
