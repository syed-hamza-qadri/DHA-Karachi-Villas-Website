import { NextResponse } from "next/server"
import { z } from "zod"
import { authorize, logAudit, normalizeEmail } from "@/lib/admin-auth"
import { query } from "@/lib/db"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
const noStore = { "Cache-Control": "no-store" }
const schema = z.object({ role: z.enum(["owner", "editor"]).optional(), active: z.boolean().optional() })

export async function PATCH(req: Request, { params: paramsPromise }: { params: Promise<{ email: string }> }) {
  const params = await paramsPromise
  const auth = await authorize(req, { owner: true })
  if ("response" in auth) return auth.response
  const email = normalizeEmail(decodeURIComponent(params.email))
  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: "Invalid update" }, { status: 400, headers: noStore })
  const target = (await query<{ role: string; active: boolean; is_developer: boolean }>("select role, active, is_developer from public.admin_users where email = $1", [email]))[0]
  if (!target) return NextResponse.json({ error: "User not found" }, { status: 404, headers: noStore })
  if (target.is_developer) return NextResponse.json({ error: "The developer account is protected and cannot be changed" }, { status: 403, headers: noStore })
  if (email === auth.session.email) return NextResponse.json({ error: "You cannot change your own role or access" }, { status: 400, headers: noStore })
  // There must always be at least one active owner.
  const losesOwner = target.role === "owner" && target.active && (parsed.data.role === "editor" || parsed.data.active === false)
  if (losesOwner) {
    const owners = (await query<{ n: number }>("select count(*)::int n from public.admin_users where role = 'owner' and active and email <> $1", [email]))[0].n
    if (owners < 1) return NextResponse.json({ error: "At least one active owner is required" }, { status: 400, headers: noStore })
  }
  await query("update public.admin_users set role = coalesce($2, role), active = coalesce($3, active) where email = $1", [email, parsed.data.role ?? null, parsed.data.active ?? null])
  if (parsed.data.active === false) await query("update public.admin_sessions set revoked = true where email = $1", [email])
  await logAudit(auth.session.email, "user-update", "admin_user", email, parsed.data)
  return NextResponse.json({ ok: true }, { headers: noStore })
}
