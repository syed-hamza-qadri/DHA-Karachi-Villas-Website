import { NextResponse } from "next/server"
import { authorize } from "@/lib/admin-auth"
import { syncInbox } from "@/lib/mail"
import { rateLimit } from "@/lib/security"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
export const maxDuration = 30

// Pulls newly received mail from Resend into the admin inbox.
export async function POST(req: Request) {
  const auth = await authorize(req)
  if ("response" in auth) return auth.response
  if (!(await rateLimit("mail-sync", auth.session.email, 60, 3600))) return NextResponse.json({ error: "Please wait a moment before refreshing again" }, { status: 429 })
  const r = await syncInbox()
  return NextResponse.json(r, { status: r.error ? 502 : 200, headers: { "Cache-Control": "no-store" } })
}
