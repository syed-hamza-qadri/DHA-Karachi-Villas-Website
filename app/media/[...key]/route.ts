import { r2Configured, r2Get } from "@/lib/r2"

// Edge runtime: starts instantly and runs close to the visitor; the CDN keeps each image for a year after the first request.
export const runtime = "edge"

// Public, read-only gateway to the private R2 bucket. Every object is immutable (content-addressed
// or migrated once), so responses are cached for a year at the CDN and in browsers.
const ALLOWED = /^(variants|uploads|originals|videos|posters)\/[A-Za-z0-9._\-/]+$/

export async function GET(req: Request, { params: paramsPromise }: { params: Promise<{ key: string[] }> }) {
  const params = await paramsPromise
  const key = params.key.join("/")
  if (!ALLOWED.test(key) || key.includes("..") || !r2Configured()) return new Response("Not found", { status: 404 })

  const upstream = await r2Get(key, req.headers.get("range")).catch(() => null)
  if (!upstream) return new Response("Media temporarily unavailable", { status: 502, headers: { "Cache-Control": "public, max-age=15" } })
  if (upstream.status === 404) return new Response("Not found", { status: 404, headers: { "Cache-Control": "public, max-age=60" } })
  if (!upstream.ok && upstream.status !== 206) return new Response("Media temporarily unavailable", { status: 502, headers: { "Cache-Control": "public, max-age=15" } })

  const headers = new Headers({
    "Content-Type": upstream.headers.get("content-type") || "application/octet-stream",
    "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
    "X-Content-Type-Options": "nosniff",
    "Cross-Origin-Resource-Policy": "cross-origin",
    "Accept-Ranges": "bytes",
  })
  for (const h of ["content-length", "content-range", "etag", "last-modified"]) {
    const v = upstream.headers.get(h)
    if (v) headers.set(h, v)
  }
  return new Response(upstream.body, { status: upstream.status, headers })
}
