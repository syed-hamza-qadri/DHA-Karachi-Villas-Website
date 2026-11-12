import type { Metadata } from "next"
import Link from "next/link"
import { ArrowUpRight, BookOpen } from "lucide-react"
import { guides } from "@/lib/guides"

export const metadata: Metadata = {
  title: "DHA Karachi Property Guides and Market Notes",
  description: "Practical guides and market notes for buyers, tenants and property owners in DHA Karachi.",
}

export default function GuidesPage() {
  return <main className="catalog-page">
    <section className="catalog-page-hero catalog-guides-hero"><div className="catalog-shell"><p>GUIDES & MARKET NOTES</p><h1>Useful reading before the <em>next property step.</em></h1><span>Practical DHA Karachi property guidance for buyers, tenants and owners. Published notes avoid unverified price or legal claims.</span></div></section>
    <section className="catalog-section"><div className="catalog-shell"><div className="catalog-section-heading"><div><p>PROPERTY KNOW-HOW</p><h2>Clearer questions. Better conversations.</h2></div><span>These guides are a practical starting point. Current listing availability and any formal DHA process should always be confirmed directly.</span></div><div className="catalog-guide-grid">{guides.map((guide) => <Link href={`/guides/${guide.slug}`} key={guide.slug}><span>{guide.category}</span><BookOpen size={24} /><h3>{guide.title}</h3><p>{guide.description}</p><strong>Read guide <ArrowUpRight size={16} /></strong></Link>)}</div></div></section>
    <section className="catalog-section catalog-soft-section"><div className="catalog-shell catalog-cta catalog-cta-light"><div><p>NEED SPECIFIC HELP?</p><h2>Talk through your property need with the team.</h2></div><Link href="/contact">Talk to us <ArrowUpRight size={17} /></Link></div></section>
  </main>
}
