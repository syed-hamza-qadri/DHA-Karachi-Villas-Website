import "server-only"
import { escapeHtml } from "@/lib/security"
import { site } from "@/lib/site"

// Resend over plain HTTPS. The API key only ever comes from the environment (RESEND_API_KEY).
const FROM = process.env.EMAIL_FROM || `${site.name} <noreply@dhakv.com>`

export async function sendEmail(opts: { to: string | string[]; subject: string; html: string; text: string; replyTo?: string }): Promise<{ ok: boolean; error?: string }> {
  const key = process.env.RESEND_API_KEY
  if (!key) {
    if (process.env.NODE_ENV !== "production") console.log(`[email not sent: RESEND_API_KEY missing] ${opts.subject}\n${opts.text}`)
    return { ok: false, error: "email not configured" }
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: FROM, to: opts.to, subject: opts.subject, html: opts.html, text: opts.text, reply_to: opts.replyTo }),
    })
    if (!res.ok) return { ok: false, error: `Resend responded ${res.status}` }
    return { ok: true }
  } catch {
    return { ok: false, error: "network error" }
  }
}

const shell = (title: string, body: string) => `<!doctype html><html><body style="margin:0;background:#f4f6f8;font-family:Arial,Helvetica,sans-serif;color:#142b3a">
<div style="max-width:600px;margin:0 auto;background:#fff">
<div style="background:#142b3a;color:#fff;padding:22px 26px"><div style="font-size:12px;letter-spacing:2px;color:#f3c7cc">DHA KARACHI VILLAS</div><div style="font-size:21px;margin-top:6px">${title}</div></div>
<div style="padding:26px;line-height:1.6;font-size:15px">${body}</div>
<div style="padding:16px 26px;background:#f4f6f8;color:#667789;font-size:12px">${escapeHtml(site.address.street)}, ${site.address.city}. ${escapeHtml(site.phoneDisplay)}</div>
</div></body></html>`

const row = (label: string, value: string) => `<tr><td style="padding:6px 12px 6px 0;color:#667789;white-space:nowrap;vertical-align:top">${label}</td><td style="padding:6px 0">${value}</td></tr>`

export function otpEmail(code: string) {
  return {
    subject: `Your DHA Karachi Villas admin code: ${code}`,
    html: shell("Admin sign-in code", `<p>Use this code to sign in. It expires in 10 minutes.</p><p style="font-size:32px;letter-spacing:8px;font-weight:bold;margin:18px 0">${escapeHtml(code)}</p><p style="color:#667789">If you did not request this, you can ignore this email.</p>`),
    text: `Your DHA Karachi Villas admin sign-in code is ${code}. It expires in 10 minutes. If you did not request it, ignore this email.`,
  }
}

export interface EnquiryEmail { name: string; email: string; phone: string; purpose?: string; propertyType?: string; message: string; propertyId?: string | null }

export function staffEnquiryEmail(e: EnquiryEmail) {
  const rows = [
    row("Name", escapeHtml(e.name)),
    row("Email", e.email ? `<a href="mailto:${escapeHtml(e.email)}">${escapeHtml(e.email)}</a>` : "Not given"),
    row("Phone", `<a href="tel:${escapeHtml(e.phone)}">${escapeHtml(e.phone)}</a>`),
    e.purpose ? row("Purpose", escapeHtml(e.purpose)) : "",
    e.propertyType ? row("Property type", escapeHtml(e.propertyType)) : "",
    e.propertyId ? row("Property ID", escapeHtml(e.propertyId)) : "",
  ].join("")
  return {
    subject: `New enquiry from ${e.name}${e.purpose ? ` (${e.purpose})` : ""}`,
    html: shell("New website enquiry", `<table style="border-collapse:collapse">${rows}</table><p style="margin-top:18px;white-space:pre-wrap">${escapeHtml(e.message)}</p>`),
    text: `New enquiry\nName: ${e.name}\nEmail: ${e.email}\nPhone: ${e.phone}\n${e.purpose ? `Purpose: ${e.purpose}\n` : ""}${e.propertyType ? `Property type: ${e.propertyType}\n` : ""}${e.propertyId ? `Property ID: ${e.propertyId}\n` : ""}\n${e.message}`,
  }
}

export function visitorAckEmail(e: EnquiryEmail) {
  return {
    subject: "We received your enquiry | DHA Karachi Villas",
    html: shell("Thank you, we received your message", `<p>Dear ${escapeHtml(e.name)},</p><p>Thank you for contacting DHA Karachi Villas. A member of our team will review your message and respond. Availability, pricing and viewing arrangements are always confirmed by a person.</p><p>For a faster reply you can also WhatsApp us on <a href="${site.social.whatsapp}">${escapeHtml(site.phoneDisplay)}</a>.</p>`),
    text: `Dear ${e.name},\n\nThank you for contacting DHA Karachi Villas. A member of our team will review your message and respond. For a faster reply WhatsApp ${site.phoneDisplay}.`,
  }
}
