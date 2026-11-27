import type { Metadata } from "next"
import { jsonLd } from "@/lib/json-ld"
import { notFound } from "next/navigation"
import { PropertyDetail } from "@/components/property-detail"
import { ancestorsOf, areaHref, getArea } from "@/lib/locations"
import { getPublicProperty, listPropertyIds, priceWords } from "@/lib/properties"
import { site } from "@/lib/site"

export const revalidate = 300
export const dynamicParams = true

export async function generateStaticParams() {
  return (await listPropertyIds().catch(() => [])).map((p) => ({ id: p.id }))
}

const clean = (text: string, max: number) => {
  const t = text.replace(/\s+/g, " ").trim()
  return t.length <= max ? t : `${t.slice(0, max - 1).replace(/\s+\S*$/, "")}…`
}

export async function generateMetadata({ params: paramsPromise }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const params = await paramsPromise
  const property = await getPublicProperty(params.id).catch(() => null)
  if (!property) return { title: "Property not found", robots: { index: false, follow: false } }
  const purpose = property.status === "For Rent" ? "for rent" : "for sale"
  // Many titles already say "for Sale" and name the area; only add what is missing.
  const hasPurpose = /\bfor (sale|rent)\b/i.test(property.title)
  const placeKey = property.location.toLowerCase().split(/[\s,]+/).filter(Boolean).slice(0, 3).join(" ")
  const hasPlace = placeKey.length > 0 && property.title.toLowerCase().includes(placeKey)
  const title = `${property.title}${hasPurpose ? "" : ` ${purpose}`}${hasPlace ? "" : ` in ${property.location}`}`
  const description = clean(`${property.type} ${purpose} in ${property.location}, Karachi. PKR ${priceWords(property.price)}. ${property.description}`, 158)
  const image = property.images[0] || property.image
  const indexable = property.availability === "active" || property.availability === "under_offer"
  return {
    title,
    description,
    alternates: { canonical: `/properties/${encodeURIComponent(property.id)}` },
    robots: { index: indexable, follow: true },
    openGraph: { title, description, type: "website", url: `/properties/${encodeURIComponent(property.id)}`, images: image ? [{ url: image, width: 1600, height: 1100, alt: property.title }] : undefined },
    twitter: { card: "summary_large_image", title, description, images: image ? [image] : undefined },
  }
}

export default async function PropertyDetailPage({ params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise
  const property = await getPublicProperty(params.id).catch(() => null)
  if (!property) notFound()

  const url = `${site.url}/properties/${encodeURIComponent(property.id)}`
  const area = getArea(property.areaSlug)
  const crumbs = [
    { name: "Home", url: site.url },
    { name: "Properties", url: `${site.url}/properties` },
    ...(area ? [...ancestorsOf(area.slug), area].map((a) => ({ name: a.name, url: `${site.url}${areaHref(a.slug)}` })) : []),
    { name: property.title, url },
  ]
  const absolute = (u: string) => (u.startsWith("http") ? u : `${site.url}${u}`)
  const schema = [
    {
      "@context": "https://schema.org",
      "@type": "RealEstateListing",
      name: property.title,
      description: clean(property.description, 500),
      url,
      datePosted: property.created_at,
      dateModified: property.updatedAt,
      image: property.images.slice(0, 8).map(absolute),
      contentLocation: { "@type": "Place", name: property.location, address: { "@type": "PostalAddress", addressLocality: "Karachi", addressCountry: "PK" } },
      offers: {
        "@type": "Offer",
        price: property.price,
        priceCurrency: "PKR",
        availability: property.availability === "sold" || property.availability === "rented" ? "https://schema.org/SoldOut" : "https://schema.org/InStock",
        seller: { "@type": "RealEstateAgent", name: site.name, url: site.url, telephone: site.phoneTel },
      },
    },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: c.url })) },
  ]

  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(schema) }} />
    <PropertyDetail property={property} />
  </>
}
