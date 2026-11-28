import "server-only"
import { revalidatePath } from "next/cache"
import { after } from "next/server"
import { getPublicProperty } from "@/lib/properties"
import { site } from "@/lib/site"
import { areas } from "@/lib/locations"

/**
 * Called after any listing change so public pages refresh immediately.
 * Area pages are refreshed by their concrete paths (the dynamic-pattern form did not purge them in testing).
 * The sitemap refreshes on its own schedule (revalidate = 600 s in app/sitemap.ts).
 */
export function revalidateCatalog(slug?: string, id?: string) {
  revalidatePath("/")
  revalidatePath("/properties")
  revalidatePath("/areas")
  for (const a of areas) revalidatePath(`/areas/${a.slug}`)
  revalidatePath("/sitemap.xml")
  if (slug) revalidatePath(`/properties/${slug}`)
  // The old id-based address redirects to the slug; refresh it too so a just-published listing never shows a stale 404 there.
  if (id) revalidatePath(`/properties/${encodeURIComponent(id)}`)
  // Generate the link preview picture right away so the first person who shares the listing does not wait for it.
  if (slug) after(async () => {
    const p = await getPublicProperty(slug).catch(() => null)
    if (p) await fetch(`${site.url}/properties/${p.slug}/share.jpg?v=${Date.parse(p.updatedAt) || 0}`).catch(() => {})
  })
}
