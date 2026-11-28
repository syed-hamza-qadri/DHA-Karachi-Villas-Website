import "server-only"
import crypto from "node:crypto"
import { cookies } from "next/headers"
import { NextResponse } from "next/server"
import { query } from "@/lib/db"
import { otpEmail, sendEmail } from "@/lib/email"
import { isSameOrigin, rateLimit, sha256 } from "@/lib/security"

// Passwordless admin sign-in: a 6-digit code emailed to an allow-listed address, then an opaque
// session token in an httpOnly cookie. Only a SHA-256 of the token is stored (sessions are revocable).
export const SESSION_COOKIE = "dhakv_admin"
const SESSION_SECONDS = 12 * 3600

export type AdminRole = "owner" | "editor"
export interface AdminSession { email: string; role: AdminRole; developer: boolean }

export const normalizeEmail = (e: string) => e.trim().toLowerCase()

export type CodeRequestResult = "sent" | "denied" | "limited" | "failed"

// Only emails the owner has added get a code. Every lookup is rate limited per IP so the allow-list cannot be guessed in bulk.
export async function requestLoginCode(emailRaw: string, ip: string): Promise<CodeRequestResult> {
  const email = normalizeEmail(emailRaw)
  if (!(await rateLimit("otp-ip", ip, 10, 3600))) return "limited"
  const users = await query("select role from public.admin_users where email = $1 and active", [email])
  if (!users.length) return "denied"
  if (!(await rateLimit("otp-email", email, 5, 3600))) return "limited"
  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0")
  await query("update public.admin_login_codes set used = true where email = $1 and not used", [email])
  await query("insert into public.admin_login_codes (email, code_hash, expires_at) values ($1, $2, now() + interval '10 minutes')", [email, sha256(`${email}:${code}`)])
  const sent = await sendEmail({ to: email, ...otpEmail(code) })
  if (!sent.ok && process.env.NODE_ENV !== "production") console.log(`[dev only] admin code for ${email}: ${code}`)
  return sent.ok ? "sent" : "failed"
}

export async function verifyLoginCode(emailRaw: string, code: string, ip: string, userAgent: string | null): Promise<{ token: string; session: AdminSession } | null> {
  const email = normalizeEmail(emailRaw)
  if (!/^\d{6}$/.test(code)) return null
  if (!(await rateLimit("otp-verify", email, 10, 900)) || !(await rateLimit("otp-verify-ip", ip, 30, 900))) return null
  const rows = await query<{ id: number; code_hash: string; attempts: number }>(
    "select id, code_hash, attempts from public.admin_login_codes where email = $1 and not used and expires_at > now() order by created_at desc limit 1",
    [email],
  )
  const row = rows[0]
  if (!row) return null
  if (row.attempts >= 5) { await query("update public.admin_login_codes set used = true where id = $1", [row.id]); return null }
  await query("update public.admin_login_codes set attempts = attempts + 1 where id = $1", [row.id])
  const given = Buffer.from(sha256(`${email}:${code}`))
  const want = Buffer.from(row.code_hash)
  if (given.length !== want.length || !crypto.timingSafeEqual(given, want)) return null
  await query("update public.admin_login_codes set used = true where id = $1", [row.id])
  const user = (await query<{ role: AdminRole; is_developer: boolean }>("select role, is_developer from public.admin_users where email = $1 and active", [email]))[0]
  if (!user) return null
  await query("update public.admin_users set last_login_at = now() where email = $1", [email])
  const token = crypto.randomBytes(32).toString("base64url")
  await query("insert into public.admin_sessions (token_hash, email, role, expires_at, user_agent) values ($1, $2, $3, now() + ($4 || ' seconds')::interval, $5)", [sha256(token), email, user.role, String(SESSION_SECONDS), userAgent?.slice(0, 300) ?? null])
  return { token, session: { email, role: user.role, developer: user.is_developer } }
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) return null
  const rows = await query<{ email: string; role: AdminRole; developer: boolean }>(
    `select s.email, u.role, u.is_developer as developer from public.admin_sessions s join public.admin_users u on u.email = s.email and u.active
     where s.token_hash = $1 and not s.revoked and s.expires_at > now()`,
    [sha256(token)],
  )
  return rows[0] ?? null
}

export async function destroySession(): Promise<void> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (token) await query("update public.admin_sessions set revoked = true where token_hash = $1", [sha256(token)])
}

export function attachSessionCookie(res: NextResponse, token: string) {
  res.cookies.set(SESSION_COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: SESSION_SECONDS })
}
export function clearSessionCookie(res: NextResponse) {
  res.cookies.set(SESSION_COOKIE, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: 0 })
}

const json = (status: number, error: string) => NextResponse.json({ error }, { status, headers: { "Cache-Control": "no-store" } })

/** Use at the top of every admin API route. Returns the session or a ready-made error response. */
export async function authorize(req: Request, opts: { owner?: boolean; developer?: boolean } = {}): Promise<{ session: AdminSession } | { response: NextResponse }> {
  if (req.method !== "GET" && req.method !== "HEAD" && !isSameOrigin(req)) return { response: json(403, "Cross-site request blocked") }
  const session = await getAdminSession()
  if (!session) return { response: json(401, "Sign in required") }
  if (opts.owner && session.role !== "owner") return { response: json(403, "Owner access required") }
  if (opts.developer && !session.developer) return { response: json(403, "Developer access required") }
  // A stolen session cannot mass-delete or mass-edit: writes are capped per person per hour.
  if (req.method !== "GET" && req.method !== "HEAD" && !(await rateLimit("admin-write", session.email, 400, 3600).catch(() => true))) return { response: json(429, "Too many changes in a short time. Please wait a few minutes.") }
  return { session }
}

export async function logAudit(actor: string, action: string, entity: string, entityId: string | null, detail?: Record<string, unknown>) {
  await query("insert into public.audit_log (actor, action, entity, entity_id, detail) values ($1, $2, $3, $4, $5::jsonb)", [actor, action, entity, entityId, JSON.stringify(detail ?? {})]).catch(() => {})
}
