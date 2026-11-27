import { NextResponse } from "next/server"
import { z } from "zod"
import { requestLoginCode } from "@/lib/admin-auth"
import { hasDb } from "@/lib/db"
import { clientIp, isSameOrigin } from "@/lib/security"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const body = z.object({ email: z.string().trim().email().max(200) })

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return NextResponse.json({ error: "Cross-site request blocked" }, { status: 403 })
  if (!hasDb()) return NextResponse.json({ error: "Admin is not configured" }, { status: 503 })
  const parsed = body.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: "Enter a valid email address" }, { status: 400 })
  await requestLoginCode(parsed.data.email, clientIp(req.headers)).catch(() => {})
  // Same answer whether or not the address is allowed (no account enumeration).
  return NextResponse.json({ ok: true, message: "If this address is allowed, a 6-digit code has been sent." }, { headers: { "Cache-Control": "no-store" } })
}
