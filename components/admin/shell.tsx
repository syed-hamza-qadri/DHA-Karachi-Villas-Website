"use client"

import Image from "next/image"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import type { LucideIcon } from "lucide-react"
import { Bell, Bot, Building2, CornerDownLeft, ExternalLink, Gauge, LayoutDashboard, LogOut, Mail, MessageSquare, MoreHorizontal, PlusCircle, ScrollText, Search, Users, X } from "lucide-react"
import { AdminLogin } from "@/components/admin-login"

type Role = "owner" | "editor"
interface AdminContext { email: string; role: Role; developer: boolean; unread: number; refreshBadges: () => void; logout: () => Promise<void> }
const Ctx = createContext<AdminContext | null>(null)
export const useAdmin = () => {
  const c = useContext(Ctx)
  if (!c) throw new Error("useAdmin must be used inside AdminShell")
  return c
}

type Icon = LucideIcon
interface NavItem { href: string; label: string; icon: Icon; exact?: boolean; badge?: boolean; owner?: boolean; developer?: boolean; hue: string; tint: string; tab?: boolean }
// Each page gets its own colour so the menu is easy to scan at a glance.
const groups: { title: string; items: NavItem[] }[] = [
  { title: "Overview", items: [{ href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true, hue: "#c83b4d", tint: "#fdecee", tab: true }] },
  { title: "Manage", items: [
    { href: "/admin/properties", label: "Properties", icon: Building2, hue: "#2f6fb0", tint: "#e6eff8", tab: true },
    { href: "/admin/emails", label: "Emails", icon: Mail, badge: true, hue: "#c77700", tint: "#fdf1dc", tab: true },
    { href: "/admin/enquiries", label: "Enquiries", icon: MessageSquare, hue: "#2f7d4f", tint: "#e5f3eb", tab: true },
    { href: "/admin/assistant", label: "Assistant", icon: Bot, hue: "#b4477a", tint: "#f8e6ef" },
  ] },
  { title: "Settings", items: [
    { href: "/admin/users", label: "Team access", icon: Users, owner: true, hue: "#6a4fb3", tint: "#eee9f8" },
    { href: "/admin/activity", label: "Activity log", icon: ScrollText, hue: "#667789", tint: "#eef2f5" },
    { href: "/admin/performance", label: "Page speed", icon: Gauge, developer: true, hue: "#0f8f8f", tint: "#e0f3f3" },
  ] },
]
const allItems = groups.flatMap((g) => g.items)
const titleFor = (p: string) => (p === "/admin/properties/new" ? "Add property" : [...allItems].reverse().find((n) => (n.exact ? p === n.href : p.startsWith(n.href)))?.label ?? "Admin")

