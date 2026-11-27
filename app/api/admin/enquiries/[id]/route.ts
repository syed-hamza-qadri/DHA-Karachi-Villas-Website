import { NextResponse } from "next/server"
import { z } from "zod"
import { authorize, logAudit } from "@/lib/admin-auth"
import { query } from "@/lib/db"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
const schema = z.object({ status: z.enum(["new", "contacted", "closed", "spam"]).optional(), notes: z.string().max(4000).optional() })

export async function PATCH(req: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise
  const auth = await authorize(req)
  if ("response" in auth) return auth.response
  if (!/^[0-9a-f-]{36}$/i.test(params.id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 })
  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: "Invalid update" }, { status: 400 })
  const { status, notes } = parsed.data
  const rows = await query("update public.enquiries set status = coalesce($2, status), notes = coalesce($3, notes) where id = $1 returning id", [params.id, status ?? null, notes ?? null])
  if (!rows.length) return NextResponse.json({ error: "Enquiry not found" }, { status: 404 })
  await logAudit(auth.session.email, "update", "enquiry", params.id, { status })
  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } })
}
