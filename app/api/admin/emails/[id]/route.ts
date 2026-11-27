import { NextResponse } from "next/server"
import { z } from "zod"
import { authorize } from "@/lib/admin-auth"
import { query } from "@/lib/db"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
const noStore = { "Cache-Control": "no-store" }
const isId = (s: string) => /^[0-9a-f-]{36}$/i.test(s)

export async function GET(req: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise
  const auth = await authorize(req)
  if ("response" in auth) return auth.response
  if (!isId(params.id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 })
  const row = (await query("select * from public.emails where id = $1", [params.id]))[0]
  if (!row) return NextResponse.json({ error: "Message not found" }, { status: 404, headers: noStore })
  if (row.direction === "in" && !row.is_read) await query("update public.emails set is_read = true where id = $1", [params.id])
  return NextResponse.json({ email: { ...row, is_read: true } }, { headers: noStore })
}

const patch = z.object({ is_read: z.boolean().optional(), archived: z.boolean().optional() })

export async function PATCH(req: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise
  const auth = await authorize(req)
  if ("response" in auth) return auth.response
  if (!isId(params.id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 })
  const parsed = patch.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: "Invalid update" }, { status: 400, headers: noStore })
  const rows = await query("update public.emails set is_read = coalesce($2, is_read), archived = coalesce($3, archived) where id = $1 returning id", [params.id, parsed.data.is_read ?? null, parsed.data.archived ?? null])
  if (!rows.length) return NextResponse.json({ error: "Message not found" }, { status: 404, headers: noStore })
  return NextResponse.json({ ok: true }, { headers: noStore })
}
