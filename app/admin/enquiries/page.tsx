"use client"

import { useCallback, useEffect, useState } from "react"
import { AdminLogin } from "@/components/admin-login"
import { AdminToolbar } from "@/components/admin-toolbar"
import { whatsappLink } from "@/lib/site"

interface Enquiry {
  id: string
  created_at: string
  name: string
  email: string
  phone: string
  purpose: string | null
  property_type: string | null
  message: string
  property_id: string | null
  status: "new" | "contacted" | "closed" | "spam"
  notes: string | null
}

const whatsappDigits = (phone: string) => {
  const d = phone.replace(/\D/g, "")
  return d.startsWith("0") ? `92${d.slice(1)}` : d
}

export default function AdminEnquiriesPage() {
  const [state, setState] = useState<"checking" | "in" | "out">("checking")
  const [role, setRole] = useState<"owner" | "editor" | null>(null)
  const [items, setItems] = useState<Enquiry[]>([])
  const [filter, setFilter] = useState<string>("all")
  const [error, setError] = useState("")

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/enquiries", { cache: "no-store" })
    if (res.status === 401) return setState("out")
    if (!res.ok) return setError("Could not load enquiries.")
    setItems((await res.json()).enquiries)
  }, [])

  useEffect(() => {
    void fetch("/api/admin/me", { cache: "no-store" }).then((r) => r.json()).then(async (me) => {
      setRole(me?.role ?? null)
      if (me?.authenticated) { setState("in"); await load() } else setState("out")
    }).catch(() => setState("out"))
  }, [load])

  async function setStatus(id: string, status: Enquiry["status"]) {
    const res = await fetch(`/api/admin/enquiries/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) })
    if (res.ok) setItems((cur) => cur.map((e) => (e.id === id ? { ...e, status } : e)))
  }
  async function logout() {
    await fetch("/api/admin/auth/logout", { method: "POST" })
    setState("out")
  }

  if (state === "checking") return <div className="dha-admin-shell container mx-auto px-4 py-8"><div className="flex items-center justify-center min-h-[400px]"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary" /></div></div>
  if (state === "out") return <AdminLogin onSuccess={(r) => { setRole(r); setState("in"); void load() }} />

  const shown = items.filter((e) => filter === "all" || e.status === filter)
  return (
    <div className="dha-admin-shell container mx-auto px-4 py-8">
      <AdminToolbar role={role} onLogout={logout} active="enquiries" />
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div><h1 className="text-3xl font-bold text-slate-900">Enquiries</h1><p className="text-slate-600 mt-1">Messages from the website contact forms. Every enquiry is saved here and emailed to the team.</p></div>
        <select value={filter} onChange={(e) => setFilter(e.target.value)} className="h-10 rounded-xl border border-slate-300 px-3 bg-white" aria-label="Filter by status">
          <option value="all">All</option><option value="new">New</option><option value="contacted">Contacted</option><option value="closed">Closed</option><option value="spam">Spam</option>
        </select>
      </div>
      {error ? <p className="text-red-600">{error}</p> : null}
      {shown.length === 0 ? <p className="text-slate-600">No enquiries to show.</p> : (
        <div className="space-y-4">
          {shown.map((e) => (
            <article key={e.id} className="rounded-2xl bg-white p-5 shadow border border-slate-100">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <strong className="text-lg text-slate-900">{e.name}</strong>
                  <p className="text-sm text-slate-500">{new Date(e.created_at).toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short" })}{e.purpose ? ` · ${e.purpose}` : ""}{e.property_type ? ` · ${e.property_type}` : ""}{e.property_id ? ` · Property ${e.property_id}` : ""}</p>
                </div>
                <select value={e.status} onChange={(ev) => setStatus(e.id, ev.target.value as Enquiry["status"])} className="h-9 rounded-lg border border-slate-300 px-2 bg-white text-sm" aria-label="Status">
                  <option value="new">New</option><option value="contacted">Contacted</option><option value="closed">Closed</option><option value="spam">Spam</option>
                </select>
              </div>
              <p className="mt-3 whitespace-pre-wrap text-slate-800">{e.message}</p>
              <div className="mt-3 flex flex-wrap gap-4 text-sm">
                <a className="underline" href={`mailto:${e.email}?subject=${encodeURIComponent("Your enquiry to DHA Karachi Villas")}`}>Reply by email</a>
                <a className="underline" href={`tel:${e.phone}`}>Call {e.phone}</a>
                <a className="underline" href={whatsappLink().replace(/\/\d+$/, `/${whatsappDigits(e.phone)}`)} target="_blank" rel="noopener noreferrer">WhatsApp</a>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