function Palette({ items, onClose, onSignOut }: { items: NavItem[]; onClose: () => void; onSignOut: () => void }) {
  const router = useRouter()
  const [q, setQ] = useState("")
  const [i, setI] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  useEffect(() => { inputRef.current?.focus() }, [])
  const actions = useMemo(() => {
    const list: { label: string; hint: string; icon: Icon; run: () => void }[] = [
      { label: "Add a property", hint: "Create a new listing", icon: PlusCircle, run: () => router.push("/admin/properties/new") },
      ...items.map((n) => ({ label: n.label, hint: "Go to page", icon: n.icon, run: () => router.push(n.href) })),
      { label: "View website", hint: "Opens in a new tab", icon: ExternalLink, run: () => window.open("/", "_blank") },
      { label: "Sign out", hint: "End this session", icon: LogOut, run: onSignOut },
    ]
    const s = q.trim().toLowerCase()
    return s ? list.filter((a) => a.label.toLowerCase().includes(s)) : list
  }, [q, items, router, onSignOut])
  const pick = (idx: number) => { const a = actions[idx]; if (a) { onClose(); a.run() } }
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh]" role="dialog" aria-modal="true" aria-label="Quick search">
      <div className="adm-fade absolute inset-0 bg-[#142b3a]/40 backdrop-blur-[2px]" onClick={onClose} />
      <div className="adm-pop relative w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="flex items-center gap-3 border-b border-[#e8edf1] px-4 py-3">
          <Search size={18} className="text-[#667789]" />
          <input ref={inputRef} value={q} onChange={(e) => { setQ(e.target.value); setI(0) }} placeholder="Where do you want to go?"
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") { e.preventDefault(); setI((v) => Math.min(actions.length - 1, v + 1)) }
              else if (e.key === "ArrowUp") { e.preventDefault(); setI((v) => Math.max(0, v - 1)) }
              else if (e.key === "Enter") { e.preventDefault(); pick(i) }
              else if (e.key === "Escape") onClose()
            }}
            className="w-full bg-transparent text-sm text-[#142b3a] outline-none placeholder:text-[#9aa8b5]" />
          <kbd className="hidden rounded-md border border-[#e8edf1] px-1.5 py-0.5 text-[10px] text-[#667789] sm:block">Esc</kbd>
        </div>
        <ul className="max-h-80 overflow-auto p-2">
          {actions.length ? actions.map((a, idx) => (
            <li key={a.label}>
              <button type="button" onClick={() => pick(idx)} onPointerEnter={() => setI(idx)} className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-sm transition ${idx === i ? "bg-[#f0f3f6]" : ""}`}>
                <span className="grid h-8 w-8 place-items-center rounded-xl bg-[#e8eef3] text-[#142b3a]"><a.icon size={16} /></span>
                <span className="flex-1"><span className="block font-semibold text-[#142b3a]">{a.label}</span><span className="block text-xs text-[#667789]">{a.hint}</span></span>
                {idx === i ? <CornerDownLeft size={14} className="text-[#667789]" /> : null}
              </button>
            </li>
          )) : <li className="px-3 py-6 text-center text-sm text-[#667789]">Nothing matches &ldquo;{q}&rdquo;.</li>}
        </ul>
      </div>
    </div>
  )
}

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() || ""
  const [state, setState] = useState<"checking" | "in" | "out">("checking")
  const [me, setMe] = useState<{ email: string; role: Role; developer: boolean } | null>(null)
  const [unread, setUnread] = useState(0)
  const [more, setMore] = useState(false)
  const [search, setSearch] = useState(false)

  const refreshBadges = useCallback(() => {
    void fetch("/api/admin/emails?folder=inbox&limit=10", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((d) => d && setUnread(d.counts?.unread ?? 0)).catch(() => {})
  }, [])

  useEffect(() => {
    void fetch("/api/admin/me", { cache: "no-store" }).then((r) => r.json()).then((d) => {
      if (d?.authenticated) { setMe({ email: d.email, role: d.role, developer: !!d.developer }); setState("in"); refreshBadges() } else setState("out")
    }).catch(() => setState("out"))
  }, [refreshBadges])
  useEffect(() => { setMore(false); setSearch(false) }, [pathname])
  useEffect(() => {
    if (state !== "in") return
    const t = window.setInterval(refreshBadges, 60000)
    const onKey = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setSearch((v) => !v) } }
    window.addEventListener("keydown", onKey)
    return () => { window.clearInterval(t); window.removeEventListener("keydown", onKey) }
  }, [state, refreshBadges])

  const logout = useCallback(async () => {
    await fetch("/api/admin/auth/logout", { method: "POST" })
    setState("out"); setMe(null)
  }, [])

  if (state === "checking") return <div className="grid min-h-screen place-items-center bg-[#f5f7f9]"><div className="h-10 w-10 animate-spin rounded-full border-b-2 border-[#c83b4d]" /></div>
  if (state === "out" || !me) return <AdminLogin onSuccess={(role) => { void fetch("/api/admin/me", { cache: "no-store" }).then((r) => r.json()).then((d) => { setMe({ email: d.email, role, developer: !!d.developer }); setState("in"); refreshBadges() }) }} />

  const allowed = (n: NavItem) => (!n.owner || me.role === "owner") && (!n.developer || me.developer)
  const visible = allItems.filter(allowed)
  const isActive = (n: NavItem) => (n.exact ? pathname === n.href : pathname.startsWith(n.href))
  const initial = me.email.charAt(0).toUpperCase()

  const NavList = (
    <div className="flex-1 overflow-y-auto px-3 py-2">
      {groups.map((g) => {
        const items = g.items.filter(allowed)
        if (!items.length) return null
        return (
          <div key={g.title} className="mb-4">
            <div className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-[.14em] text-[#9aa8b5]">{g.title}</div>
            <ul className="space-y-0.5">
              {items.map((n) => {
                const active = isActive(n)
                return (
                  <li key={n.href}>
                    <Link href={n.href} className={`group flex items-center gap-3 rounded-2xl px-2.5 py-2 text-sm transition ${active ? "bg-[#f0f3f6] font-semibold text-[#142b3a]" : "text-[#4c5f70] hover:bg-[#f6f8fa] hover:text-[#142b3a]"}`}>
                      <span className="grid h-8 w-8 place-items-center rounded-xl transition group-hover:scale-110" style={active ? { background: "#fdecee", color: "#c83b4d" } : { background: "#e8eef3", color: "#274457" }}><n.icon size={16} strokeWidth={2.2} /></span>
                      <span className="flex-1">{n.label}</span>
                      {n.badge && unread > 0 ? <span className="rounded-full bg-[#c83b4d] px-2 py-0.5 text-[11px] font-bold text-white">{unread}</span> : null}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        )
      })}
    </div>
  )

  const Profile = (
    <div className="border-t border-[#e8edf1] p-3">
      <div className="flex items-center gap-3 rounded-2xl bg-[#f6f8fa] p-2.5">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#142b3a] text-sm font-bold text-white">{initial}</span>
        <div className="min-w-0 flex-1 leading-tight"><div className="truncate text-xs font-semibold text-[#142b3a]" title={me.email}>{me.email}</div><div className="text-[11px] capitalize text-[#667789]">{me.developer ? "Developer" : me.role}</div></div>
        <button type="button" onClick={logout} aria-label="Sign out" title="Sign out" className="rounded-xl p-2 text-[#667789] transition hover:bg-white hover:text-[#c83b4d]"><LogOut size={16} /></button>
      </div>
      <Link href="/" target="_blank" className="mt-2 flex items-center gap-2 px-2 py-1.5 text-xs text-[#667789] transition hover:text-[#142b3a]"><ExternalLink size={14} />View website</Link>
    </div>
  )

  const Brand = (
    <Link href="/admin" className="flex items-center gap-3 px-5 py-5">
      <Image src="/brand/dha-logo-256.png" alt="DHA Karachi Villas" width={40} height={40} className="rounded-xl border border-[#e8edf1] bg-white p-1" />
      <div className="leading-tight"><div className="text-sm font-bold text-[#142b3a]">DHA Karachi Villas</div><div className="text-[10px] font-bold tracking-[.18em] text-[#c83b4d]">ADMIN</div></div>
    </Link>
  )

  const tabs = allItems.filter((n) => n.tab)
  return (
    <Ctx.Provider value={{ email: me.email, role: me.role, developer: me.developer, unread, refreshBadges, logout }}>
      <div className="adm min-h-screen bg-[#f5f7f9] text-[#142b3a]">
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-[#e8edf1] bg-white lg:flex" aria-label="Admin navigation">{Brand}{NavList}{Profile}</aside>

        <div className="lg:pl-64">
          <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-[#e8edf1] bg-white/85 px-4 py-3 backdrop-blur sm:px-6 lg:px-8">
            <Link href="/admin" className="lg:hidden"><Image src="/brand/dha-logo-256.png" alt="DHA" width={32} height={32} className="rounded-lg border border-[#e8edf1] bg-white p-0.5" /></Link>
            <div className="flex-1 truncate text-sm font-bold tracking-tight lg:hidden">DHA Admin</div>
            <div className="hidden flex-1 truncate text-sm text-[#667789] lg:block">{titleFor(pathname)}</div>
            <button type="button" onClick={() => setSearch(true)} className="hidden items-center gap-2 rounded-full border border-[#e8edf1] bg-[#f6f8fa] px-3.5 py-2 text-sm text-[#667789] transition hover:border-[#d3dde5] hover:bg-white sm:flex">
              <Search size={15} />Quick search<kbd className="ml-3 rounded-md border border-[#e0e7ed] bg-white px-1.5 py-0.5 text-[10px]">Ctrl K</kbd>
            </button>
            <button type="button" onClick={() => setSearch(true)} aria-label="Quick search" className="rounded-full p-2 text-[#4c5f70] transition hover:bg-[#f0f3f6] sm:hidden"><Search size={20} /></button>
            <Link href="/admin/emails" aria-label={`Emails${unread ? `, ${unread} unread` : ""}`} className="relative rounded-full p-2 text-[#4c5f70] transition hover:bg-[#f0f3f6]">
              <Bell size={20} />{unread > 0 ? <span className="absolute right-0.5 top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-[#c83b4d] px-1 text-[10px] font-bold text-white">{unread}</span> : null}
            </Link>
          </header>
          <main className="mx-auto max-w-[1700px] px-4 pb-28 pt-6 sm:px-6 lg:px-8 lg:pb-10"><div key={pathname} className="adm-rise">{children}</div></main>
        </div>

        {/* Phone: app-style bottom bar */}
        <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-[#e8edf1] bg-white/95 backdrop-blur lg:hidden" aria-label="Quick navigation">
          <ul className="mx-auto flex max-w-md items-stretch justify-around px-2 pb-[max(.4rem,env(safe-area-inset-bottom))] pt-1.5">
            {tabs.map((n) => {
              const active = isActive(n)
              return (
                <li key={n.href} className="flex-1">
                  <Link href={n.href} className={`relative flex flex-col items-center gap-0.5 rounded-2xl py-1.5 text-[11px] font-semibold transition ${active ? "text-[#142b3a]" : "text-[#8394a4]"}`}>
                    <span className="grid h-8 w-12 place-items-center rounded-full transition" style={active ? { background: "#fdecee", color: "#c83b4d" } : undefined}><n.icon size={20} strokeWidth={active ? 2.4 : 2} /></span>
                    {n.label === "Properties" ? "Listings" : n.label}
                    {n.badge && unread > 0 ? <span className="absolute right-3 top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-[#c83b4d] px-1 text-[10px] font-bold text-white">{unread}</span> : null}
                  </Link>
                </li>
              )
            })}
            <li className="flex-1">
              <button type="button" onClick={() => setMore(true)} className="flex w-full flex-col items-center gap-0.5 rounded-2xl py-1.5 text-[11px] font-semibold text-[#8394a4]"><span className="grid h-8 w-12 place-items-center"><MoreHorizontal size={20} /></span>More</button>
            </li>
          </ul>
        </nav>
        {more ? (
          <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="All pages">
            <div className="adm-fade absolute inset-0 bg-[#142b3a]/40" onClick={() => setMore(false)} />
            <div className="adm-sheet absolute inset-x-0 bottom-0 flex max-h-[85%] flex-col rounded-t-3xl bg-white">
              <div className="flex items-center justify-between px-5 pt-4"><span className="text-sm font-bold">All pages</span><button type="button" onClick={() => setMore(false)} aria-label="Close" className="rounded-full p-2 hover:bg-[#f0f3f6]"><X size={18} /></button></div>
              {NavList}{Profile}
            </div>
          </div>
        ) : null}
        {search ? <Palette items={visible} onClose={() => setSearch(false)} onSignOut={() => void logout()} /> : null}
      </div>
    </Ctx.Provider>
  )
}
