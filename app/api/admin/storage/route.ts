import { NextResponse } from "next/server"
import { authorize } from "@/lib/admin-auth"
import { query } from "@/lib/db"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

// Cloudflare R2 free allowance: 10 GB-month of Standard storage. Counted exactly from our own media table.
const LIMIT_BYTES = 10 * 1000 ** 3

export async function GET(req: Request) {
  const auth = await authorize(req)
  if ("response" in auth) return auth.response
  const rows = await query<{ kind: string; n: number; bytes: string }>("select kind, count(*)::int n, coalesce(sum(bytes),0)::bigint bytes from public.media group by kind")
  const used = rows.reduce((a, r) => a + Number(r.bytes), 0)
  const percent = Math.min(100, (used / LIMIT_BYTES) * 100)
  const level = percent >= 90 ? "critical" : percent >= 70 ? "warning" : "ok"
  const message =
    level === "critical" ? "Storage is almost full. Delete old or sold listings now to stay on the free plan."
    : level === "warning" ? "Storage is filling up. Consider deleting old or sold listings to free space."
    : "Storage is healthy."
  return NextResponse.json({ usedBytes: used, limitBytes: LIMIT_BYTES, percent: Math.round(percent * 10) / 10, level, message, breakdown: rows.map((r) => ({ kind: r.kind, objects: r.n, bytes: Number(r.bytes) })) }, { headers: { "Cache-Control": "no-store" } })
}
