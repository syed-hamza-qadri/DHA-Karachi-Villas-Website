import "server-only"
import { areaAndDescendants, areas, getArea } from "@/lib/locations"
import { listPublicProperties } from "@/lib/properties"
import { formatPrice, priceWords, type Property } from "@/lib/property-types"
import { displayId } from "@/lib/slug"
import { site } from "@/lib/site"
import type { CompareTable, PropertyCard } from "@/lib/assistant/types"

// Read only access to the public listing data. Nothing here can write to the database.

// ---- listings (cached for a minute so a busy chat does not hit the database on every message) -------------------------
let cache: { at: number; items: Property[] } | null = null
export async function allListings(): Promise<Property[]> {
  if (cache && Date.now() - cache.at < 60_000) return cache.items
  const items = await listPublicProperties({}).catch(() => [])
  cache = { at: Date.now(), items }
  return items
}

export const cardOf = (p: Property): PropertyCard => ({
  id: displayId(p.id),
  slug: p.slug,
  title: p.title,
  priceText: `PKR ${priceWords(p.price)}${p.status === "For Rent" ? " per month" : ""}`,
  location: p.location,
  status: p.status,
  type: p.type,
  beds: p.bedrooms ?? null,
  baths: p.bathrooms ?? null,
  size: p.area ? p.area.trim() : null,
  image: p.images[0] || p.image || null,
  url: `/properties/${p.slug}`,
  availability: p.availability,
})

// ---- listing ids in a message -------------------------------------------------------------------------------------------
export function findListingsByIds(text: string, items: Property[]): Property[] {
  const found: Property[] = []
  const upper = text.toUpperCase()
  for (const m of upper.matchAll(/\b([A-Z]{1,3}\d{3,6})\b/g)) {
    const p = items.find((x) => displayId(x.id).toUpperCase() === m[1])
    if (p && !found.includes(p)) found.push(p)
  }
  return found
}

// ---- understanding what the visitor wants to find ------------------------------------------------------------------------
export interface Criteria {
  purpose?: "For Sale" | "For Rent"
  areaSlug?: string
  type?: string
  beds?: number
  min?: number
  max?: number
  yards?: number
  words: string[]
}

const ROMAN: Record<string, number> = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8 }
const FEATURE_WORDS: [RegExp, string][] = [
  [/\b(pool|swimming)\b/, "pool"], [/\bbasement\b/, "basement"], [/\b(lift|elevator)\b/, "lift"], [/\b(lawn|garden)\b/, "lawn"], [/\bfurnished\b/, "furnished"],
  [/\b(sea[- ]?(facing|view)|seaview)\b/, "sea"], [/\bcorner\b/, "corner"], [/\bwest[- ]?open\b/, "west open"], [/\b(2|two)[- ]?unit\b/, "unit"], [/\b(jori|pair)\b/, "jori"],
  [/\bpenthouse\b/, "penthouse"], [/\bduplex\b/, "duplex"], [/\bbrand[- ]?new\b/, "brand new"], [/\brenovated\b/, "renovated"], [/\b(gym|gymnasium)\b/, "gym"],
  [/\b(theatre|theater|cinema)\b/, "theatre"], [/\bterrace\b/, "terrace"], [/\bgenerator\b/, "generator"], [/\bsolar\b/, "solar"], [/\bjacuzzi\b/, "jacuzzi"],
]

