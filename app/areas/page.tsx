import type { Metadata } from "next"
import Link from "next/link"
import { ArrowUpRight, MapPin } from "lucide-react"

export const metadata: Metadata = {
  title: "Explore DHA Karachi Areas",
  description: "Explore DHA Karachi property opportunities by area and speak to DHA Karachi Villas to confirm current availability.",
}

const areas = ["DHA Phase 5", "DHA Phase 6", "DHA Phase 7", "DHA Phase 8"]

export default function AreasPage() {
  return <main className="catalog-page">
    <section className="catalog-page-hero catalog-areas-hero"><div className="catalog-shell"><p>EXPLORE DHA KARACHI</p><h1>Begin with the <em>right area.</em></h1><span>Explore current listings by DHA area, then confirm the property details and availability with the team.</span></div></section>
    <section className="catalog-section"><div className="catalog-shell"><div className="catalog-section-heading"><div><p>DHA AREA DIRECTORY</p><h2>Search with local context.</h2></div><span>These area routes help visitors begin their search clearly. More detailed area guides are added only when verified local content is ready.</span></div><div className="catalog-area-directory">{areas.map((area, index) => <Link href={`/properties?area=${encodeURIComponent(area)}`} key={area}><span>0{index + 1}</span><MapPin size={23} /><h3>{area}</h3><p>Browse matching property listings and ask the team to confirm what is currently available.</p><strong>Explore listings <ArrowUpRight size={16} /></strong></Link>)}</div></div></section>
    <section className="catalog-section catalog-soft-section"><div className="catalog-shell catalog-cta catalog-cta-light"><div><p>CAN&apos;T SEE YOUR AREA?</p><h2>Tell us what you are looking for.</h2></div><Link href="/contact">Talk to the team <ArrowUpRight size={17} /></Link></div></section>
  </main>
}
