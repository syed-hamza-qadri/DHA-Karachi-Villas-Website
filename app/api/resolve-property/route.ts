import { NextResponse } from "next/server"
import { getPublicProperty } from "@/lib/properties"

export const runtime = "nodejs"

// Public lookup used by the redirect for old id-based listing addresses: id (or slug) in, public slug out.
// Only available listings are answered and only successes are cached, so a listing that was just published is never stuck on a cached miss.
export async function GET(req: Request) {
  const key = (new URL(req.url).searchParams.get("key") || "").slice(0, 200)
  const property = key ? await getPublicProperty(key).catch(() => null) : null
  if (!property) return NextResponse.json({ error: "Not found" }, { status: 404, headers: { "Cache-Control": "no-store" } })
  return NextResponse.json({ slug: property.slug }, { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600" } })
}
