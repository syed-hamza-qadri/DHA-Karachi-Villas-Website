import sharp from "sharp"
import { NextResponse } from "next/server"
import { getPublicProperty } from "@/lib/properties"
import { r2Configured, r2Get, r2Put } from "@/lib/r2"
import { site } from "@/lib/site"

export const runtime = "nodejs"

// The picture shown when a listing link is pasted in WhatsApp, Facebook, LinkedIn or X.
// Link previews are strict: a small standard JPEG (1200 x 630) served from this site's own address works everywhere,
// whereas the stored WebP photos can be skipped by some apps. The CDN keeps each result for a day.
export async function GET(_req: Request, { params: paramsPromise }: { params: Promise<{ slug: string }> }) {
  const { slug } = await paramsPromise
  const fallback = () => NextResponse.redirect(`${site.url}/opengraph-image`, { status: 302, headers: { "Cache-Control": "public, max-age=300" } })
  const property = await getPublicProperty(slug).catch(() => null)
  const first = property?.images[0] || property?.image
  if (!property || !first || !r2Configured()) return fallback()

  // The listing stores a photo address ending in /1600.webp; the 960 px copy is plenty for a 1200 px card.
  const path = decodeURIComponent(new URL(first, site.url).pathname).replace(/^\/media/, "").replace(/^\//, "")
  const key = path.replace(/\/1600\.webp$/, "/960.webp")
  if (!/^(variants|uploads)\/[A-Za-z0-9._\-/]+$/.test(key) || key.includes("..")) return fallback()
  // Once made, the picture is kept in storage next to the photo, so every later request (from any country) is a plain file read.
  const shareKey = key.replace(/^(variants|uploads)\//, "shares/").replace(/\/960\.webp$/, ".jpg")
  const headers = { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800", "X-Content-Type-Options": "nosniff" }
  try {
    const stored = await r2Get(shareKey).catch(() => null)
    if (stored?.ok) return new Response(stored.body, { headers })
    const upstream = await r2Get(key)
    if (!upstream.ok) return fallback()
    // The whole first photo is shown (nothing cropped off) on a soft, darkened copy of itself that fills the 1.91:1 card.
    const source = await sharp(Buffer.from(await upstream.arrayBuffer())).rotate().toBuffer()
    const [backdrop, photo] = await Promise.all([
      sharp(source).resize(1200, 630, { fit: "cover" }).blur(28).modulate({ brightness: 0.72 }).toBuffer(),
      sharp(source).resize(1200, 630, { fit: "inside", withoutEnlargement: false }).toBuffer(),
    ])
    const jpg = await sharp(backdrop).composite([{ input: photo, gravity: "centre" }]).jpeg({ quality: 80, mozjpeg: true }).toBuffer()
    await r2Put(shareKey, jpg, "image/jpeg").catch(() => {})
    return new Response(new Uint8Array(jpg), { headers })
  } catch {
    return fallback()
  }
}
