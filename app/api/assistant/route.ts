import { NextResponse } from "next/server"
import { z } from "zod"
import { handleChat } from "@/lib/assistant/engine"
import { clientIp, isSameOrigin } from "@/lib/security"
import { hasDb } from "@/lib/db"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
export const maxDuration = 20

const noStore = { "Cache-Control": "no-store" }
const schema = z.object({
  message: z.string().max(600),
  history: z.array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().max(1200) })).max(10).default([]),
  path: z.string().max(200).default("/"),
  session: z.string().max(80),
})

// The website assistant. Public, but only reads public listing data, only from our own pages, and is limited per visitor.
export async function POST(req: Request) {
  if (!isSameOrigin(req)) return NextResponse.json({ reply: "Not allowed." }, { status: 403, headers: noStore })
  const raw = await req.text()
  if (raw.length > 12_000) return NextResponse.json({ reply: "That message is too long." }, { status: 413, headers: noStore })
  let body: unknown
  try { body = JSON.parse(raw) } catch { return NextResponse.json({ reply: "Invalid request." }, { status: 400, headers: noStore }) }
  const parsed = schema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ reply: "Invalid request." }, { status: 400, headers: noStore })
  if (!hasDb()) return NextResponse.json({ reply: "The assistant is not available right now. Please call or WhatsApp the team." }, { headers: noStore })
  try {
    const reply = await handleChat(parsed.data, clientIp(req.headers))
    return NextResponse.json(reply, { headers: noStore })
  } catch (e) {
    console.error("assistant error", e instanceof Error ? e.message : e)
    return NextResponse.json({ reply: "Sorry, something went wrong on our side. Please try again, or call or WhatsApp the team.", tone: "normal" }, { status: 200, headers: noStore })
  }
}
