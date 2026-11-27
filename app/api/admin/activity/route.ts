import { NextResponse } from "next/server"
import { authorize } from "@/lib/admin-auth"
import { query } from "@/lib/db"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

// Audit trail of everything that changes data (sign-ins, listings, uploads, email, users).
export async function GET(req: Request) {
  const auth = await authorize(req)
  if ("response" in auth) return auth.response
  const sp = new URL(req.url).searchParams
  const limit = Math.min(200, Math.max(10, Number(sp.get("limit")) || 50))
  const offset = Math.max(0, Number(sp.get("offset")) || 0)
  const action = (sp.get("action") || "").slice(0, 40)
  const rows = await query(
    "select id, at, actor, action, entity, entity_id, detail from public.audit_log where ($1 = '' or action = $1) order by at desc limit $2 offset $3",
    [action, limit, offset],
  )
  const actions = await query<{ action: string; n: number }>("select action, count(*)::int n from public.audit_log where at > now() - interval '30 days' group by 1 order by 2 desc")
  const total = (await query<{ n: number; last: string | null }>("select count(*)::int n, max(at)::text last from public.audit_log"))[0]
  const found = (await query<{ n: number }>("select count(*)::int n from public.audit_log where ($1 = '' or action = $1)", [action]))[0].n
  return NextResponse.json({ rows, actions, total: total.n, found, last: total.last }, { headers: { "Cache-Control": "no-store" } })
}
