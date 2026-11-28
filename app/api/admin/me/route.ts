import { NextResponse } from "next/server"
import { getAdminSession } from "@/lib/admin-auth"
import { hasDb } from "@/lib/db"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET() {
  const headers = { "Cache-Control": "no-store" }
  if (!hasDb()) return NextResponse.json({ configured: false, authenticated: false }, { headers })
  const session = await getAdminSession().catch(() => null)
  return NextResponse.json(session ? { configured: true, authenticated: true, email: session.email, role: session.role, developer: session.developer } : { configured: true, authenticated: false }, { headers })
}
