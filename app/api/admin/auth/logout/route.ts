import { NextResponse } from "next/server"
import { clearSessionCookie, destroySession } from "@/lib/admin-auth"
import { hasDb } from "@/lib/db"
import { isSameOrigin } from "@/lib/security"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return NextResponse.json({ error: "Cross-site request blocked" }, { status: 403 })
  if (hasDb()) await destroySession().catch(() => {})
  const res = NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } })
  clearSessionCookie(res)
  return res
}
