import "server-only"
import { hasDb, query } from "@/lib/db"
import { areaAndDescendants, detectArea } from "@/lib/locations"
import { imageUrl } from "@/lib/media"
import type { Availability, Property } from "@/lib/property-types"

export * from "@/lib/property-types"

import { makeSlug, plain } from "@/lib/slug"

const r2Enabled = () => Boolean(process.env.R2_BUCKET && process.env.R2_ACCESS_KEY_ID)
const num = (v: unknown): number | null => (v === null || v === undefined || v === "" ? null : Number.isFinite(Number(v)) ? Number(v) : null)
const iso = (v: unknown): string => (v ? new Date(v as string).toISOString() : "")
const strArray = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && x.length > 0) : [])

/** Maps a database row to the frontend Property contract (Neon returns numerics as strings). */
export function mapPropertyRecord(row: Record<string, unknown>): Property {
  const enabled = r2Enabled()
  const refs = strArray(row.images)
  const main = typeof row.image === "string" && row.image ? row.image : refs[0] ?? null
  const images = refs.map((r) => imageUrl(r, enabled))
  const availability = (["active", "under_offer", "sold", "rented", "hidden"].includes(String(row.availability)) ? row.availability : "active") as Availability
  const poster = typeof row.video_poster_key === "string" && row.video_poster_key ? imageUrl(row.video_poster_key, enabled) : null
  return {
    id: String(row.id ?? ""),
    slug: (typeof row.slug === "string" && row.slug) || makeSlug(String(row.title ?? "Untitled property"), String(row.id ?? "")),
    title: plain(String(row.title ?? "Untitled property")).trim(),
    price: num(row.price) ?? 0,
    location: plain(String(row.location ?? "DHA Karachi")).trim(),
    image: main ? imageUrl(main, enabled) : null,
    images,
    type: String(row.type ?? "Property"),
    status: row.status === "For Rent" ? "For Rent" : "For Sale",
    category: row.category === "commercial" ? "commercial" : "residential",
    description: plain(String(row.description ?? "")),
    bedrooms: num(row.bedrooms),
    bathrooms: num(row.bathrooms),
    area: typeof row.area === "string" ? row.area : null,
    buildingSize: typeof row.building_size === "string" ? row.building_size : null,
    totalFloors: num(row.total_floors) ?? undefined,
    parkingSpaces: num(row.parking_spaces) ?? undefined,
    zoning: typeof row.zoning === "string" ? row.zoning : undefined,
    leaseTerm: typeof row.lease_term === "string" ? row.lease_term : undefined,
    features: strArray(row.features).map(plain),
    created_at: iso(row.created_at),
    availability,
    areaSlug: typeof row.area_slug === "string" && row.area_slug ? row.area_slug : detectArea(String(row.location ?? "")),
    updatedAt: iso(row.updated_at ?? row.created_at),
    video: typeof row.video_key === "string" && row.video_key ? { provider: String(row.video_provider ?? "r2"), key: row.video_key, poster, status: String(row.video_status ?? "ready") } : null,
  }
}

const PUBLIC = "availability in ('active','under_offer')"

/** Lighter object for list pages: keeps the first image only and drops long text (smaller HTML and RSC payload). */
export function toCard(p: Property): Property {
  return { ...p, description: "", features: [], images: p.images.slice(0, 1), video: null }
}

export async function listPublicProperties(opts: { limit?: number; areaSlug?: string; slim?: boolean } = {}): Promise<Property[]> {
  if (!hasDb()) return []
  const params: unknown[] = []
  let where = PUBLIC
  if (opts.areaSlug) { params.push(areaAndDescendants(opts.areaSlug)); where += ` and area_slug = any($${params.length}::text[])` }
  let sql = `select * from public.properties where ${where} order by created_at desc`
  if (opts.limit) { params.push(opts.limit); sql += ` limit $${params.length}` }
  const items = (await query(sql, params)).map(mapPropertyRecord)
  return opts.slim ? items.map(toCard) : items
}

/** Detail page: everything except hidden drafts (sold/rented stay reachable with a notice). */
export async function getPublicProperty(id: string): Promise<Property | null> {
  if (!hasDb() || !id) return null
  // Legacy ids can contain spaces or # (for example "ID # KI6552"); depending on how the URL arrives the id may still be percent-encoded.
  let decoded = id
  try { decoded = decodeURIComponent(id) } catch { /* keep as is */ }
  // Matches the public slug first; old id-based addresses (and legacy ids with spaces or #) still resolve so the page can redirect.
  const keys = [...new Set([id, decoded])]
  const rows = await query("select * from public.properties where (slug = any($1::text[]) or id = any($1::text[]) or lower(id) = any($2::text[])) and availability <> 'hidden' order by (slug = any($1::text[])) desc nulls last limit 1", [keys, keys.map((k) => k.toLowerCase())])
  return rows[0] ? mapPropertyRecord(rows[0]) : null
}

