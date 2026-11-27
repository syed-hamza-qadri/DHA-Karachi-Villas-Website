import { NextResponse } from "next/server"
import { authorize, logAudit } from "@/lib/admin-auth"
import { ImageError, storeUploadedImage } from "@/lib/images"
import { imageUrl } from "@/lib/media"
import { r2Configured } from "@/lib/r2"
import { rateLimit } from "@/lib/security"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
export const maxDuration = 30
const noStore = { "Cache-Control": "no-store" }

// Admin-only. Stores a validated image in R2 (480/960/1600 WebP variants) and returns the reference to save on the property.
export async function POST(req: Request) {
  const auth = await authorize(req)
  if ("response" in auth) return auth.response
  if (!r2Configured()) return NextResponse.json({ error: "Image storage is not configured" }, { status: 503, headers: noStore })
  if (!(await rateLimit("upload", auth.session.email, 120, 3600))) return NextResponse.json({ error: "Too many uploads. Please wait a few minutes." }, { status: 429, headers: noStore })

  const form = await req.formData().catch(() => null)
  const file = form?.get("file")
  if (!(file instanceof File)) return NextResponse.json({ error: "No file provided" }, { status: 400, headers: noStore })
  try {
    const { ref, bytes } = await storeUploadedImage(Buffer.from(await file.arrayBuffer()))
    await logAudit(auth.session.email, "upload-image", "media", ref, { bytes })
    return NextResponse.json({ url: ref, preview: imageUrl(ref, true) }, { headers: noStore })
  } catch (e) {
    if (e instanceof ImageError) return NextResponse.json({ error: e.message }, { status: 400, headers: noStore })
    console.error("upload failed", e)
    return NextResponse.json({ error: "Upload failed" }, { status: 500, headers: noStore })
  }
}
