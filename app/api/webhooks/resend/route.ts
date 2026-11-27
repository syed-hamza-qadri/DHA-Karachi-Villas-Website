import { NextResponse } from "next/server"
import { syncInbox, verifyWebhook } from "@/lib/mail"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
export const maxDuration = 30

// Optional instant delivery of inbound mail. Configure in Resend: event email.received, URL <site>/api/webhooks/resend,
// and put the signing secret in RESEND_WEBHOOK_SECRET. Without it, the admin inbox still syncs on demand.
export async function POST(req: Request) {
  const secret = process.env.RESEND_WEBHOOK_SECRET
  if (!secret) return NextResponse.json({ error: "Webhook not configured" }, { status: 503 })
  const raw = await req.text()
  if (!verifyWebhook(raw, req.headers, secret)) return NextResponse.json({ error: "Invalid signature" }, { status: 401 })
  let type = ""
  try { type = String(JSON.parse(raw).type || "") } catch { /* ignore */ }
  if (type === "email.received") await syncInbox()
  return NextResponse.json({ ok: true })
}