export async function listPropertyIds(): Promise<{ id: string; slug: string; updatedAt: string }[]> {
  if (!hasDb()) return []
  const rows = await query<{ id: string; slug: string | null; title: string; updated_at: unknown }>("select id, slug, title, updated_at from public.properties where availability <> 'hidden' order by created_at desc")
  return rows.map((r) => ({ id: r.id, slug: r.slug || makeSlug(r.title, r.id), updatedAt: iso(r.updated_at) }))
}

export async function areaCounts(): Promise<Record<string, number>> {
  if (!hasDb()) return {}
  const rows = await query<{ area_slug: string; n: number }>(`select area_slug, count(*)::int n from public.properties where ${PUBLIC} and area_slug is not null group by area_slug`)
  return Object.fromEntries(rows.map((r) => [r.area_slug, r.n]))
}

// ---- admin ---------------------------------------------------------------------------------------
export async function adminListProperties(): Promise<Property[]> {
  if (!hasDb()) return []
  return (await query("select * from public.properties order by created_at desc")).map(mapPropertyRecord)
}

/**
 * Admin list in the shape the admin screens already use (snake_case, raw stored image references,
 * so edits write back exactly what the database holds). Numerics are coerced (Neon returns strings).
 */
export async function adminListRows(): Promise<Record<string, unknown>[]> {
  if (!hasDb()) return []
  const rows = await query("select * from public.properties order by created_at desc")
  return rows.map((r) => ({
    id: String(r.id),
    title: r.title,
    price: num(r.price) ?? 0,
    location: String(r.location ?? "").trim(),
    image: r.image ?? null,
    images: strArray(r.images),
    type: r.type,
    status: r.status,
    category: r.category,
    description: r.description,
    bedrooms: num(r.bedrooms),
    bathrooms: num(r.bathrooms),
    area: r.area ?? null,
    building_size: r.building_size ?? null,
    lease_term: r.lease_term ?? null,
    features: strArray(r.features),
    created_at: iso(r.created_at),
    availability: r.availability,
    area_slug: r.area_slug ?? detectArea(String(r.location ?? "")),
  }))
}

export async function adminGetRaw(id: string): Promise<Record<string, unknown> | null> {
  const rows = await query("select * from public.properties where id = $1", [id])
  return rows[0] ?? null
}

export async function propertyIdExists(id: string): Promise<boolean> {
  return (await query("select 1 from public.properties where id = $1", [id])).length > 0
}

export interface PropertyWrite {
  title: string
  price: number
  location: string
  type: string
  status: "For Sale" | "For Rent"
  category: "residential" | "commercial"
  description: string
  bedrooms: number | null
  bathrooms: number | null
  area: string | null
  buildingSize: string | null
  features: string[]
  images: string[]
  availability: Availability
  areaSlug: string | null
}

const cols = (p: PropertyWrite) => [
  p.title, String(Math.round(p.price)), p.location, p.images[0] ?? null, p.images, p.type, p.status, p.category, p.description,
  p.bedrooms, p.bathrooms, p.area, p.buildingSize, JSON.stringify(p.features), p.availability, p.areaSlug ?? detectArea(p.location),
]

/** Inserts a listing and returns its public slug (made from the title and id; a counter is added in the rare case it is taken). */
export async function insertProperty(id: string, p: PropertyWrite): Promise<string> {
  const base = makeSlug(p.title, id)
  for (let n = 1; n <= 6; n++) {
    const slug = n === 1 ? base : `${base}-${n}`
    try {
      await query(
        `insert into public.properties (id,title,price,location,image,images,type,status,category,description,bedrooms,bathrooms,area,building_size,features,availability,area_slug,slug)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15::jsonb,$16,$17,$18)`,
        [id, ...cols(p), slug],
      )
      return slug
    } catch (e) {
      if (!String((e as Error).message).includes("properties_slug_key") || n === 6) throw e
    }
  }
  throw new Error("Could not create a unique address for this listing")
}

export async function updatePropertyRow(id: string, p: PropertyWrite): Promise<boolean> {
  const rows = await query(
    `update public.properties set title=$2,price=$3,location=$4,image=$5,images=$6,type=$7,status=$8,category=$9,description=$10,
       bedrooms=$11,bathrooms=$12,area=$13,building_size=$14,features=$15::jsonb,availability=$16,area_slug=$17,slug=coalesce(slug,$18) where id=$1 returning id`,
    [id, ...cols(p), makeSlug(p.title, id)],
  )
  return rows.length > 0
}

export async function deletePropertyRow(id: string): Promise<string[]> {
  const rows = await query<{ image: string | null; images: string[] | null }>("delete from public.properties where id = $1 returning image, images", [id])
  const r = rows[0]
  return r ? Array.from(new Set([...(r.images ?? []), ...(r.image ? [r.image] : [])])) : []
}

/** True when any property other than `exceptId` still references this stored image reference. */
export async function imageStillReferenced(ref: string, exceptId?: string): Promise<boolean> {
  const rows = await query("select 1 from public.properties where ($2::text is null or id <> $2) and ($1 = any(images) or image = $1) limit 1", [ref, exceptId ?? null])
  return rows.length > 0
}
