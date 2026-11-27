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
  const result = await requestLoginCode(parsed.data.email, clientIp(req.headers)).catch(() => "failed" as const)
  const noStore = { "Cache-Control": "no-store" }
  if (result === "denied") return NextResponse.json({ error: "This email does not have admin access. Ask the owner to add you." }, { status: 403, headers: noStore })
  if (result === "limited") return NextResponse.json({ error: "Too many attempts. Please wait a while and try again." }, { status: 429, headers: { ...noStore, "Retry-After": "3600" } })
  if (result === "failed") return NextResponse.json({ error: "The code could not be sent. Please try again in a minute." }, { status: 502, headers: noStore })
  return NextResponse.json({ ok: true, message: "A 6-digit code has been sent to your email." }, { headers: noStore })
}
