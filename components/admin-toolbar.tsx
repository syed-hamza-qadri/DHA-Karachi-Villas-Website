"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"

interface Meter { usedBytes: number; limitBytes: number; percent: number; level: "ok" | "warning" | "critical"; message: string }
const gb = (b: number) => (b / 1000 ** 3).toFixed(2)

// Navigation, role badge, sign-out and the storage meter (free R2 allowance) shown on every admin page.
export function AdminToolbar({ role, onLogout, active }: { role: "owner" | "editor" | null; onLogout: () => void; active: "listings" | "enquiries" | "add" }) {
  const [meter, setMeter] = useState<Meter | null>(null)
  useEffect(() => { void fetch("/api/admin/storage", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then(setMeter).catch(() => {}) }, [])
  const color = meter?.level === "critical" ? "#b3261e" : meter?.level === "warning" ? "#c77700" : "#2f7d4f"
  const link = (href: string, label: string, key: string) => <Link href={href} className={`px-3 py-1.5 rounded-lg text-sm ${active === key ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700"}`}>{label}</Link>

  return (
    <div className="mb-6 space-y-3">
      <div className="flex flex-wrap items-center gap-2 justify-between">
        <div className="flex flex-wrap gap-2">{link("/admin/listings", "Listings", "listings")}{link("/admin/enquiries", "Enquiries", "enquiries")}{link("/add-property", "Add property", "add")}</div>
        <div className="flex items-center gap-3 text-sm text-slate-600">{role ? <span className="capitalize">{role}</span> : null}<Button type="button" variant="outline" size="sm" onClick={onLogout}>Sign out</Button></div>
      </div>
      {meter ? (
        <div className="rounded-xl border border-slate-200 bg-white p-3" role="status">
          <div className="flex justify-between text-sm"><strong>Image and video storage</strong><span>{gb(meter.usedBytes)} GB of {gb(meter.limitBytes)} GB free ({meter.percent}%)</span></div>
          <div className="mt-2 h-2 rounded-full bg-slate-200 overflow-hidden"><div style={{ width: `${Math.max(2, meter.percent)}%`, background: color, height: "100%" }} /></div>
          <p className="mt-2 text-xs" style={{ color }}>{meter.message}</p>
        </div>
      ) : null}
    </div>
  )
}
