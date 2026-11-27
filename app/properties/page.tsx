import type { Metadata } from "next"
import { jsonLd } from "@/lib/json-ld"
import { PropertyDirectory } from "@/components/property-directory"
import { listPublicProperties } from "@/lib/properties"
import { site } from "@/lib/site"

export const revalidate = 300

export const metadata: Metadata = {
  title: "DHA Karachi Properties for Sale & Rent",
  description: "Browse DHA Karachi homes, villas, plots and rental properties. Filter available DHA listings and contact DHA Karachi Villas for current availability.",
  alternates: { canonical: "/properties" },
}

export default async function PropertiesPage() {
  const properties = await listPublicProperties({ slim: true }).catch(() => [])
  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "DHA Karachi properties",
    itemListElement: properties.slice(0, 30).map((p, i) => ({ "@type": "ListItem", position: i + 1, url: `${site.url}/properties/${encodeURIComponent(p.id)}`, name: p.title })),
  }
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(itemList) }} />
    <PropertyDirectory initialProperties={properties} />
  </>
}
