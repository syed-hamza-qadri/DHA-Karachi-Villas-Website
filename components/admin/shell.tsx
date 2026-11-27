"use client"

import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react"
import { Building2, ExternalLink, Gauge, LayoutDashboard, LogOut, Mail, Menu, MessageSquare, ScrollText, Users, X } from "lucide-react"
import { AdminLogin } from "@/components/admin-login"

type Role = "owner" | "editor"
interface AdminContext { email: string; role: Role; unread: number; refreshBadges: () => void; logout: () => Promise<void> }
const Ctx = createContext<AdminContext | null>(null)
export const useAdmin = () => {
  const c = useContext(Ctx)
  if (!c) throw new Error("useAdmin must be used inside AdminShell")
  return c
}

const nav = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/properties", label: "Properties", icon: Building2 },
  { href: "/admin/emails", label: "Emails", icon: Mail, badge: true },
  { href: "/admin/enquiries", label: "Enquiries", icon: MessageSquare },
  { href: "/admin/users", label: "Team access", icon: Users, owner: true },
  { href: "/admin/activity", label: "Activity log", icon: ScrollText },
  { href: "/admin/performance", label: "Page speed", icon: Gauge },
]

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() || ""
  const [state, setState] = useState<"checking" | "in" | "out">("checking")
  const [me, setMe] = useState<{ email: string; role: Role } | null>(null)
  const [unread, setUnread] = useState(0)
  const [open, setOpen] = useState(false)

  const refreshBadges = useCallback(() => {
    void fetch("/api/admin/emails?folder=inbox&limit=10", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((d) => d && setUnread(d.counts?.unread ?? 0)).catch(() => {})
  }, [])

  useEffect(() => {
    void fetch("/api/admin/me", { cache: "no-store" }).then((r) => r.json()).then((d) => {
      if (d?.authenticated) { setMe({ email: d.email, role: d.role }); setState("in"); refreshBadges() } else setState("out")
    }).catch(() => setState("out"))
  }, [refreshBadges])
  useEffect(() => { setOpen(false) }, [pathname])
  useEffect(() => {
    if (state !== "in") return
    const t = window.setInterval(refreshBadges, 60000)
    return () => window.clearInterval(t)
  }, [state, refreshBadges])

  const logout = useCallback(async () => {
    await fetch("/api/admin/auth/logout", { method: "POST" })
    setState("out"); setMe(null)
  }, [])

  if (state === "checking") return <div className="min-h-screen grid place-items-center bg-[#f4f6f8]"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#c83b4d]" /></div>
  if (state === "out" || !me) return <AdminLogin onSuccess={(role) => { void fetch("/api/admin/me", { cache: "no-store" }).then((r) => r.json()).then((d) => { setMe({ email: d.email, role }); setState("in"); refreshBadges() }) }} />

  const items = nav.filter((n) => !n.owner || me.role === "owner")
  const Sidebar = (
    <nav className="flex h-full flex-col bg-[#142b3a] text-white" aria-label="Admin navigation">
      <div className="flex items-center gap-3 px-5 py-5 border-b border-white/10">
        <Image src="/brand/dha-logo-256.png" alt="DHA Karachi Villas" width={44} height={44} className="rounded-md bg-white p-1" />
        <div className="leading-tight"><div className="text-sm font-semibold">DHA Karachi Villas</div><div className="text-[11px] tracking-widest text-[#f3c7cc]">ADMIN</div></div>
      </div>
      <ul className="flex-1 space-y-1 px-3 py-4">
        {items.map(({ href, label, icon: Icon, exact, badge }) => {
          const active = exact ? pathname === href : pathname.startsWith(href)
          return (
            <li key={href}>
              <Link href={href} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${active ? "bg-white/15 font-semibold" : "text-white/75 hover:bg-white/10 hover:text-white"}`}>
                <Icon size={18} /><span className="flex-1">{label}</span>
                {badge && unread > 0 ? <span className="rounded-full bg-[#c83b4d] px-2 py-0.5 text-[11px] font-bold">{unread}</span> : null}
              </Link>
            </li>
          )
        })}
      </ul>
      <div className="border-t border-white/10 px-4 py-4 space-y-3 text-sm">
        <Link href="/" target="_blank" className="flex items-center gap-2 text-white/75 hover:text-white"><ExternalLink size={16} />View website</Link>
        <div className="text-xs text-white/60"><div className="truncate" title={me.email}>{me.email}</div><span className="mt-1 inline-block rounded bg-white/10 px-1.5 py-0.5 capitalize">{me.role}</span></div>
        <button type="button" onClick={logout} className="flex items-center gap-2 text-white/75 hover:text-white"><LogOut size={16} />Sign out</button>
      </div>
    </nav>
  )

  return (
    <Ctx.Provider value={{ email: me.email, role: me.role, unread, refreshBadges, logout }}>
      <div className="min-h-screen bg-[#f4f6f8] text-[#142b3a]">
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">{Sidebar}</aside>
        <header className="sticky top-0 z-20 flex items-center justify-between bg-[#142b3a] px-4 py-3 text-white lg:hidden">
          <button type="button" onClick={() => setOpen(true)} aria-label="Open menu" className="rounded-lg p-1.5 hover:bg-white/10"><Menu size={22} /></button>
          <span className="text-sm font-semibold">DHA Karachi Villas Admin</span>
          <Link href="/admin/emails" aria-label="Emails" className="relative rounded-lg p-1.5 hover:bg-white/10"><Mail size={20} />{unread > 0 ? <span className="absolute -right-0.5 -top-0.5 rounded-full bg-[#c83b4d] px-1.5 text-[10px] font-bold">{unread}</span> : null}</Link>
        </header>
        {open ? (
          <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true">
            <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
            <div className="relative h-full w-72 max-w-[85%]">{Sidebar}<button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="absolute right-2 top-3 rounded-lg p-1.5 text-white hover:bg-white/10"><X size={20} /></button></div>
          </div>
        ) : null}
        <main className="lg:pl-64"><div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">{children}</div></main>
      </div>
    </Ctx.Provider>
  )
}
