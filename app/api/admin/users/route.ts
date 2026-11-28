import { NextResponse } from "next/server"
import { z } from "zod"
import { authorize, logAudit, normalizeEmail } from "@/lib/admin-auth"
import { query } from "@/lib/db"
import { sendEmail } from "@/lib/email"
import { site } from "@/lib/site"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
const noStore = { "Cache-Control": "no-store" }

// Owner-only user management: the main account can give other people access to the admin.
export async function GET(req: Request) {
  const auth = await authorize(req, { owner: true })
  if ("response" in auth) return auth.response
  const users = await query("select email, role, active, created_at, created_by, last_login_at, is_developer from public.admin_users order by created_at")
  return NextResponse.json({ users, me: auth.session.email }, { headers: noStore })
}

const addSchema = z.object({ email: z.string().trim().email().max(200), role: z.enum(["owner", "editor"]) })

export async function POST(req: Request) {
  const auth = await authorize(req, { owner: true })
  if ("response" in auth) return auth.response
  const parsed = addSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: "Enter a valid email and a role" }, { status: 400, headers: noStore })
  const email = normalizeEmail(parsed.data.email)
  const exists = await query("select 1 from public.admin_users where email = $1", [email])
  if (exists.length) return NextResponse.json({ error: "This email already has access" }, { status: 409, headers: noStore })
  await query("insert into public.admin_users (email, role, created_by) values ($1, $2, $3)", [email, parsed.data.role, auth.session.email])
  await logAudit(auth.session.email, "user-add", "admin_user", email, { role: parsed.data.role })
  const role = parsed.data.role === "owner" ? "owner (full access)" : "editor (manage listings, enquiries and email; cannot delete listings or manage users)"
  await sendEmail({
    to: email,
    subject: "You now have access to the DHA Karachi Villas admin",
    text: `You have been given ${role} access to the DHA Karachi Villas admin.\n\nSign in at ${site.url}/admin with this email address. We will send you a 6-digit code each time you sign in.`,
    html: `<p>You have been given <strong>${role}</strong> access to the DHA Karachi Villas admin.</p><p>Sign in at <a href="${site.url}/admin">${site.url}/admin</a> with this email address. We will send you a 6-digit code each time you sign in.</p>`,
  })
  return NextResponse.json({ ok: true }, { status: 201, headers: noStore })
}
