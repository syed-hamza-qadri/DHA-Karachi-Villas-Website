import { NextResponse } from "next/server"
import { z } from "zod"
import { authorize, logAudit } from "@/lib/admin-auth"
import { deleteImageObjects } from "@/lib/images"
import { mediaBase } from "@/lib/media"
import { imageStillReferenced } from "@/lib/properties"
import { r2Configured } from "@/lib/r2"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
const noStore = { "Cache-Control": "no-store" }

// Admin-only. Deletes an image's objects from R2 only when no listing still references it.
export async function POST(req: Request) {
  const auth = await authorize(req)
  if ("response" in auth) return auth.response
  if (!r2Configured()) return NextResponse.json({ error: "Image storage is not configured" }, { status: 503, headers: noStore })
  const parsed = z.object({ imageUrl: z.string().min(1).max(600) }).safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: "Image reference is required" }, { status: 400, headers: noStore })
  const ref = parsed.data.imageUrl
  if (!mediaBase(ref)) return NextResponse.json({ message: "Nothing to delete (external image)" }, { status: 200, headers: noStore })
  if (await imageStillReferenced(ref)) return NextResponse.json({ message: "Image is still used by a listing; kept" }, { status: 200, headers: noStore })
  const deleted = await deleteImageObjects(ref)
  await logAudit(auth.session.email, "delete-image", "media", ref, { objectsDeleted: deleted })
  return NextResponse.json({ message: "Image deleted successfully", objectsDeleted: deleted }, { headers: noStore })
}
