import { listPublicProperties } from "@/lib/properties"
import { formatPrice } from "@/lib/property-types"
import { site } from "@/lib/site"

// A plain-text index of every current listing, written for AI assistants and search crawlers (see also /llms.txt).
export const revalidate = 3600

export async function GET() {
  const listings = await listPublicProperties({ slim: true }).catch(() => [])
  const lines = listings.map((p) => {
    const facts = [p.status, p.type, `PKR ${formatPrice(p.price)}`, p.location, p.area ? p.area.trim() : null, p.bedrooms ? `${p.bedrooms} bedrooms` : null, p.bathrooms ? `${p.bathrooms} bathrooms` : null].filter(Boolean).join(", ")
    return `- [${p.title}](${site.url}/properties/${p.slug}): ${facts}`
  })
  const body = [
    "# DHA Karachi Villas: current listings",
    "",
    `> ${listings.length} available and under offer properties in DHA Karachi and Clifton. Prices are asking prices in Pakistani rupees. Availability is confirmed by the team before a viewing: ${site.url}/contact, WhatsApp ${site.phoneDisplay}.`,
    "",
    "## Listings",
    ...lines,
    "",
  ].join("\n")
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } })
}
