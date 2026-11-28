import type { Metadata } from "next"
import Link from "next/link"
import { ArrowUpRight, MapPin } from "lucide-react"
import { areaHref, childrenOf, topLevelAreas } from "@/lib/locations"
import { areaCounts } from "@/lib/properties"

export const revalidate = 600

export const metadata: Metadata = {
  title: "Explore DHA Karachi and Clifton Areas",
  description: "Explore property by area: DHA Phases 1 to 8 including extensions and zones, Clifton blocks, Bath Island and Civil Lines. Speak to DHA Karachi Villas to confirm current availability.",
  alternates: { canonical: "/areas" },
}

const chipLabel = (parent: string, child: string) => child.replace(`${parent} `, "").replace(/[()]/g, "")

export default async function AreasPage() {
  const counts = await areaCounts().catch(() => ({} as Record<string, number>))
  const total = (slug: string): number => (counts[slug] ?? 0) + childrenOf(slug).reduce((a, c) => a + total(c.slug), 0)
  const groups = [
    { title: "DHA Karachi", note: "DHA Phases 1 to 8. Extensions, zones and sectors sit under their phase.", items: topLevelAreas("dha") },
    { title: "Clifton and nearby", note: "Clifton blocks 1 to 9, Bath Island and Civil Lines.", items: topLevelAreas("clifton") },
  ]

  return <main className="catalog-page">
    <section className="catalog-page-hero catalog-areas-hero"><div className="catalog-shell"><p>EXPLORE DHA KARACHI AND CLIFTON</p><h1>Begin with the <em>right area.</em></h1><span>Explore current listings by area, then confirm the property details and availability with the team.</span></div></section>
    {groups.map((group) => {
      const withKids = group.items.filter((a) => childrenOf(a.slug).length)
      return <section className="catalog-section" key={group.title}><div className="catalog-shell">
        <div className="catalog-section-heading"><div><p>AREA DIRECTORY</p><h2>{group.title}</h2></div><span>{group.note}</span></div>
        <div className="catalog-area-directory">
          {group.items.map((area, index) => {
            const count = total(area.slug)
            return <Link href={areaHref(area.slug)} key={area.slug}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <MapPin size={23} />
              <h3>{area.name}</h3>
              <p>{count ? `${count} current listing${count === 1 ? "" : "s"}. ` : ""}Browse matching properties and ask the team to confirm what is available.</p>
              <strong>Explore listings <ArrowUpRight size={16} /></strong>
            </Link>
          })}
        </div>
        {withKids.length ? <div className="catalog-subareas" aria-label={`${group.title} sub areas`}>
          {withKids.map((area) => <div className="catalog-subareas-row" key={area.slug}>
            <strong>{area.name}</strong>
            {childrenOf(area.slug).map((kid) => <Link className="catalog-chip" href={areaHref(kid.slug)} key={kid.slug}>{chipLabel(area.name, kid.name)}{counts[kid.slug] ? <em>{counts[kid.slug]}</em> : null}</Link>)}
          </div>)}
        </div> : null}
      </div></section>
    })}
    <section className="catalog-section catalog-soft-section"><div className="catalog-shell catalog-cta catalog-cta-light"><div><p>CAN&apos;T SEE YOUR AREA?</p><h2>Tell us what you are looking for.</h2></div><Link href="/contact">Talk to the team <ArrowUpRight size={17} /></Link></div></section>
  </main>
}
