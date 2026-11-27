import "server-only"
import { revalidatePath } from "next/cache"
import { areas } from "@/lib/locations"

/**
 * Called after any listing change so public pages refresh immediately.
 * Area pages are refreshed by their concrete paths (the dynamic-pattern form did not purge them in testing).
 * The sitemap refreshes on its own schedule (revalidate = 600 s in app/sitemap.ts).
 */
export function revalidateCatalog(id?: string) {
  revalidatePath("/")
  revalidatePath("/properties")
  revalidatePath("/areas")
  for (const a of areas) revalidatePath(`/areas/${a.slug}`)
  revalidatePath("/sitemap.xml")
  if (id) revalidatePath(`/properties/${id}`)
}
