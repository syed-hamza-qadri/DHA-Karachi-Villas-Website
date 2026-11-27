import { NextResponse } from "next/server"
import { authorize, logAudit } from "@/lib/admin-auth"
import { adminListRows, insertProperty, propertyIdExists } from "@/lib/properties"
import { revalidateCatalog } from "@/lib/revalidate"
import { propertySchema } from "@/lib/validation"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
const noStore = { "Cache-Control": "no-store" }

export async function GET(req: Request) {
  const auth = await authorize(req)
  if ("response" in auth) return auth.response
  return NextResponse.json({ properties: await adminListRows() }, { headers: noStore })
}

export async function POST(req: Request) {
  const auth = await authorize(req)
  if ("response" in auth) return auth.response
  const parsed = propertySchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid property", field: parsed.error.issues[0]?.path.join(".") }, { status: 400, headers: noStore })
  const { id: wanted, ...data } = parsed.data

  let id = wanted?.trim()
  if (id) {
    if (await propertyIdExists(id)) return NextResponse.json({ error: `Property ID "${id}" already exists. Choose another or leave it blank.` }, { status: 409, headers: noStore })
  } else {
    do { id = `PROP${String(Math.floor(Math.random() * 10000)).padStart(4, "0")}` } while (await propertyIdExists(id))
  }
  const slug = await insertProperty(id, data)
  await logAudit(auth.session.email, "create", "property", id, { title: data.title })
  revalidateCatalog(slug, id)
  return NextResponse.json({ ok: true, id }, { status: 201, headers: noStore })
}
