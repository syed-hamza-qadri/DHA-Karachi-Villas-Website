import { NextResponse, type NextRequest } from "next/server"

// Old listing addresses were built from the internal id (/properties/MB3416, /properties/ID%20%23%20KI6552).
// They now move permanently to the readable address. This runs only for /properties/<one segment>, and readable
// addresses (three or more lowercase words joined by hyphens) pass straight through without any lookup.
const READABLE = /^[a-z0-9]+(?:-[a-z0-9]+){2,}$/

export const config = { matcher: "/properties/:segment" }

export async function middleware(req: NextRequest) {
  const raw = req.nextUrl.pathname.slice("/properties/".length)
  let segment = raw
  try { segment = decodeURIComponent(raw) } catch { /* keep as is */ }
  if (!segment || READABLE.test(segment)) return NextResponse.next()
  try {
    const res = await fetch(new URL(`/api/resolve-property?key=${encodeURIComponent(segment)}`, req.url))
    if (res.ok) {
      const { slug } = (await res.json()) as { slug?: string }
      if (slug && slug !== segment) {
        const url = req.nextUrl.clone()
        url.pathname = `/properties/${slug}`
        return NextResponse.redirect(url, 308)
      }
    }
  } catch { /* fall through: the page itself also redirects and shows a 404 when nothing matches */ }
  return NextResponse.next()
}
