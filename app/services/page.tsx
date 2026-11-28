import type { Metadata } from "next"
import Link from "next/link"
import { ArrowUpRight, Building2, KeyRound, SearchCheck, ShieldCheck } from "lucide-react"

export const metadata: Metadata = {
  title: "DHA Karachi Property Services",
  description: "Residential real estate support in DHA Karachi for buying, selling, renting, corporate accommodation and property management.",
  alternates: { canonical: "/services" },
}

const services = [
  { icon: SearchCheck, title: "Buy with clarity", text: "Search available homes, villas, plots and rentals, then let the team confirm the practical details before you plan a viewing.", action: "Browse properties", href: "/properties" },
  { icon: KeyRound, title: "Rent with confidence", text: "Start with your preferred locality, type and budget. Support is available for families, executives, expatriates and corporate accommodation enquiries once availability is confirmed.", action: "Explore rentals", href: "/houses-for-rent-dha-karachi" },
  { icon: Building2, title: "List your property", text: "Share the essentials of a DHA property you want to sell or rent out. We review the information before agreeing the right route to market.", action: "List a property", href: "/sell" },
  { icon: ShieldCheck, title: "Property management", text: "For owners who need clearer handling of enquiries, viewings, listing information and day to day communication.", action: "Explore management", href: "/property-management" },
]

export default function ServicesPage() {
  return <main className="catalog-page">
    <section className="catalog-page-hero catalog-services-hero"><div className="catalog-shell"><p>DHA KARACHI VILLAS SERVICES</p><h1>Support for every <em>property decision.</em></h1><span>Clear routes for buyers, tenants and owners, built around the details that matter before the next conversation.</span></div></section>
    <section className="catalog-section"><div className="catalog-shell"><div className="catalog-section-heading"><div><p>HOW WE CAN HELP</p><h2>Start where you are.</h2></div><span>Choose the service that matches your current need. The team confirms what is available and what should happen next.</span></div><div className="catalog-service-grid catalog-service-overview">{services.map(({ icon: Icon, title, text, action, href }, index) => <article key={title}><span>{String(index + 1).padStart(2, "0")}</span><Icon size={25} /><h3>{title}</h3><p>{text}</p><Link href={href}>{action} <ArrowUpRight size={16} /></Link></article>)}</div></div></section>
    <section className="catalog-section catalog-soft-section"><div className="catalog-shell catalog-standard-layout"><div><p className="catalog-eyebrow">A PRACTICAL APPROACH</p><h2>Details first. Decisions second.</h2></div><div><article><SearchCheck size={25} /><div><h3>Shortlist the essentials</h3><p>Location, type, purpose and key property details are clear before you spend time on a viewing.</p></div></article><article><ShieldCheck size={25} /><div><h3>Confirm with a person</h3><p>Availability and the next step are confirmed by the DHA Karachi Villas team, rather than assumed from a listing.</p></div></article></div></div></section>
    <section className="catalog-section"><div className="catalog-shell catalog-cta"><div><p>NOT SURE WHERE TO START?</p><h2>Tell the team what you need.</h2></div><Link href="/contact">Talk to us <ArrowUpRight size={17} /></Link></div></section>
  </main>
}
