import { NextResponse } from "next/server"
import { z } from "zod"
import { authorize } from "@/lib/admin-auth"
import { writeListing } from "@/lib/assistant/seo-writer"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const schema = z.object({
  title: z.string().max(300).optional(),
  description: z.string().max(10000).optional(),
  type: z.string().max(100).optional(),
  status: z.string().max(20).optional(),
  category: z.string().max(20).optional(),
  location: z.string().max(300).optional(),
  price: z.union([z.string().max(30), z.number()]).nullable().optional(),
  area: z.string().max(60).nullable().optional(),
  buildingSize: z.string().max(60).nullable().optional(),
  bedrooms: z.union([z.string().max(10), z.number()]).nullable().optional(),
  bathrooms: z.union([z.string().max(10), z.number()]).nullable().optional(),
  features: z.array(z.string().max(100)).max(60).optional(),
})

// Admin only: a suggested title and description for a listing, plus a checklist of what to improve.
export async function POST(req: Request) {
  const auth = await authorize(req)
  if ("response" in auth) return auth.response
  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: "Invalid details" }, { status: 400, headers: { "Cache-Control": "no-store" } })
  return NextResponse.json(writeListing(parsed.data), { headers: { "Cache-Control": "no-store" } })
}
