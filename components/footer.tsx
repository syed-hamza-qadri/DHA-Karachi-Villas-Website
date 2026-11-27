import Link from "next/link"
import { Facebook, Instagram, MessageCircle } from "lucide-react"
import { site } from "@/lib/site"

export function Footer() {
  return (
    <footer className="catalog-footer">
      <div className="catalog-shell catalog-footer-grid">
        <div className="catalog-footer-brand"><strong>DHA <span>KARACHI VILLAS</span></strong><p>Clear, considered DHA Karachi property guidance for owners, buyers and tenants.</p><p className="catalog-footer-contact"><a href="tel:+923111468222">+92 311 1468 222</a><a href="mailto:dhakarachivillas@gmail.com">dhakarachivillas@gmail.com</a></p><div className="catalog-footer-social" aria-label="Follow DHA Karachi Villas"><a href={site.social.facebook} target="_blank" rel="noopener noreferrer" aria-label="DHA Karachi Villas on Facebook"><Facebook size={18} /></a><a href={site.social.instagram} target="_blank" rel="noopener noreferrer" aria-label="DHA Karachi Villas on Instagram"><Instagram size={18} /></a><a href={site.social.whatsapp} target="_blank" rel="noopener noreferrer" aria-label="Message DHA Karachi Villas on WhatsApp"><MessageCircle size={18} /></a></div></div>
        <div><b>Explore</b><ul><li><Link href="/">Home</Link></li><li><Link href="/properties">Browse properties</Link></li><li><Link href="/areas">DHA areas</Link></li><li><Link href="/about">About us</Link></li></ul></div>
        <div><b>Services</b><ul><li><Link href="/services">Buy, rent & sell</Link></li><li><Link href="/sell">List a property</Link></li><li><Link href="/property-management">Property management</Link></li></ul></div>
        <div><b>Help</b><ul><li><Link href="/guides">Guides & market notes</Link></li><li><Link href="/faq">FAQs</Link></li><li><Link href="/contact">Talk to the team</Link></li><li><Link href="/privacy">Privacy</Link></li></ul></div>
        <div className="catalog-footer-office"><b>Visit the office</b><p>Bukhari Commercial, DHA Phase 6<br />Karachi, Pakistan</p><p>Monday to Saturday<br />10:00 AM to 8:00 PM</p></div>
      </div>
      <div className="catalog-shell catalog-fineprint">© {new Date().getFullYear()} DHA Karachi Villas. Property availability is confirmed by the team before a viewing.</div>
    </footer>
  )
}
