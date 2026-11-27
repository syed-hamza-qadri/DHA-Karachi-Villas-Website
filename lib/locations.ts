// Location hierarchy supplied by the client (DHA Karachi and Clifton).
// Extensions are sub-areas of their phase; Phase 8 also has Zones A to E and Sector E-8.
// Self-contained (no imports) so it can also run in Node scripts.

export type AreaGroup = "dha" | "clifton"
export interface Area {
  slug: string
  name: string
  group: AreaGroup
  parent: string | null
}

const dhaPhase = (n: number, extension = false): Area[] => {
  const base: Area = { slug: `dha-phase-${n}`, name: `DHA Phase ${n}`, group: "dha", parent: null }
  return extension ? [base, { slug: `dha-phase-${n}-extension`, name: `DHA Phase ${n} (Extension)`, group: "dha", parent: base.slug }] : [base]
}

export const areas: Area[] = [
  ...dhaPhase(1),
  ...dhaPhase(2, true),
  ...dhaPhase(4),
  ...dhaPhase(5, true),
  ...dhaPhase(6),
  ...dhaPhase(7, true),
  ...dhaPhase(8, true),
  ...["A", "B", "C", "D", "E"].map((z) => ({ slug: `dha-phase-8-zone-${z.toLowerCase()}`, name: `DHA Phase 8 Zone ${z}`, group: "dha" as const, parent: "dha-phase-8" })),
  { slug: "dha-phase-8-sector-e-8", name: "DHA Phase 8 Sector E-8", group: "dha", parent: "dha-phase-8" },
  { slug: "clifton", name: "Clifton", group: "clifton", parent: null },
  ...Array.from({ length: 9 }, (_, i) => ({ slug: `clifton-block-${i + 1}`, name: `Clifton Block ${i + 1}`, group: "clifton" as const, parent: "clifton" })),
  { slug: "bath-island", name: "Bath Island", group: "clifton", parent: "clifton" },
  { slug: "civil-lines", name: "Civil Lines", group: "clifton", parent: "clifton" },
]

const bySlug = new Map(areas.map((a) => [a.slug, a]))
export const getArea = (slug?: string | null) => (slug ? bySlug.get(slug) : undefined)
export const childrenOf = (slug: string) => areas.filter((a) => a.parent === slug)
export const topLevelAreas = (group?: AreaGroup) => areas.filter((a) => !a.parent && (!group || a.group === group))

// Slug of the area plus all its descendants (a property in Zone A also belongs to Phase 8).
export function areaAndDescendants(slug: string): string[] {
  const out = [slug]
  for (const c of childrenOf(slug)) out.push(...areaAndDescendants(c.slug))
  return out
}
export function ancestorsOf(slug: string): Area[] {
  const chain: Area[] = []
  let cur = getArea(slug)
  while (cur?.parent) { cur = getArea(cur.parent); if (cur) chain.unshift(cur) }
  return chain
}

// These two already have dedicated, hand-written SEO pages.
const DEDICATED: Record<string, string> = { "dha-phase-6": "/dha-phase-6", "dha-phase-8": "/dha-phase-8" }
export const areaHref = (slug: string) => DEDICATED[slug] ?? `/areas/${slug}`

// Best-effort mapping of the free-text location used in existing listings to the most specific area.
export function detectArea(location: string | null | undefined): string | null {
  const t = (location || "").toLowerCase().replace(/[^a-z0-9()\- ]+/g, " ").replace(/\s+/g, " ")
  if (!t.trim()) return null
  if (t.includes("clifton")) {
    const b = t.match(/block\s*(\d)/)
    return b && Number(b[1]) >= 1 && Number(b[1]) <= 9 ? `clifton-block-${b[1]}` : "clifton"
  }
  if (t.includes("bath island")) return "bath-island"
  if (t.includes("civil lines")) return "civil-lines"
  const p = t.match(/phase\s*(\d)/)
  if (p) {
    const n = Number(p[1])
    if (n === 8) {
      const z = t.match(/zone\s*([a-e])\b/)
      if (z) return `dha-phase-8-zone-${z[1]}`
      if (/sector\s*e-?\s*8/.test(t)) return "dha-phase-8-sector-e-8"
    }
    if (/ext(ension)?/.test(t) && [2, 5, 7, 8].includes(n)) return `dha-phase-${n}-extension`
    if ([1, 2, 4, 5, 6, 7, 8].includes(n)) return `dha-phase-${n}`
  }
  return null
}
