import { NextResponse } from "next/server"
import { z } from "zod"
import { attachSessionCookie, logAudit, verifyLoginCode } from "@/lib/admin-auth"
import { hasDb } from "@/lib/db"
import { clientIp, isSameOrigin } from "@/lib/security"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const body = z.object({ email: z.string().trim().email().max(200), code: z.string().trim().regex(/^\d{6}$/) })

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return NextResponse.json({ error: "Cross-site request blocked" }, { status: 403 })
  if (!hasDb()) return NextResponse.json({ error: "Admin is not configured" }, { status: 503 })
  const parsed = body.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: "Enter the 6-digit code" }, { status: 400 })
  const result = await verifyLoginCode(parsed.data.email, parsed.data.code, clientIp(req.headers), req.headers.get("user-agent")).catch(() => null)
  if (!result) return NextResponse.json({ error: "The code is incorrect or has expired" }, { status: 401, headers: { "Cache-Control": "no-store" } })
  const res = NextResponse.json({ ok: true, role: result.session.role }, { headers: { "Cache-Control": "no-store" } })
  attachSessionCookie(res, result.token)
  await logAudit(result.session.email, "login", "session", null)
  return res
}
