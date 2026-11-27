import type { MetadataRoute } from "next"
import { guides } from "@/lib/guides"
import { areaHref, areas } from "@/lib/locations"
import { areaCounts, listPublicProperties } from "@/lib/properties"
import { site } from "@/lib/site"

export const revalidate = 600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const stable = ["", "/about", "/areas", "/properties", "/houses-for-sale-dha-karachi", "/dha-phase-6", "/dha-phase-8", "/luxury-houses-dha-karachi", "/houses-for-rent-dha-karachi", "/residential-plots-dha-karachi", "/services", "/sell", "/property-management", "/guides", "/faq", "/contact", "/privacy"]
    .map((path) => ({ url: `${site.url}${path}`, changeFrequency: "weekly" as const, priority: path === "" ? 1 : 0.7 }))

  const [listings, counts] = await Promise.all([listPublicProperties({ slim: true }).catch(() => []), areaCounts().catch(() => ({} as Record<string, number>))])
  const withListings = new Set(Object.keys(counts))
  const hasListings = (slug: string): boolean => withListings.has(slug) || areas.some((a) => a.parent === slug && hasListings(a.slug))

  // Only available and under-offer listings are indexable (sold, rented and hidden ones are noindex), so only they are listed here.
  const absolute = (u: string) => (u.startsWith("http") ? u : `${site.url}${u}`)
  const properties = listings.map((p) => ({ url: `${site.url}/properties/${p.slug}`, lastModified: p.updatedAt ? new Date(p.updatedAt) : undefined, changeFrequency: "weekly" as const, priority: 0.8, ...(p.images[0] ? { images: [absolute(p.images[0])] } : {}) }))
  // Area pages are only listed when they have real listings (empty pages are noindex, see app/areas/[slug]).
  const areaPages = areas
    .filter((a) => a.slug !== "dha-phase-6" && a.slug !== "dha-phase-8" && hasListings(a.slug))
    .map((a) => ({ url: `${site.url}${areaHref(a.slug)}`, changeFrequency: "weekly" as const, priority: 0.6 }))

  return [...stable, ...properties, ...areaPages, ...guides.map((g) => ({ url: `${site.url}/guides/${g.slug}`, changeFrequency: "monthly" as const, priority: 0.6 }))]
}
