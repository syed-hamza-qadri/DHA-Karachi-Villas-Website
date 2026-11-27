import { imageUrl } from "@/lib/media"

/**
 * Right after a photo is uploaded, request its two everyday sizes once from this browser. The CDN then keeps them,
 * so the first visitor from the same region gets the photo instantly instead of waiting for the storage round trip.
 */
export function warmImages(refs: string[]) {
  if (typeof window === "undefined") return
  for (const ref of refs) {
    const m = imageUrl(ref, true).match(/^(.*)\/1600\.webp$/)
    if (!m) continue
    for (const width of [480, 960]) {
      const img = new Image()
      img.decoding = "async"
      img.src = `${m[1]}/${width}.webp`
    }
  }
}
