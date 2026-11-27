"use client"

import { useCallback, useEffect, useState } from "react"
import { Pagination } from "@/components/pagination"

interface Row { id: number; at: string; actor: string; action: string; entity: string; entity_id: string | null; detail: Record<string, unknown> | null }
const labels: Record<string, string> = { login: "Signed in", create: "Added listing", update: "Edited listing", delete: "Deleted listing", "upload-image": "Uploaded photo", "delete-image": "Deleted photo", "email-send": "Sent email", "user-add": "Added team member", "user-update": "Changed team access" }

const SIZE = 25

export default function ActivityPage() {
  const [rows, setRows] = useState<Row[]>([])
  const [actions, setActions] = useState<{ action: string; n: number }[]>([])
  const [meta, setMeta] = useState<{ total: number; last: string | null }>({ total: 0, last: null })
  const [action, setAction] = useState("")
  const [page, setPage] = useState(1)
  const [found, setFound] = useState(0)
  const load = useCallback(async () => {
    const r = await fetch(`/api/admin/activity?limit=${SIZE}&offset=${(page - 1) * SIZE}&action=${encodeURIComponent(action)}`, { cache: "no-store" })
    if (!r.ok) return
    const d = await r.json(); setRows(d.rows); setActions(d.actions); setMeta({ total: d.total, last: d.last }); setFound(d.found ?? d.rows.length)
  }, [action, page])
  useEffect(() => { void load() }, [load])

  return (
    <div className="space-y-5">
      <div><h1 className="adm-h1">Activity log</h1><p className="text-sm text-[#667789]">A permanent record of who changed what. Logging is on: {meta.total} events recorded{meta.last ? `, the latest on ${new Date(meta.last).toLocaleString("en-PK")}` : ""}.</p></div>
      <div className="flex flex-wrap gap-1.5">
        <button type="button" onClick={() => { setAction(""); setPage(1) }} className={`rounded-full px-3 py-1.5 text-sm ${action === "" ? "bg-[#142b3a] text-white" : "border border-slate-200 bg-white text-[#667789]"}`}>All</button>
        {actions.map((a) => <button key={a.action} type="button" onClick={() => { setAction(a.action); setPage(1) }} className={`rounded-full px-3 py-1.5 text-sm ${action === a.action ? "bg-[#142b3a] text-white" : "border border-slate-200 bg-white text-[#667789]"}`}>{labels[a.action] ?? a.action} ({a.n})</button>)}
      </div>
      <div className="overflow-x-auto rounded-2xl border border-[#e3e9ee] bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#f4f6f8] text-xs uppercase tracking-wider text-[#667789]"><tr><th className="px-4 py-3">When</th><th className="px-4 py-3">Who</th><th className="px-4 py-3">What</th><th className="px-4 py-3">Item</th><th className="px-4 py-3">Details</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {rows.length === 0 ? <tr><td colSpan={5} className="px-4 py-8 text-center text-[#667789]">No activity recorded yet.</td></tr> : null}
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="whitespace-nowrap px-4 py-3 text-[#667789]">{new Date(r.at).toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short" })}</td>
                <td className="px-4 py-3">{r.actor}</td>
                <td className="px-4 py-3 font-medium">{labels[r.action] ?? r.action}</td>
                <td className="px-4 py-3 text-[#667789]">{r.entity}{r.entity_id ? ` ${r.entity_id.slice(0, 24)}` : ""}</td>
                <td className="max-w-xs truncate px-4 py-3 text-xs text-[#667789]">{r.detail && Object.keys(r.detail).length ? JSON.stringify(r.detail) : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination page={page} pageCount={Math.max(1, Math.ceil(found / SIZE))} total={found} size={SIZE} label="events" onChange={(p) => { setPage(p); window.scrollTo({ top: 0, behavior: "smooth" }) }} />
    </div>
  )
}
