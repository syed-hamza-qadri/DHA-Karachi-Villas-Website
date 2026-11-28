import { NextResponse } from "next/server"
import { z } from "zod"
import { hasDb, query } from "@/lib/db"
import { sendEmail, staffEnquiryEmail, visitorAckEmail } from "@/lib/email"
import { clientIp, isSameOrigin, rateLimit, sha256 } from "@/lib/security"
import { site } from "@/lib/site"
import { displayId } from "@/lib/slug"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
const noStore = { "Cache-Control": "no-store" }

const schema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(80),
  phone: z.string().trim().min(7, "Please enter a valid phone number").max(30).regex(/^[0-9+()\-\s]+$/, "Please enter a valid phone number"),
  email: z.string().trim().max(200).optional().default("").refine((v) => !v || z.string().email().safeParse(v).success, "Please enter a valid email or leave it empty"),
  mode: z.enum(["enquiry", "viewing"]),
  propertyId: z.string().trim().max(40).nullable().optional(),
  preferred: z.string().trim().max(120).optional().default(""),
  note: z.string().trim().max(500).optional().default(""),
  context: z.array(z.string().max(300)).max(4).optional().default([]),
  website: z.string().max(200).optional().default(""), // honeypot
})

// A visitor leaves their details in the chat. It becomes a normal enquiry (same list and e-mail as the contact form), marked "assistant".
export async function POST(req: Request) {
  if (!isSameOrigin(req)) return NextResponse.json({ ok: false, error: "Not allowed." }, { status: 403, headers: noStore })
  const raw = await req.text()
  if (raw.length > 8000) return NextResponse.json({ ok: false, error: "Too much text." }, { status: 413, headers: noStore })
  let body: unknown
  try { body = JSON.parse(raw) } catch { return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400, headers: noStore }) }
  const parsed = schema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ ok: false, error: parsed.error.issues[0]?.message ?? "Please check your details." }, { status: 400, headers: noStore })
  const d = parsed.data
  if (d.website) return NextResponse.json({ ok: true }, { headers: noStore }) // honeypot filled: pretend success, store nothing
  if (!hasDb()) return NextResponse.json({ ok: false, error: "Please call or WhatsApp the team." }, { status: 503, headers: noStore })

  const ip = clientIp(req.headers)
  const allowed = (await rateLimit("assistant-lead-ip", ip, 5, 3600).catch(() => true)) && (await rateLimit("assistant-lead-phone", d.phone.replace(/\D/g, ""), 3, 3600).catch(() => true))
  if (!allowed) return NextResponse.json({ ok: false, error: "Too many requests. Please call or WhatsApp the team instead." }, { status: 429, headers: noStore })

  let propertyId: string | null = null
  let propertyTitle = ""
  if (d.propertyId) {
    const r = await query<{ id: string; title: string }>("select id, title from public.properties where id = $1", [d.propertyId]).catch(() => [])
    if (r[0]) { propertyId = r[0].id; propertyTitle = r[0].title }
  }
  const purpose = d.mode === "viewing" ? "Viewing request (assistant)" : "Enquiry (assistant)"
  const lines = [
    d.mode === "viewing" ? `Viewing request${propertyId ? ` for ${displayId(propertyId)}: ${propertyTitle}` : ""}.` : `Enquiry left through the website assistant${propertyId ? ` about ${displayId(propertyId)}: ${propertyTitle}` : ""}.`,
    d.preferred ? `Preferred day and time: ${d.preferred}` : "",
    d.note ? `Note: ${d.note}` : "",
    d.context.length ? `What the visitor asked in the chat:\n${d.context.map((c) => `- ${c}`).join("\n")}` : "",
  ].filter(Boolean).join("\n\n")

  let stored = false
  try {
    await query(
      "insert into public.enquiries (name, email, phone, purpose, property_type, message, property_id, source, consent, ip_hash, user_agent) values ($1,$2,$3,$4,$5,$6,$7,'assistant',true,$8,$9)",
      [d.name, d.email, d.phone, purpose, null, lines, propertyId, sha256(ip), req.headers.get("user-agent")?.slice(0, 300) ?? null],
    )
    stored = true
  } catch (e) {
    console.error("assistant lead insert failed", e instanceof Error ? e.message : e)
  }
  const lead = { name: d.name, email: d.email, phone: d.phone, purpose, message: lines, propertyId }
  const staff = await sendEmail({ to: process.env.ENQUIRY_TO_EMAIL || site.email, replyTo: d.email || undefined, ...staffEnquiryEmail(lead) })
  if (staff.ok && d.email) void sendEmail({ to: d.email, ...visitorAckEmail(lead) })
  if (!stored && !staff.ok) return NextResponse.json({ ok: false, error: "We could not save your details. Please call or WhatsApp the team." }, { status: 502, headers: noStore })
  return NextResponse.json({ ok: true }, { headers: noStore })
}
