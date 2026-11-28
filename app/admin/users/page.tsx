"use client"

import { useCallback, useEffect, useState } from "react"
import { UserPlus } from "lucide-react"
import { useAdmin } from "@/components/admin/shell"

interface U { email: string; role: "owner" | "editor"; active: boolean; created_at: string; created_by: string | null; last_login_at: string | null; is_developer: boolean }
const fmt = (iso: string | null) => (iso ? new Date(iso).toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short" }) : "Never")

export default function UsersPage() {
  const { role, email: me } = useAdmin()
  const [users, setUsers] = useState<U[]>([])
  const [email, setEmail] = useState("")
  const [newRole, setNewRole] = useState<"owner" | "editor">("editor")
  const [msg, setMsg] = useState("")
  const [err, setErr] = useState("")
  const [busy, setBusy] = useState(false)
  const load = useCallback(async () => { const r = await fetch("/api/admin/users", { cache: "no-store" }); if (r.ok) setUsers((await r.json()).users) }, [])
  useEffect(() => { if (role === "owner") void load() }, [role, load])

  if (role !== "owner") return <div className="rounded-2xl border border-slate-200 bg-white p-8"><h1 className="text-xl font-semibold">Team access</h1><p className="mt-2 text-sm text-[#667789]">Only an owner can add or remove people. Ask the owner for access changes.</p></div>

  async function add(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr(""); setMsg("")
    const r = await fetch("/api/admin/users", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, role: newRole }) })
    setBusy(false)
    if (!r.ok) return setErr((await r.json().catch(() => null))?.error || "Could not add this person.")
    setEmail(""); setMsg("Access granted. We emailed them how to sign in."); await load()
  }
  async function update(u: U, body: object) {
    setErr(""); setMsg("")
    const r = await fetch(`/api/admin/users/${encodeURIComponent(u.email)}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
    if (!r.ok) return setErr((await r.json().catch(() => null))?.error || "Could not update.")
    await load()
  }

  return (
    <div className="space-y-5">
      <div><h1 className="adm-h1">Team access</h1><p className="text-sm text-[#667789]">Give other people access. Owners can do everything; editors manage listings, enquiries and email but cannot delete listings or manage people.</p></div>
      <form onSubmit={add} className="flex flex-wrap items-end gap-3 rounded-2xl border border-[#e3e9ee] bg-white p-5 shadow-sm">
        <label className="min-w-[14rem] flex-1"><span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#667789]">Email address</span><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm" /></label>
        <label><span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#667789]">Role</span><select value={newRole} onChange={(e) => setNewRole(e.target.value as "owner" | "editor")} className="h-10 rounded-xl border border-slate-300 bg-white px-3 text-sm"><option value="editor">Editor</option><option value="owner">Owner</option></select></label>
        <button type="submit" disabled={busy} className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#142b3a] px-5 text-sm font-semibold text-white disabled:opacity-60"><UserPlus size={16} />{busy ? "Adding..." : "Give access"}</button>
      </form>
      {msg ? <p className="text-sm text-[#2f7d4f]" role="status">{msg}</p> : null}
      {err ? <p className="text-sm text-red-600" role="alert">{err}</p> : null}
      <div className="overflow-x-auto rounded-2xl border border-[#e3e9ee] bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#f4f6f8] text-xs uppercase tracking-wider text-[#667789]"><tr><th className="px-4 py-3">Person</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Last sign-in</th><th className="px-4 py-3">Added by</th><th className="px-4 py-3">Access</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((u) => (
              <tr key={u.email} className={u.active ? "" : "opacity-60"}>
                <td className="px-4 py-3 font-medium">{u.email}{u.email === me ? <span className="ml-2 rounded bg-[#eef2f5] px-1.5 py-0.5 text-[11px] font-normal">you</span> : null}</td>
                <td className="px-4 py-3">{u.is_developer ? <span>Developer</span> : u.email === me ? <span className="capitalize">{u.role}</span> : <select value={u.role} onChange={(e) => update(u, { role: e.target.value })} className="h-9 rounded-lg border border-slate-300 bg-white px-2 text-sm"><option value="editor">Editor</option><option value="owner">Owner</option></select>}</td>
                <td className="px-4 py-3 text-[#667789]">{fmt(u.last_login_at)}</td>
                <td className="px-4 py-3 text-[#667789]">{u.created_by ?? "System"}</td>
                <td className="px-4 py-3">{u.is_developer ? <span className="rounded-lg bg-[#eef2f5] px-3 py-1.5 text-xs font-semibold text-[#4c5f70]">Protected</span> : u.email === me ? <span className="text-[#2f7d4f]">Active</span> : <button type="button" onClick={() => update(u, { active: !u.active })} className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${u.active ? "border border-red-300 text-red-700" : "bg-[#2f7d4f] text-white"}`}>{u.active ? "Remove access" : "Restore access"}</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
