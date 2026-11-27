"use client"

import { useEffect, useState } from "react"

interface Meter { usedBytes: number; limitBytes: number; percent: number; level: "ok" | "warning" | "critical"; message: string }
const gb = (b: number) => (b / 1000 ** 3).toFixed(2)

// Free-allowance meter for images and videos. Warns at 70% and 90% and tells the client to delete old or sold listings.
export function StorageMeter() {
  const [m, setM] = useState<Meter | null>(null)
  useEffect(() => { void fetch("/api/admin/storage", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then(setM).catch(() => {}) }, [])
  // Healthy storage lives on the dashboard; only interrupt the listing screens when it needs attention.
  if (!m || m.level === "ok") return null
  const color = m.level === "critical" ? "#b3261e" : m.level === "warning" ? "#c77700" : "#2f7d4f"
  return (
    <div className="mb-5 rounded-xl border border-slate-200 bg-white p-3" role="status">
      <div className="flex justify-between text-sm"><strong>Image and video storage</strong><span>{gb(m.usedBytes)} GB of {gb(m.limitBytes)} GB free ({m.percent}%)</span></div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200"><div style={{ width: `${Math.max(2, m.percent)}%`, background: color, height: "100%" }} /></div>
      <p className="mt-2 text-xs" style={{ color }}>{m.message}</p>
    </div>
  )
}
