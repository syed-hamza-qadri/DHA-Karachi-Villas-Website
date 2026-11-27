import { NextResponse } from "next/server"
import { hasDb, query } from "@/lib/db"
import { clientIp, rateLimit } from "@/lib/security"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

// Public beacon for first-party page-speed samples. Stores no personal data: only path, timings and a device class.
const num = (v: unknown, max = 60000) => (typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= max ? Math.round(v) : null)

function normalizePath(p: string): string | null {
  if (!p.startsWith("/") || p.length > 200 || p.startsWith("/admin") || p.startsWith("/api") || p.startsWith("/media")) return null
  const clean = p.split("?")[0].split("#")[0].replace(/\/+$/, "") || "/"
  return clean
    .replace(/^\/properties\/[^/]+$/, "/properties/[id]")
    .replace(/^\/areas\/[^/]+$/, "/areas/[slug]")
    .replace(/^\/guides\/[^/]+$/, "/guides/[slug]")
}

export async function POST(req: Request) {
  if (!hasDb()) return new NextResponse(null, { status: 204 })
  let body: Record<string, unknown> | null = null
  try { body = JSON.parse(await req.text()) } catch { /* ignore */ }
  if (!body || typeof body.path !== "string") return new NextResponse(null, { status: 400 })
  const path = normalizePath(body.path)
  if (!path) return new NextResponse(null, { status: 204 })
  if (!(await rateLimit("metrics", clientIp(req.headers), 240, 3600).catch(() => false))) return new NextResponse(null, { status: 429 })
  const cls = typeof body.cls === "number" && body.cls >= 0 && body.cls < 10 ? Math.round(body.cls * 1000) / 1000 : null
  await query(
    "insert into public.page_metrics (path, ttfb, fcp, lcp, load, cls, device) values ($1,$2,$3,$4,$5,$6,$7)",
    [path, num(body.ttfb), num(body.fcp), num(body.lcp), num(body.load), cls, body.device === "mobile" ? "mobile" : "desktop"],
  ).catch(() => {})
  return new NextResponse(null, { status: 204 })
}
