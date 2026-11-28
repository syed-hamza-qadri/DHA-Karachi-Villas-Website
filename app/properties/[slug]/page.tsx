import { cache } from "react"
import type { Metadata } from "next"
import { jsonLd } from "@/lib/json-ld"
import { notFound, permanentRedirect } from "next/navigation"
import { PropertyDetail } from "@/components/property-detail"
import { ancestorsOf, areaHref, getArea } from "@/lib/locations"
import { getPublicProperty, listPropertyIds, priceWords } from "@/lib/properties"

// One database read per page render, shared by the page and its metadata. A database error is NOT treated as "listing not found":
// the error makes Next keep serving the last good page instead of caching a wrong 404 or a wrong noindex.
const loadProperty = cache((slug: string) => getPublicProperty(slug))
import { displayId } from "@/lib/slug"
import { site } from "@/lib/site"

export const revalidate = 300
export const dynamicParams = true

export async function generateStaticParams() {
  return (await listPropertyIds().catch(() => [])).map((p) => ({ slug: p.slug }))
}

const clean = (text: string, max: number) => {
  const t = text.replace(/\s+/g, " ").trim()
  return t.length <= max ? t : `${t.slice(0, max - 1).replace(/\s+\S*$/, "")}…`
}

export async function generateMetadata({ params: paramsPromise }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const params = await paramsPromise
  const property = await loadProperty(params.slug)
  if (!property) return { title: "Property not found", robots: { index: false, follow: false } }
  const purpose = property.status === "For Rent" ? "for rent" : "for sale"
  // Many titles already say "for Sale" and name the area; only add what is missing.
  const hasPurpose = /\bfor (sale|rent)\b/i.test(property.title)
  const placeKey = property.location.toLowerCase().split(/[\s,]+/).filter(Boolean).slice(0, 3).join(" ")
  const hasPlace = placeKey.length > 0 && property.title.toLowerCase().includes(placeKey)
  const full = `${property.title}${hasPurpose ? "" : ` ${purpose}`}${hasPlace ? "" : ` in ${property.location}`}`
  // Search results show about 60 characters: shorten at a word, keep the listing id so every title is unique.
  const short = full.length <= 48 ? full : full.slice(0, 49).replace(/\s+\S*$/, "").replace(/\s+(for|in|at|of|and|with|the)$/i, "")
  const title = { absolute: `${short} | ${displayId(property.id)}` }
  const shareTitle = `${short} | ${displayId(property.id)}`
  const kind = property.type.charAt(0).toUpperCase() + property.type.slice(1)
  const description = clean(`${kind} ${purpose} in ${property.location}${/karachi/i.test(property.location) ? "" : ", Karachi"}. PKR ${priceWords(property.price)}. ${property.description}`, 158)
  const image = property.images[0] || property.image
  const shareImage = `${site.url}/properties/${property.slug}/share.jpg?v=${Date.parse(property.updatedAt) || 0}`
  const indexable = property.availability === "active" || property.availability === "under_offer"
  return {
    title,
    description,
    alternates: { canonical: `/properties/${property.slug}` },
    robots: { index: indexable, follow: true },
    openGraph: { title: shareTitle, description, type: "website", url: `/properties/${property.slug}`, images: image ? [{ url: shareImage, width: 1200, height: 630, type: "image/jpeg", alt: property.title }] : undefined },
    twitter: { card: "summary_large_image", title: shareTitle, description, images: image ? [shareImage] : undefined },
  }
}

export default async function PropertyDetailPage({ params: paramsPromise }: { params: Promise<{ slug: string }> }) {
  const params = await paramsPromise
  const property = await loadProperty(params.slug)
  if (!property) notFound()
  // Old id-based addresses (for example /properties/MB3416) move permanently to the readable address.
  if (property.slug !== params.slug) permanentRedirect(`/properties/${property.slug}`)

  const url = `${site.url}/properties/${property.slug}`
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
