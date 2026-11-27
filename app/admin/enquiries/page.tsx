"use client"

import Link from "next/link"
import { useCallback, useEffect, useState } from "react"
import { Mail, MessageCircle, Phone } from "lucide-react"
import { Pagination, paginate } from "@/components/pagination"
import { whatsappLink } from "@/lib/site"

interface Enquiry { id: string; created_at: string; name: string; email: string; phone: string; purpose: string | null; property_type: string | null; message: string; property_id: string | null; status: "new" | "contacted" | "closed" | "spam" }
const digits = (phone: string) => { const d = phone.replace(/\D/g, ""); return d.startsWith("0") ? `92${d.slice(1)}` : d }
const tone: Record<string, string> = { new: "bg-[#c83b4d] text-white", contacted: "bg-[#c77700] text-white", closed: "bg-[#2f7d4f] text-white", spam: "bg-slate-400 text-white" }

export default function EnquiriesPage() {
  const [items, setItems] = useState<Enquiry[]>([])
  const [counts, setCounts] = useState<Record<string, number>>({})
  const [filter, setFilter] = useState("all")
  const [page, setPage] = useState(1)
  const [error, setError] = useState("")
  const load = useCallback(async () => {
    const r = await fetch("/api/admin/enquiries", { cache: "no-store" })
    if (!r.ok) return setError("Could not load enquiries.")
    const d = await r.json(); setItems(d.enquiries); setCounts(d.counts)
  }, [])
  useEffect(() => { void load() }, [load])
  const setStatus = async (id: string, status: Enquiry["status"]) => {
    const r = await fetch(`/api/admin/enquiries/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) })
    if (r.ok) setItems((cur) => cur.map((e) => (e.id === id ? { ...e, status } : e)))
  }
  const shown = items.filter((e) => filter === "all" || e.status === filter)
  const view = paginate(shown, page, 10)
  const mailLink = (e: Enquiry) => `/admin/emails?compose=1&to=${encodeURIComponent(e.email)}&name=${encodeURIComponent(e.name)}&property=${encodeURIComponent(e.property_id ?? "")}&enquiry=${e.id}&subject=${encodeURIComponent("Your enquiry to DHA Karachi Villas")}`

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="adm-h1">Enquiries</h1><p className="text-sm text-[#667789]">Every website enquiry is saved here and emailed to the team.</p></div>
        <div className="flex flex-wrap gap-1.5">
          {["all", "new", "contacted", "closed", "spam"].map((s) => <button key={s} type="button" onClick={() => { setFilter(s); setPage(1) }} className={`rounded-full px-3 py-1.5 text-sm capitalize ${filter === s ? "bg-[#142b3a] text-white" : "bg-white text-[#667789] border border-slate-200"}`}>{s}{s !== "all" && counts[s] ? ` (${counts[s]})` : ""}</button>)}
        </div>
      </div>
      {error ? <p className="text-red-600">{error}</p> : null}
      {shown.length === 0 ? <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-[#667789]">No enquiries to show.</p> : (
        <div className="space-y-3">
          {view.slice.map((e) => (
            <article key={e.id} className="rounded-2xl border border-[#e3e9ee] bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div><div className="flex items-center gap-2"><strong className="text-lg">{e.name}</strong><span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ${tone[e.status]}`}>{e.status}</span></div>
                  <p className="text-xs text-[#667789]">{new Date(e.created_at).toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short" })}{e.purpose ? ` | ${e.purpose}` : ""}{e.property_type ? ` | ${e.property_type}` : ""}{e.property_id ? <> | <Link href={`/properties/${e.property_id}`} target="_blank" className="underline">Property {e.property_id}</Link></> : null}</p></div>
                <select value={e.status} onChange={(ev) => setStatus(e.id, ev.target.value as Enquiry["status"])} className="h-9 rounded-lg border border-slate-300 bg-white px-2 text-sm" aria-label="Status"><option value="new">New</option><option value="contacted">Contacted</option><option value="closed">Closed</option><option value="spam">Spam</option></select>
              </div>
              <p className="mt-3 whitespace-pre-wrap text-sm">{e.message}</p>
              <div className="mt-4 flex flex-wrap gap-2 text-sm">
                <Link href={mailLink(e)} className="inline-flex items-center gap-1.5 rounded-lg bg-[#142b3a] px-3 py-1.5 text-white"><Mail size={14} />Reply by email</Link>
                <a href={`tel:${e.phone}`} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5"><Phone size={14} />{e.phone}</a>
                <a href={whatsappLink().replace(/\/\d+$/, `/${digits(e.phone)}`)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5"><MessageCircle size={14} />WhatsApp</a>
              </div>
            </article>
          ))}
          <Pagination page={view.page} pageCount={view.pageCount} total={view.total} size={10} label="enquiries" onChange={(p) => { setPage(p); window.scrollTo({ top: 0, behavior: "smooth" }) }} />
        </div>
      )}
    </div>
  )
}
