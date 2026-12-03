import type { Metadata } from "next"
import Link from "next/link"
import { ArrowUpRight, CheckCircle2, MapPin, ShieldCheck, UsersRound } from "lucide-react"

const principles = [
  ["Residential focus", "Focused on houses, villas, residential plots and rental properties in DHA Karachi."],
  ["Local context", "Particular experience of DHA Phase 6 and DHA Phase 8 residential searches."],
  ["Clear next steps", "Professional guidance for buying, selling, renting and property management conversations."],
]

export const metadata: Metadata = {
  title: "About Us",
  description: "Meet DHA Karachi Villas, a residential real estate specialist for buying, selling and renting houses, villas and plots in DHA Karachi.",
  alternates: { canonical: "/about" },
}

export default function AboutPage() {
  return <main className="catalog-page">
    <section className="catalog-page-hero catalog-about-hero"><div className="catalog-shell"><p>ABOUT DHA KARACHI VILLAS</p><h1>About <em>DHA Karachi Villas.</em></h1><span>Managing your space through DHA Karachi property guidance, villas, plots, homes for sale and rental opportunities.</span></div></section>
    <section className="catalog-section catalog-story-section"><div className="catalog-shell catalog-about-intro"><div><p className="catalog-kicker">OUR STORY</p><h2>Residential real estate, with local context.</h2></div><p>DHA Karachi Villas is a dedicated residential real estate partner in DHA Karachi. We specialise in premium residential properties, luxury houses, villas, residential plots and rental properties, with particular focus on DHA Phase 6 and DHA Phase 8.<br /><br />Whether you are buying a home, selling a property, finding a luxury villa for rent or exploring residential investment opportunities, our objective is to make the next step more transparent, informed and practical.<br /><br />From Bukhari Commercial Lane 15 in DHA Phase 6, the team supports property buying, selling, renting and management conversations around the details that matter.</p></div></section>
    <section className="catalog-about-stats"><div className="catalog-shell"><div><MapPin size={22} /><strong>DHA Phase 6</strong><span>Bukhari Commercial Lane 15, Karachi</span></div><div><ShieldCheck size={22} /><strong>Residential specialist</strong><span>Homes, villas, plots and rentals.</span></div><div><UsersRound size={22} /><strong>Personal guidance</strong><span>Clear support for your next property step.</span></div></div></section>
    <section className="catalog-section catalog-soft-section"><div className="catalog-shell"><p className="catalog-kicker">WHY CHOOSE US</p><div className="catalog-principles">{principles.map(([title, text], index) => <article key={title}><span>0{index + 1}</span><CheckCircle2 size={20} /><h2>{title}</h2><p>{text}</p></article>)}</div></div></section>
    <section className="catalog-section"><div className="catalog-shell catalog-cta"><div><p>READY TO GET STARTED?</p><h2>Buy, sell or rent with confidence.</h2></div><Link href="/contact">Contact Us Today <ArrowUpRight size={18} /></Link></div></section>
  </main>
}
