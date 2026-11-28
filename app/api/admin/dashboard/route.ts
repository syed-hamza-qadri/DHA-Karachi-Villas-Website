import { NextResponse } from "next/server"
import { authorize } from "@/lib/admin-auth"
import { dashboardData } from "@/lib/dashboard"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET(req: Request) {
  const auth = await authorize(req)
  if ("response" in auth) return auth.response
  return NextResponse.json(await dashboardData(auth.session.developer), { headers: { "Cache-Control": "no-store" } })
}
