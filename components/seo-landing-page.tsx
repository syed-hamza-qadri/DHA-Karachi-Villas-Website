import Link from "next/link"
import { ArrowUpRight, CheckCircle2, MapPin } from "lucide-react"

export type SeoLandingContent = {
  eyebrow: string
  title: string
  emphasis: string
  introduction: string
  heading: string
  copy: string
  highlights: string[]
  listingHref: string
  listingLabel: string
}

export function SeoLandingPage({ page }: { page: SeoLandingContent }) {
  return <main className="catalog-page">
    <section className="catalog-page-hero catalog-seo-hero"><div className="catalog-shell"><p>{page.eyebrow}</p><h1>{page.title} <em>{page.emphasis}</em></h1><span>{page.introduction}</span></div></section>
    <section className="catalog-section"><div className="catalog-shell catalog-seo-layout"><div><p className="catalog-kicker">DHA KARACHI VILLAS</p><h2>{page.heading}</h2><p>{page.copy}</p><p>Every property has its own features, location advantages and pricing considerations. The team confirms current availability and the practical next step before a viewing is arranged.</p><div className="catalog-seo-actions"><Link className="catalog-dark-button" href={page.listingHref}>{page.listingLabel} <ArrowUpRight size={17} /></Link><Link className="catalog-text-link" href="/contact">Talk to the team <ArrowUpRight size={16} /></Link></div></div><aside className="catalog-seo-card"><div className="catalog-seo-card-head"><MapPin size={23} /><strong>What to consider</strong></div><ul>{page.highlights.map((item) => <li key={item}><CheckCircle2 size={17} />{item}</li>)}</ul></aside></div></section>
    <section className="catalog-section catalog-soft-section"><div className="catalog-shell catalog-cta catalog-cta-light"><div><p>PROPERTY SEARCH, MADE CLEARER</p><h2>Tell us what matters to you.</h2></div><Link href="/contact">Contact DHA Karachi Villas <ArrowUpRight size={17} /></Link></div></section>
  </main>
}

export const seoLandingPages = {
  sale: {
    eyebrow: "HOUSES FOR SALE IN DHA KARACHI",
    title: "Find a house for sale in",
    emphasis: "DHA Karachi.",
    introduction: "Explore luxury houses, villas and residential properties for sale in DHA Karachi with local guidance from DHA Karachi Villas.",
    heading: "A more considered property search.",
    copy: "Explore residential properties including luxury villas, modern architect designed houses, newly constructed homes and owner built residences. DHA Karachi Villas helps buyers identify suitable options according to their location, property requirements and budget.",
    highlights: ["250, 500, 1000 and 2000 square yard houses", "Luxury villas and premium family homes", "Selected residential plots in DHA locations"],
    listingHref: "/properties?status=for-sale",
    listingLabel: "Browse houses for sale",
  },
  phase6: {
    eyebrow: "DHA PHASE 6 PROPERTY",
    title: "Houses for sale in",
    emphasis: "DHA Phase 6.",
    introduction: "Explore houses, villas and selected residential property opportunities in one of DHA Karachi's established residential areas.",
    heading: "Explore DHA Phase 6 with local context.",
    copy: "DHA Phase 6 offers a range of family homes, established streets and premium residential locations. Compare the property details that matter to you, then speak with the team about current availability and viewing arrangements.",
    highlights: ["Family homes and independent villas", "Established residential neighbourhoods", "Location, access and property condition"],
    listingHref: "/properties?status=for-sale&area=DHA%20Phase%206",
    listingLabel: "Explore DHA Phase 6 listings",
  },
  phase8: {
    eyebrow: "DHA PHASE 8 PROPERTY",
    title: "Houses for sale in",
    emphasis: "DHA Phase 8.",
    introduction: "Discover contemporary villas, premium residences and selected residential plots in DHA Phase 8, Karachi.",
    heading: "A clear route into DHA Phase 8.",
    copy: "DHA Phase 8 includes contemporary villas, newly constructed residences and a variety of locations. DHA Karachi Villas can help you shortlist properties around your preferred zone, property style and practical requirements.",
    highlights: ["Contemporary villas and premium residences", "Newly constructed and owner built options", "Selected plots and location specific searches"],
    listingHref: "/properties?status=for-sale&area=DHA%20Phase%208",
    listingLabel: "Explore DHA Phase 8 listings",
  },
  luxury: {
    eyebrow: "LUXURY VILLAS IN DHA KARACHI",
    title: "Luxury houses with the",
    emphasis: "details in view.",
    introduction: "Explore luxury houses and villas in DHA Karachi, including spacious family homes, modern construction and selected premium locations.",
    heading: "Look beyond the first impression.",
    copy: "A luxury property is more than a headline price. Layout, natural light, construction quality, practical access and the condition of the home all deserve attention. The team can help you compare the details before planning a viewing.",
    highlights: ["Modern architect designed houses", "Swimming pools, basements and landscaped lawns where available", "Corner, west open and premium location considerations"],
    listingHref: "/properties?status=for-sale",
    listingLabel: "Browse luxury properties",
  },
  rent: {
    eyebrow: "HOUSES FOR RENT IN DHA KARACHI",
    title: "Find the right house to rent in",
    emphasis: "DHA Karachi.",
    introduction: "Explore furnished and unfurnished houses, independent villas and residential rental options in DHA Karachi, including Phase 6 and Phase 8.",
    heading: "Rental choices, clearly compared.",
    copy: "DHA Karachi Villas assists families, corporate executives, expatriates and organisations looking for suitable residential accommodation. Start with your preferred area, property type and move in requirements, then confirm what is currently available.",
    highlights: ["Furnished and unfurnished houses", "Independent villas and family residences", "Corporate residential accommodation enquiries"],
    listingHref: "/properties?status=for-rent",
    listingLabel: "Browse rental properties",
  },
  plots: {
    eyebrow: "RESIDENTIAL PLOTS IN DHA KARACHI",
    title: "Residential plots with",
    emphasis: "local context.",
    introduction: "Explore selected residential plots in DHA Karachi and speak with the team about location, size and current market availability.",
    heading: "Start with the essentials.",
    copy: "A plot search should begin with the details that affect your decision: DHA area, dimensions, orientation, location context and the purpose of your purchase. DHA Karachi Villas can help you focus the search before you spend time on viewings.",
    highlights: ["Location and street context", "Plot size and orientation", "Purpose, budget and current availability"],
    listingHref: "/properties?search=plot",
    listingLabel: "Browse residential plots",
  },
} satisfies Record<string, SeoLandingContent>
