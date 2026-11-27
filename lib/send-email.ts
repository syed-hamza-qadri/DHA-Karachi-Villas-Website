"use server"

import { headers } from "next/headers"
import { hasDb, query } from "@/lib/db"
import { sendEmail, staffEnquiryEmail, visitorAckEmail } from "@/lib/email"
import { clientIp, rateLimit, sha256 } from "@/lib/security"
import { site } from "@/lib/site"
import { enquirySchema } from "@/lib/validation"

interface ContactFormData {
  name: string
  email: string
  phone: string
  purpose: string
  propertyType: string
  customPropertyType?: string
  message: string
  propertyId?: string | null
  website?: string
}

// Server action behind the contact form. Validates, rate-limits, stores the lead in Neon (so it is never lost)
// and emails the team through Resend. The API key comes from RESEND_API_KEY only.
export async function sendContactEmail(formData: ContactFormData): Promise<{ success: boolean; error?: string }> {
  const parsed = enquirySchema.safeParse(formData)
  if (!parsed.success) return { success: false, error: parsed.error.issues[0]?.message ?? "Please check the form" }
  const d = parsed.data
  if (d.website) return { success: true } // honeypot filled: pretend success, store nothing

  const h = await headers()
  const ip = clientIp(h)
  if (hasDb()) {
    const allowed = (await rateLimit("enquiry-ip", ip, 6, 3600).catch(() => true)) && (await rateLimit("enquiry-email", d.email.toLowerCase(), 4, 3600).catch(() => true))
    if (!allowed) return { success: false, error: "Too many messages. Please call or WhatsApp us instead." }
  }

  const propertyType = d.propertyType === "other" ? d.customPropertyType : d.propertyType
  const lead = { name: d.name, email: d.email, phone: d.phone, purpose: d.purpose, propertyType, message: d.message, propertyId: d.propertyId ?? null }

  let stored = false
  if (hasDb()) {
    try {
      await query(
        "insert into public.enquiries (name, email, phone, purpose, property_type, message, property_id, consent, ip_hash, user_agent) values ($1,$2,$3,$4,$5,$6,$7,true,$8,$9)",
        [d.name, d.email, d.phone, d.purpose || null, propertyType || null, d.message, d.propertyId ?? null, sha256(ip), h.get("user-agent")?.slice(0, 300) ?? null],
      )
      stored = true
    } catch (e) {
      console.error("enquiry insert failed", e)
    }
  }

  const to = process.env.ENQUIRY_TO_EMAIL || site.email
  const staff = await sendEmail({ to, replyTo: d.email, ...staffEnquiryEmail(lead) })
  if (staff.ok) void sendEmail({ to: d.email, ...visitorAckEmail(lead) })

  // Success if the lead reached us by at least one route.
  return stored || staff.ok ? { success: true } : { success: false, error: "We could not send your message. Please call or WhatsApp us." }
}
