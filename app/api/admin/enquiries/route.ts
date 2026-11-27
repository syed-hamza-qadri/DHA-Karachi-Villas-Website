import { NextResponse } from "next/server"
import { authorize } from "@/lib/admin-auth"
import { query } from "@/lib/db"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET(req: Request) {
  const auth = await authorize(req)
  if ("response" in auth) return auth.response
  const rows = await query("select id, created_at, name, email, phone, purpose, property_type, message, property_id, source, status, notes from public.enquiries order by created_at desc limit 500")
  const counts = await query<{ status: string; n: number }>("select status, count(*)::int n from public.enquiries group by status")
  return NextResponse.json({ enquiries: rows, counts: Object.fromEntries(counts.map((c) => [c.status, c.n])) }, { headers: { "Cache-Control": "no-store" } })
}
