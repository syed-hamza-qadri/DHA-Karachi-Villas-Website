// Media URL helpers (pure; safe on server and client).
//
// Database values stay exactly as migrated (original Supabase URLs) or, for new uploads, `r2:<base>`.
// At read time they are mapped to our own `/media/...` route, which serves private R2 objects with
// immutable CDN caching. Variants: <base>/480.webp, <base>/960.webp, <base>/1600.webp.
// Switching to a custom media domain later only changes MEDIA_BASE.

export const MEDIA_BASE = process.env.NEXT_PUBLIC_MEDIA_BASE_URL?.replace(/\/$/, "") || "/media"
export const IMAGE_WIDTHS = [480, 960, 1600] as const
export const PLACEHOLDER_IMAGE = "/placeholder.svg"

const SUPABASE_RE = /^https?:\/\/[^/]+\/storage\/v1\/object\/public\/property-images\/(.+)$/

/** Base path (without width/extension) for a stored reference, or null when it is not R2-backed. */
export function mediaBase(ref: string): string | null {
  if (ref.startsWith("r2:")) return ref.slice(3)
  const m = ref.match(SUPABASE_RE)
  if (m) return `variants/${decodeURIComponent(m[1]).replace(/\.[^./]+$/, "")}`
  return null
}

/** Legacy original key in R2 for a Supabase URL (used when deleting). */
export function legacyOriginalKey(ref: string): string | null {
  const m = ref.match(SUPABASE_RE)
  return m ? `originals/${decodeURIComponent(m[1])}` : null
}

const encodePath = (p: string) => p.split("/").map(encodeURIComponent).join("/")

/** Largest variant URL for a reference; unknown or external URLs pass through unchanged. */
export function imageUrl(ref: string | null | undefined, r2Enabled: boolean): string {
  if (!ref) return PLACEHOLDER_IMAGE
  if (!r2Enabled) return ref.startsWith("r2:") ? PLACEHOLDER_IMAGE : ref
  const base = mediaBase(ref)
  return base ? `${MEDIA_BASE}/${encodePath(base)}/1600.webp` : ref
}

/** srcSet/sizes for a URL produced by imageUrl(); other URLs get a plain src. */
export function responsiveImage(url: string, sizes: string) {
  const m = url.match(/^(.*)\/1600\.webp$/)
  if (!m) return { src: url }
  return { src: `${m[1]}/960.webp`, srcSet: IMAGE_WIDTHS.map((w) => `${m[1]}/${w}.webp ${w}w`).join(", "), sizes }
}
