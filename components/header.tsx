"use client"

import Link from "next/link"
import { ChevronDown, Menu, X } from "lucide-react"
import { useEffect, useState } from "react"
import { AiAssistant } from "@/components/ai-assistant"

type NavigationItem = {
  label: string
  href?: string
  children?: { href: string; label: string }[]
}

const navigation: NavigationItem[] = [
  { href: "/", label: "Home" },
  { label: "Properties", children: [{ href: "/properties", label: "All properties" }, { href: "/properties?status=for-sale", label: "Buy property" }, { href: "/properties?status=for-rent", label: "Rent property" }, { href: "/areas", label: "DHA areas" }] },
  { label: "Services", children: [{ href: "/services", label: "Buy, rent & sell" }, { href: "/sell", label: "List your property" }, { href: "/property-management", label: "Property management" }] },
  { label: "Guides", children: [{ href: "/guides", label: "Guides & market notes" }, { href: "/faq", label: "FAQs" }] },
  { href: "/about", label: "About us" },
]

export function Header() {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [activeMenu, setActiveMenu] = useState<string | null>(null)

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 10)
    update()
    window.addEventListener("scroll", update, { passive: true })
    return () => window.removeEventListener("scroll", update)
  }, [])

  function closeNavigation() {
    setOpen(false)
    setActiveMenu(null)
  }

  return <>
    <header className={`catalog-header${scrolled ? " is-scrolled" : ""}`}>
      <div className="catalog-shell catalog-header-inner">
        <Link className="catalog-brand catalog-brand-logo-link" href="/" onClick={closeNavigation}><img src="/brand/dha-current-identity-refined.png" alt="DHA Karachi Villas" className="catalog-brand-logo catalog-brand-current-logo" /></Link>
        <button className="catalog-menu" type="button" onClick={() => { setOpen((value) => !value); setActiveMenu(null) }} aria-label={open ? "Close navigation menu" : "Open navigation menu"} aria-expanded={open}>{open ? <X size={21} /> : <Menu size={22} />}</button>
        <nav className={`catalog-nav${open ? " is-open" : ""}`} aria-label="Primary navigation" onMouseLeave={() => setActiveMenu(null)}>
          {navigation.map((item) => item.children ? <div className={`catalog-nav-group${activeMenu === item.label ? " is-active" : ""}`} key={item.label}>
            <button className="catalog-nav-trigger" type="button" onClick={() => setActiveMenu((current) => current === item.label ? null : item.label)} aria-expanded={activeMenu === item.label}>{item.label}<ChevronDown size={15} aria-hidden="true" /></button>
            <div className="catalog-nav-submenu">{item.children.map((child) => <Link key={child.href} href={child.href} onClick={closeNavigation}>{child.label}</Link>)}</div>
          </div> : <Link key={item.href} href={item.href!} onClick={closeNavigation}>{item.label}</Link>)}
          <Link href="/contact" className="catalog-nav-cta" onClick={closeNavigation}>Talk to us</Link>
        </nav>
      </div>
    </header>
    <AiAssistant />
  </>
}
