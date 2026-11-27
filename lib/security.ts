import "server-only"
import crypto from "node:crypto"
import { query } from "@/lib/db"

export const sha256 = (s: string) => crypto.createHash("sha256").update(s).digest("hex")

export function clientIp(headers: Headers): string {
  return headers.get("x-forwarded-for")?.split(",")[0]?.trim() || headers.get("x-real-ip") || "unknown"
}

/** Fixed-window counter in Neon. Returns true while the caller is within the limit. */
export async function rateLimit(bucket: string, key: string, limit: number, windowSeconds: number): Promise<boolean> {
  const rows = await query<{ count: number }>(
    `insert into public.rate_limits (bucket, key, window_start, count)
     values ($1, $2, to_timestamp(floor(extract(epoch from now()) / $3) * $3), 1)
     on conflict (bucket, key, window_start) do update set count = public.rate_limits.count + 1
     returning count`,
    [bucket, sha256(key), windowSeconds],
  )
  if (Math.random() < 0.01) void query("delete from public.rate_limits where window_start < now() - interval '2 days'").catch(() => {})
  return (rows[0]?.count ?? 1) <= limit
}

/** CSRF defence for cookie-authenticated mutations: the request must come from our own origin. */
export function isSameOrigin(req: Request): boolean {
  const host = req.headers.get("host")
  const origin = req.headers.get("origin")
  if (origin) {
    try { return new URL(origin).host === host } catch { return false }
  }
  const fetchSite = req.headers.get("sec-fetch-site")
  return fetchSite === "same-origin"
}

export const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;")
