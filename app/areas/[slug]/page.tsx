import type { Metadata } from "next"
import { jsonLd } from "@/lib/json-ld"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowUpRight } from "lucide-react"
import { PaginatedProperties } from "@/components/property-grid"
import { ancestorsOf, areaHref, areas, childrenOf, getArea } from "@/lib/locations"
import { listPublicProperties } from "@/lib/properties"
import { site, whatsappLink } from "@/lib/site"

export const revalidate = 600
export const dynamicParams = true

// Phases 6 and 8 already have dedicated, hand-written pages.
const hasDedicatedPage = (slug: string) => slug === "dha-phase-6" || slug === "dha-phase-8"

export function generateStaticParams() {
  return areas.filter((a) => !hasDedicatedPage(a.slug)).map((a) => ({ slug: a.slug }))
}

export async function generateMetadata({ params: paramsPromise }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const params = await paramsPromise
  const area = getArea(params.slug)
  if (!area || hasDedicatedPage(area.slug)) return { title: "Area not found", robots: { index: false } }
  const listings = await listPublicProperties({ areaSlug: area.slug }).catch(() => [])
  const full = `${area.name} Properties for Sale & Rent`
  const title = full.length + 21 <= 65 ? full : `${area.name} Properties`
  const description = `Browse houses, villas, plots and rentals in ${area.name}, Karachi. DHA Karachi Villas confirms current availability, pricing and viewings with every enquiry.`
  return { title, description, alternates: { canonical: `/areas/${area.slug}` }, robots: { index: listings.length > 0, follow: true }, openGraph: { title, description, url: `/areas/${area.slug}`, images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "DHA Karachi Villas" }] }, twitter: { card: "summary_large_image", title, description, images: ["/opengraph-image"] } }
}

export default async function AreaPage({ params: paramsPromise }: { params: Promise<{ slug: string }> }) {
  const params = await paramsPromise
  const area = getArea(params.slug)
  if (!area || hasDedicatedPage(area.slug)) notFound()
  const listings = await listPublicProperties({ areaSlug: area.slug, slim: true }).catch(() => [])
  const parents = ancestorsOf(area.slug)
  const kids = childrenOf(area.slug)
  const crumbs = [{ name: "Home", url: site.url }, { name: "Areas", url: `${site.url}/areas` }, ...[...parents, area].map((a) => ({ name: a.name, url: `${site.url}${areaHref(a.slug)}` }))]
  const schema = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: c.url })) }

  return <main className="catalog-page">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(schema) }} />
    <section className="catalog-page-hero"><div className="catalog-shell">
      <p>{[...parents, area].map((a) => a.name.toUpperCase()).join(" / ")}</p>
      <h1>{area.name} <em>Properties.</em></h1>
      <span>Browse houses, villas, plots and rentals in {area.name}, Karachi. Availability, pricing and viewings are confirmed by the DHA Karachi Villas team.</span>
    </div></section>
    <section className="catalog-section"><div className="catalog-shell">
      {kids.length ? <div className="catalog-chip-row" aria-label="Sub areas"><span>Sub areas</span>{kids.map((k) => <Link key={k.slug} className="catalog-chip" href={areaHref(k.slug)}>{k.name.replace(`${area.name} `, "").replace(/[()]/g, "")}</Link>)}</div> : null}
      <div className="catalog-results-title"><strong>{listings.length} listing{listings.length === 1 ? "" : "s"} in {area.name}</strong><span>Availability is confirmed by the team.</span></div>
      {listings.length ? <PaginatedProperties properties={listings} /> : <div className="catalog-empty"><strong>No current listings in {area.name}.</strong><span>New properties are added regularly. Ask the team about off market options.</span><Link href="/properties">Browse all properties <ArrowUpRight size={15} /></Link><a href={whatsappLink(`Hi, I am looking for a property in ${area.name}.`)} target="_blank" rel="noreferrer">WhatsApp the team <ArrowUpRight size={15} /></a></div>}
    </div></section>
    <section className="catalog-section catalog-soft-section"><div className="catalog-shell catalog-cta catalog-cta-light"><div><p>LOOKING IN {area.name.toUpperCase()}?</p><h2>Tell us what you need.</h2></div><Link href="/contact">Talk to the team <ArrowUpRight size={17} /></Link></div></section>
  </main>
}