function areaFromText(t: string): string | undefined {
  if (/\bclifton\b/.test(t)) {
    const b = t.match(/\bblock\s*(\d)\b/)
    return b ? `clifton-block-${b[1]}` : "clifton"
  }
  if (/\bbath island\b/.test(t)) return "bath-island"
  if (/\bcivil lines\b/.test(t)) return "civil-lines"
  let n: number | undefined
  const d = t.match(/\b(?:phase|ph|dha)\s*[-#.]?\s*(\d)\b/)
  if (d) n = Number(d[1])
  const r = t.match(/\bphase\s*(viii|vii|vi|iv|v|iii|ii|i)\b/)
  if (!n && r) n = ROMAN[r[1]]
  if (!n) return undefined
  if (n === 8) {
    if (/\bsector\s*e[- ]?8\b/.test(t)) return "dha-phase-8-sector-e-8"
    const z = t.match(/\bzone\s*([a-e])\b/)
    if (z) return `dha-phase-8-zone-${z[1]}`
  }
  if (/\bext(ension)?\b/.test(t) && getArea(`dha-phase-${n}-extension`)) return `dha-phase-${n}-extension`
  return getArea(`dha-phase-${n}`) ? `dha-phase-${n}` : undefined
}

const UNIT: Record<string, number> = { crore: 1e7, crores: 1e7, cr: 1e7, lakh: 1e5, lakhs: 1e5, lac: 1e5, lacs: 1e5, million: 1e6, millions: 1e6, mil: 1e6, m: 1e6 }

function budgetFromText(t: string): { min?: number; max?: number } {
  const vals: number[] = []
  for (const m of t.matchAll(/(\d+(?:\.\d+)?)\s*(crores?|cr|lakhs?|lacs?|millions?|mil|m)\b/g)) vals.push(Number(m[1]) * UNIT[m[2]])
  if (!vals.length) {
    const raw = t.match(/\b(?:budget|rent|price|under|below|upto|up to|max|within)\D{0,12}(\d{6,10})\b/)
    if (raw) vals.push(Number(raw[1]))
  }
  if (!vals.length) return {}
  if (vals.length >= 2) return { min: Math.min(vals[0], vals[1]), max: Math.max(vals[0], vals[1]) }
  const v = vals[0]
  if (/\b(under|below|upto|up to|max|maximum|within|less than|not more than|at most|tak|se kam|andar)\b/.test(t)) return { max: v }
  if (/\b(above|over|more than|minimum|min|at least|se zyada|se ziada|se upar)\b/.test(t)) return { min: v }
  return { min: v * 0.7, max: v * 1.3 }
}

export function parseCriteria(textRaw: string): Criteria {
  const t = textRaw.toLowerCase().normalize("NFKC")
  const c: Criteria = { words: [] }
  if (/\b(rent|rental|rentals|renting|kiraya|kiraye|lease|tenant|tenancy)\b/.test(t)) c.purpose = "For Rent"
  else if (/\b(sale|buy|buying|purchase|purchasing|khareed\w*|bech\w*|selling price)\b/.test(t)) c.purpose = "For Sale"
  c.areaSlug = areaFromText(t)
  if (/\b(plot|plots|land)\b/.test(t)) c.type = "plot"
  else if (/\b(apartment|apartments|flat|flats|penthouse)\b/.test(t)) c.type = "apartment"
  else if (/\b(house|houses|villa|villas|bungalow|bungalows|mansion|kothi|home|homes|ghar|makan)\b/.test(t)) c.type = "house"
  else if (/\b(office|offices|shop|shops|showroom|commercial|building)\b/.test(t)) c.type = "commercial"
  const bed = t.match(/\b(\d{1,2})\s*(?:bed|beds|bedroom|bedrooms|br|bhk)\b/)
  if (bed) c.beds = Number(bed[1])
  const y = t.match(/\b(\d{2,4})\s*(?:sq\.?\s*)?(?:yards?|yds?|gaz)\b/)
  if (y) c.yards = Number(y[1])
  const b = budgetFromText(t)
  if (b.min !== undefined) c.min = b.min
  if (b.max !== undefined) c.max = b.max
  for (const [re, w] of FEATURE_WORDS) if (re.test(t)) c.words.push(w)
  return c
}

/** Later messages override earlier ones, so "and in phase 8?" keeps the earlier budget and purpose.
 *  A change of purpose or type is a new search: budget, size, bedrooms and feature words from before are dropped (the area is kept). */
export function mergeCriteria(list: Criteria[]): Criteria {
  const out: Criteria = { words: [] }
  for (const c of list) {
    const newSearch = (c.purpose && out.purpose && c.purpose !== out.purpose) || (c.type && out.type && c.type !== out.type)
    if (newSearch) { delete out.min; delete out.max; delete out.beds; delete out.yards; out.words = []; if (c.type && out.type && c.type !== out.type && !c.purpose) delete out.purpose }
    for (const k of ["purpose", "areaSlug", "type", "beds", "min", "max", "yards"] as const) if (c[k] !== undefined) (out as unknown as Record<string, unknown>)[k] = c[k]
    for (const w of c.words) if (!out.words.includes(w)) out.words.push(w)
    if (c.min !== undefined && c.max === undefined) delete out.max
    if (c.max !== undefined && c.min === undefined) delete out.min
    if (out.type === "plot") delete out.beds
  }
  return out
}

export const hasCriteria = (c: Criteria) => Boolean(c.purpose || c.areaSlug || c.type || c.beds || c.min || c.max || c.yards || c.words.length)

const typeOk = (p: Property, type: string) => {
  const hay = `${p.type} ${p.title}`.toLowerCase()
  if (type === "house") return /house|villa|bungalow|mansion|kothi|home|duplex/.test(hay) && !/plot/.test(p.type.toLowerCase()) && !/penthouse/.test(p.type.toLowerCase())
  if (type === "apartment") return /apartment|flat|penthouse/.test(hay)
  if (type === "commercial") return p.category === "commercial" || /office|shop|showroom|commercial|building/.test(hay)
  return hay.includes(type)
}
const yardsOf = (p: Property): number | null => {
  const m = (p.area || "").match(/(\d{2,5})/) || p.title.match(/(\d{2,4})\s*(?:sq\.?\s*)?(?:yards?|yds?)/i)
  return m ? Number(m[1]) : null
}
const featureOk = (p: Property, w: string) => `${p.title} ${p.features.join(" ")} ${p.description}`.toLowerCase().includes(w)

export interface SearchResult { items: Property[]; total: number; relaxed: string[]; criteria: Criteria }

export function searchListings(all: Property[], c: Criteria): SearchResult {
  const base = all.filter((p) => p.availability === "active" || p.availability === "under_offer")
  const apply = (skip: Set<string>) => base.filter((p) => {
    if (c.purpose && !skip.has("purpose") && p.status !== c.purpose) return false
    if (c.areaSlug && !skip.has("area") && !(p.areaSlug && areaAndDescendants(c.areaSlug).includes(p.areaSlug))) return false
    if (c.type && !skip.has("type") && !typeOk(p, c.type)) return false
    if (c.beds && !skip.has("beds") && (p.bedrooms ?? -1) !== c.beds) return false
    if (c.beds && skip.has("beds") && (p.bedrooms ?? -1) < c.beds) return false
    if (c.yards && !skip.has("size") && yardsOf(p) !== c.yards) return false
    if (c.min !== undefined && !skip.has("budget") && p.price < c.min) return false
    if (c.max !== undefined && !skip.has("budget") && p.price > c.max) return false
    return true
  })
  const order: string[] = ["size", "beds", "budget"]
  const skip = new Set<string>()
  let items = apply(skip)
  const relaxed: string[] = []
  for (const step of order) {
    if (items.length) break
    if (step === "size" && !c.yards) continue
    if (step === "beds" && !c.beds) continue
    if (step === "budget" && c.min === undefined && c.max === undefined) continue
    if (step === "type" && !c.type) continue
    skip.add(step); relaxed.push(step)
    items = apply(skip)
  }
  const centre = c.min !== undefined && c.max !== undefined ? (c.min + c.max) / 2 : c.max ?? c.min
  const score = (p: Property) => {
    let s = 0
    for (const w of c.words) if (featureOk(p, w)) s -= 1_000_000_000
    if (centre !== undefined) s += Math.abs(p.price - centre) / 1000
    return s
  }
  const sorted = c.words.length || centre !== undefined ? [...items].sort((a, b) => score(a) - score(b)) : items
  return { items: sorted.slice(0, 5), total: items.length, relaxed, criteria: c }
}

export function describeCriteria(c: Criteria): string {
  const parts: string[] = []
  if (c.type) parts.push(c.type === "house" ? "houses" : c.type === "plot" ? "plots" : c.type === "apartment" ? "apartments" : "commercial properties")
  else if (c.purpose || c.areaSlug || c.beds || c.yards || c.min !== undefined || c.max !== undefined) parts.push("properties")
  if (c.purpose) parts.push(c.purpose === "For Rent" ? "for rent" : "for sale")
  if (c.areaSlug) parts.push(`in ${getArea(c.areaSlug)?.name ?? "this area"}`)
  if (c.beds) parts.push(`with ${c.beds} bedrooms`)
  if (c.yards) parts.push(`of ${c.yards} yards`)
  if (c.min !== undefined && c.max !== undefined) parts.push(`around PKR ${priceWords(c.min)} to ${priceWords(c.max)}`)
  else if (c.max !== undefined) parts.push(`up to PKR ${priceWords(c.max)}`)
  else if (c.min !== undefined) parts.push(`from PKR ${priceWords(c.min)}`)
  return parts.join(" ") || "properties"
}

// ---- one listing -----------------------------------------------------------------------------------------------------------
export function propertyFacts(p: Property): string {
  const lines = [
    `Listing id: ${displayId(p.id)}`,
    `Title: ${p.title}`,
    `Page: ${site.url}/properties/${p.slug}`,
    `Purpose: ${p.status}. Status: ${p.availability === "active" ? "available" : p.availability === "under_offer" ? "under offer" : p.availability}.`,
    `Price: PKR ${formatPrice(p.price)} (${priceWords(p.price)})${p.status === "For Rent" ? " per month" : ""}. This is the listed asking price; the team confirms the current price.`,
    `Type: ${p.type} (${p.category}).`,
    `Location: ${p.location}${/karachi/i.test(p.location) ? "" : ", Karachi"}.`,
  ]
  if (p.area) lines.push(`Plot area: ${p.area.trim()}.`)
  if (p.buildingSize) lines.push(`Building size: ${p.buildingSize.trim()}.`)
  if (p.bedrooms != null) lines.push(`Bedrooms: ${p.bedrooms}.`)
  if (p.bathrooms != null) lines.push(`Bathrooms: ${p.bathrooms}.`)
  if (p.totalFloors) lines.push(`Floors: ${p.totalFloors}.`)
  if (p.parkingSpaces) lines.push(`Parking spaces: ${p.parkingSpaces}.`)
  if (p.leaseTerm) lines.push(`Lease term: ${p.leaseTerm}.`)
  if (p.features.length) lines.push(`Features: ${p.features.join(", ")}.`)
  lines.push(`Photos: ${p.images.length}. Video: ${p.video ? "yes" : "no"}.`)
  if (p.description) lines.push(`Description from the listing: ${p.description.replace(/\s+/g, " ").slice(0, 900)}`)
  return lines.join("\n")
}

const norm = (s: string) => s.toLowerCase()
const CHECK: [RegExp, string[]][] = [
  [/\b(pool|swimming)\b/, ["pool", "swimming"]], [/\bbasement\b/, ["basement"]], [/\b(lift|elevator)\b/, ["lift", "elevator"]], [/\b(lawn|garden)\b/, ["lawn", "garden"]],
  [/\bgym\b/, ["gym"]], [/\b(theatre|theater|cinema)\b/, ["theatre", "theater", "cinema"]], [/\b(terrace|roof)\b/, ["terrace", "roof"]], [/\b(generator|backup)\b/, ["generator", "backup"]],
  [/\b(servant|quarter|maid)\b/, ["servant", "quarter", "maid"]], [/\b(garage|parking)\b/, ["garage", "parking"]], [/\bsolar\b/, ["solar"]], [/\b(security|guard|cctv)\b/, ["security", "guard", "cctv"]],
  [/\b(gas)\b/, ["gas"]], [/\b(ac|air.?condition\w*)\b/, ["air condition", "ac "]], [/\bfurnished\b/, ["furnished"]], [/\bcorner\b/, ["corner"]], [/\b(sea|view)\b/, ["sea", "view"]],
  [/\b(west.?open)\b/, ["west open"]], [/\bjacuzzi\b/, ["jacuzzi"]], [/\b(steam|sauna)\b/, ["steam", "sauna"]], [/\b(kitchen)\b/, ["kitchen"]], [/\b(drawing|dining|lounge)\b/, ["drawing", "dining", "lounge"]],
]

/** Answers questions about one listing from its own fields. Returns null when the question is not about a known field. */
export function answerAboutProperty(p: Property, qRaw: string): string | null {
  const q = qRaw.toLowerCase()
  const out: string[] = []
  const id = displayId(p.id)
  if (/\b(price|cost|costs|how much|rate|rates|qeemat|kimat|kitne ka|kitni|asking|budget)\b/.test(q)) out.push(`The listed price for ${id} is PKR ${formatPrice(p.price)} (${priceWords(p.price)})${p.status === "For Rent" ? " per month" : ""}, ${p.status.toLowerCase()}. It is the asking price; the team confirms the current price and availability.`)
  if (/\b(bed|beds|bedroom|bedrooms|kamre|kamray|room|rooms)\b/.test(q)) out.push(p.bedrooms != null ? `It has ${p.bedrooms} bedroom${p.bedrooms === 1 ? "" : "s"}.` : "The listing does not state the number of bedrooms; the team can confirm it.")
  if (/\b(bath|baths|bathroom|bathrooms|washroom|washrooms|toilet)\b/.test(q)) out.push(p.bathrooms != null ? `It has ${p.bathrooms} bathroom${p.bathrooms === 1 ? "" : "s"}.` : "The listing does not state the number of bathrooms; the team can confirm it.")
  if (/\b(size|area|yards?|yds|sq|square|marla|kanal|feet|ft|how (big|large)|kitna bara|kitni badi|plot size|covered)\b/.test(q)) {
    const bits = [p.area ? `plot area ${p.area.trim()}` : null, p.buildingSize ? `building size ${p.buildingSize.trim()}` : null].filter(Boolean)
    out.push(bits.length ? `The listing gives ${bits.join(" and ")}.` : "The listing does not state the size; the team can confirm it.")
  }
  if (/\b(where|location|address|street|locality|kahan|kahaan|phase|zone|block|near|nearby)\b/.test(q)) out.push(`It is located at ${p.location}${/karachi/i.test(p.location) ? "" : ", Karachi"}. The exact address is shared by the team when you request a viewing.`)
  if (/\b(status|available|availability|sold|rented|still|under offer|abhi|mojood)\b/.test(q)) out.push(`On the website it is listed as ${p.availability === "active" ? "available" : p.availability === "under_offer" ? "under offer" : p.availability}. The team confirms the current position before a viewing.`)
  if (/\b(sale|rent|rental|kiraya|buy)\b/.test(q) && !out.length) out.push(`This listing is ${p.status.toLowerCase()}.`)
  if (/\b(photo|photos|picture|pictures|image|images|video|videos|tasveer|tasaveer)\b/.test(q)) out.push(`The listing has ${p.images.length} photo${p.images.length === 1 ? "" : "s"}${p.video ? " and a video" : ""} on this page.`)
  if (/\b(id|reference|listing number|property number)\b/.test(q)) out.push(`The listing id is ${id}. Quote it when you contact the team.`)
  if (/\b(floor|floors|storey|story|storeys)\b/.test(q)) out.push(p.totalFloors ? `It has ${p.totalFloors} floors.` : "The listing does not state the number of floors; the team can confirm it.")
  if (/\b(lease|tenancy|contract)\b/.test(q)) out.push(p.leaseTerm ? `Lease term: ${p.leaseTerm}.` : "The listing does not state a lease term; the team can confirm it.")
  if (/\b(features?|amenit\w+|facilit\w+|what.?s included|includes?|kya kya|specification|specs|highlights?)\b/.test(q) && p.features.length) out.push(`Listed features: ${p.features.slice(0, 12).join(", ")}.`)
  if (!out.length) {
    const hay = norm(`${p.title} ${p.features.join(" ")} ${p.description}`)
    const asked: string[] = []
    for (const [re, keys] of CHECK) if (re.test(q)) asked.push(...keys.slice(0, 1))
    if (asked.length) {
      const hits = CHECK.filter(([re]) => re.test(q)).map(([, keys]) => ({ key: keys[0], yes: keys.some((k) => hay.includes(k)) }))
      for (const h of hits) out.push(h.yes ? `Yes, the listing mentions ${h.key}.` : `The listing does not mention ${h.key}. The team can confirm it for you.`)
    }
  }
  // "how many bedrooms and bathrooms" reads better as one sentence
  const beds = out.findIndex((x) => /^It has \d+ bedrooms?\.$/.test(x))
  const baths = out.findIndex((x) => /^It has [\d.]+ bathrooms?\.$/.test(x))
  if (beds >= 0 && baths >= 0) {
    out[beds] = `It has ${p.bedrooms} bedroom${p.bedrooms === 1 ? "" : "s"} and ${p.bathrooms} bathroom${p.bathrooms === 1 ? "" : "s"}.`
    out.splice(baths, 1)
  }
  return out.length ? out.join(" ") : null
}

// ---- similar and compare ---------------------------------------------------------------------------------------------------
export function similarTo(p: Property, all: Property[]): Property[] {
  const pool = all.filter((x) => x.id !== p.id && (x.availability === "active" || x.availability === "under_offer") && x.status === p.status)
  const score = (x: Property) => {
    let s = Math.abs(Math.log(Math.max(1, x.price) / Math.max(1, p.price)))
    if (x.areaSlug && x.areaSlug === p.areaSlug) s -= 0.6
    else if (x.areaSlug && p.areaSlug && (areaAndDescendants(x.areaSlug).includes(p.areaSlug) || areaAndDescendants(p.areaSlug).includes(x.areaSlug))) s -= 0.3
    if (x.type === p.type) s -= 0.3
    if (x.bedrooms && x.bedrooms === p.bedrooms) s -= 0.15
    const ya = yardsOf(x), yb = yardsOf(p)
    if (ya && yb && ya === yb) s -= 0.2
    return s
  }
  return pool.filter((x) => Math.abs(Math.log(Math.max(1, x.price) / Math.max(1, p.price))) < 0.7).sort((a, b) => score(a) - score(b)).slice(0, 4)
}

export function compareTable(a: Property, b: Property): CompareTable {
  const row = (label: string, f: (p: Property) => string | number | null | undefined) => ({ label, values: [a, b].map((p) => String(f(p) ?? "Not stated")) })
  return {
    heads: [displayId(a.id), displayId(b.id)],
    rows: [
      row("Price", (p) => `PKR ${priceWords(p.price)}${p.status === "For Rent" ? " / month" : ""}`),
      row("Purpose", (p) => p.status),
      row("Type", (p) => p.type.charAt(0).toUpperCase() + p.type.slice(1)),
      row("Location", (p) => p.location),
      row("Plot area", (p) => p.area?.trim()),
      row("Bedrooms", (p) => p.bedrooms),
      row("Bathrooms", (p) => p.bathrooms),
      row("Status", (p) => (p.availability === "active" ? "Available" : p.availability === "under_offer" ? "Under offer" : p.availability)),
      row("Features", (p) => p.features.slice(0, 4).join(", ") || null),
    ],
  }
}

// ---- unit and price conversions --------------------------------------------------------------------------------------------
const SQFT_PER: Record<string, number> = { "sq yd": 9, "sq ft": 1, "sq m": 10.7639, marla: 272.25, kanal: 5445 }
const fmtN = (n: number) => new Intl.NumberFormat("en-PK", { maximumFractionDigits: n < 10 ? 2 : 1 }).format(n)

export function convertText(textRaw: string): string | null {
  const t = textRaw.toLowerCase().replace(/(\d),(?=\d{3})/g, "$1")
  const unitRe = "(sq\\.?\\s*yards?|square\\s*yards?|yards?|yds?|gaz|sq\\.?\\s*f(?:ee)?t\\.?|sqft|square\\s*feet|square\\s*foot|feet|ft|sq\\.?\\s*m(?:eters?|etres?)?|square\\s*met(?:er|re)s?|meters?|metres?|marlas?|kanals?)"
  const m = t.match(new RegExp(`(\\d+(?:\\.\\d+)?)\\s*${unitRe}\\b`))
  if (m && /\b(convert|conversion|in|into|to|equal|equals|kitne|kitna|how many|barabar|=)\b/.test(t) && /\b(sq|square|yard|yards|yds|gaz|feet|ft|sqft|meter|metre|marla|kanal)\b/.test(t)) {
    const val = Number(m[1])
    const u = m[2]
    const key = /marla/.test(u) ? "marla" : /kanal/.test(u) ? "kanal" : /yard|yd|gaz/.test(u) ? "sq yd" : /met/.test(u) || /sq\.?\s*m\b/.test(u) ? "sq m" : "sq ft"
    const sqft = val * SQFT_PER[key]
    const lines = (Object.keys(SQFT_PER) as (keyof typeof SQFT_PER)[]).filter((k) => k !== key).map((k) => `${fmtN(sqft / SQFT_PER[k])} ${k}`)
    return `${fmtN(val)} ${key} is about ${lines.join(", ")}. (Marla here means 272.25 sq ft and a kanal is 20 marla; Karachi plots are usually quoted in square yards.)`
  }
  const money = t.match(/(\d+(?:\.\d+)?)\s*(crores?|cr|lakhs?|lacs?|millions?)\b/)
  if (money && /\b(in rupees|rupees|pkr|rs|convert|kitne|how much|equals?|in numbers|digits)\b/.test(t)) {
    const v = Number(money[1]) * UNIT[money[2]]
    return `${fmtN(Number(money[1]))} ${money[2]} is PKR ${formatPrice(v)}. (1 Crore = 10,000,000 and 1 Lakh = 100,000.)`
  }
  const big = t.match(/\b(\d{6,12})\b/)
  if (big && /\b(in words|crore|lakh|convert|kitne|how much)\b/.test(t)) return `PKR ${formatPrice(Number(big[1]))} is ${priceWords(Number(big[1]))}.`
  return null
}

// ---- opening hours (Monday to Saturday 10:00 to 20:00, Pakistan time) ----------------------------------------------------
export function hoursNow(now = new Date()): { open: boolean; text: string } {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Karachi", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(now)
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? ""
  const day = get("weekday")
  const minutes = Number(get("hour")) * 60 + Number(get("minute"))
  const working = day !== "Sun"
  const open = working && minutes >= 600 && minutes < 1200
  if (open) return { open, text: `The office is open now (${site.hours}).` }
  if (working && minutes < 600) return { open, text: `The office opens today at 10:00 AM (${site.hours}).` }
  const next = day === "Sat" || day === "Sun" ? "Monday at 10:00 AM" : "tomorrow at 10:00 AM"
  return { open, text: `The office is closed right now and opens ${next} (${site.hours}). You can leave your details here or message on WhatsApp and the team will reply when they are back.` }
}

export const allAreaMentions = (text: string): string[] => areas.filter((a) => text.toLowerCase().includes(a.name.toLowerCase())).map((a) => a.slug)
