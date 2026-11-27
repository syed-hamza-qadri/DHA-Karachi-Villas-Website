import type { Metadata } from "next"
import Link from "next/link"
import { ArrowUpRight, CheckCircle2, ClipboardList, MessageCircle, SearchCheck } from "lucide-react"

export const metadata: Metadata = {
  title: "List or Sell a DHA Karachi Property",
  description: "Sell your house in DHA Karachi with professional property presentation, buyer coordination and listing guidance from DHA Karachi Villas.",
  alternates: { canonical: "/sell" },
}

const steps = [
  [ClipboardList, "Share the essentials", "Tell us the property type, location, purpose and the best way to reach you."],
  [SearchCheck, "Review the opportunity", "The team reviews the information and discusses the practical next step with you."],
  [MessageCircle, "Stay informed", "You have a clear point of contact for listing information, enquiries and viewings."],
] as const

export default function SellPage() {
  return <main className="catalog-page">
    <section className="catalog-page-hero catalog-sell-hero"><div className="catalog-shell"><p>FOR DHA PROPERTY OWNERS</p><h1>Bring your property <em>to market clearly.</em></h1><span>Whether you are selling, renting out or preparing a property, start with a short conversation about the essentials.</span></div></section>
    <section className="catalog-section"><div className="catalog-shell catalog-sell-layout"><div><p className="catalog-kicker">LIST A PROPERTY</p><h2>A straightforward first step.</h2><p>Share the basics first. DHA Karachi Villas can review your property information and advise on the most useful next conversation. Professional property presentation, photography and video walkthroughs can be discussed where suitable, alongside buyer enquiries, viewings and negotiation support.</p><Link className="catalog-dark-button" href="/contact?purpose=listing">Start a property enquiry <ArrowUpRight size={17} /></Link></div><div className="catalog-sell-checklist"><strong>Helpful details to have ready</strong><ul><li><CheckCircle2 size={17} />Property type and DHA area</li><li><CheckCircle2 size={17} />Sale or rental intention</li><li><CheckCircle2 size={17} />Basic size, bedrooms and property condition</li><li><CheckCircle2 size={17} />A preferred time for the team to contact you</li></ul></div></div></section>
    <section className="catalog-section catalog-process-section"><div className="catalog-shell"><div className="catalog-section-heading"><div><p>WHAT HAPPENS NEXT</p><h2>Clear communication, step by step.</h2></div><span>No instant price promises. The right next step depends on your property and current requirements.</span></div><div className="catalog-process-grid">{steps.map(([Icon, title, text], index) => <article key={title}><span>0{index + 1}</span><Icon size={25} /><h3>{title}</h3><p>{text}</p></article>)}</div></div></section>
    <section className="catalog-section"><div className="catalog-shell catalog-cta"><div><p>READY WHEN YOU ARE</p><h2>Let&apos;s discuss your DHA property.</h2></div><Link href="/contact?purpose=listing">Talk to the team <ArrowUpRight size={17} /></Link></div></section>
  </main>
}
