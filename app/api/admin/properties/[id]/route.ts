import { NextResponse } from "next/server"
import { authorize, logAudit } from "@/lib/admin-auth"
import { deleteImageObjects } from "@/lib/images"
import { adminGetRaw, deletePropertyRow, imageStillReferenced, updatePropertyRow } from "@/lib/properties"
import { revalidateCatalog } from "@/lib/revalidate"
import { propertySchema } from "@/lib/validation"
import { makeSlug } from "@/lib/slug"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
const noStore = { "Cache-Control": "no-store" }
const slugOfRow = (row: Record<string, unknown> | null, id: string, title: string) => (row && typeof row.slug === "string" && row.slug) || makeSlug(String(row?.title ?? title), id)

export async function PATCH(req: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise
  const auth = await authorize(req)
  if ("response" in auth) return auth.response
  const parsed = propertySchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid property", field: parsed.error.issues[0]?.path.join(".") }, { status: 400, headers: noStore })
  const { id: _ignored, ...data } = parsed.data
  const before = await adminGetRaw(params.id)
  const ok = await updatePropertyRow(params.id, data)
  if (!ok) return NextResponse.json({ error: "Property not found" }, { status: 404, headers: noStore })
  await logAudit(auth.session.email, "update", "property", params.id, { title: data.title, availability: data.availability })
  revalidateCatalog(slugOfRow(before, params.id, data.title), params.id)
  return NextResponse.json({ ok: true }, { headers: noStore })
}

// Deleting a listing is owner-only and also frees its images in R2 (unless another listing still uses them).
export async function DELETE(req: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise
  const auth = await authorize(req, { owner: true })
  if ("response" in auth) return auth.response
  const existing = await adminGetRaw(params.id)
  if (!existing) return NextResponse.json({ error: "Property not found" }, { status: 404, headers: noStore })
  const refs = await deletePropertyRow(params.id)
  let freed = 0
  for (const ref of refs) {
    if (!(await imageStillReferenced(ref))) freed += await deleteImageObjects(ref).catch(() => 0)
  }
  await logAudit(auth.session.email, "delete", "property", params.id, { imagesChecked: refs.length, objectsDeleted: freed })
  revalidateCatalog(slugOfRow(existing, params.id, ""), params.id)
  return NextResponse.json({ ok: true, objectsDeleted: freed }, { headers: noStore })
}
