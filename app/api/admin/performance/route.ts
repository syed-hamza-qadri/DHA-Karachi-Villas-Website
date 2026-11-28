import { NextResponse } from "next/server"
import { authorize } from "@/lib/admin-auth"
import { pagePerformance } from "@/lib/dashboard"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET(req: Request) {
  const auth = await authorize(req, { developer: true })
  if ("response" in auth) return auth.response
  const days = Math.min(30, Math.max(1, Number(new URL(req.url).searchParams.get("days")) || 7))
  return NextResponse.json({ days, pages: await pagePerformance(days, 60) }, { headers: { "Cache-Control": "no-store" } })
}
