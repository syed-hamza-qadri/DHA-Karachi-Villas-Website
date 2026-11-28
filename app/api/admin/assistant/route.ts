import { NextResponse } from "next/server"
import { authorize } from "@/lib/admin-auth"
import { query } from "@/lib/db"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const FILTERS: Record<string, string> = {
  all: "true",
  unanswered: "answered = false and flag is null",
  blocked: "flag is not null",
  ai: "source = 'ai'",
}

// What visitors ask the website assistant (questions only, personal numbers already masked, kept 90 days).
export async function GET(req: Request) {
  const auth = await authorize(req)
  if ("response" in auth) return auth.response
  const url = new URL(req.url)
  const asked = url.searchParams.get("filter") || "all"
  const filter = FILTERS[asked] ? asked : "all"
  const limit = Math.min(50, Math.max(1, Number(url.searchParams.get("limit")) || 25))
  const offset = Math.max(0, Number(url.searchParams.get("offset")) || 0)

  // 90 day retention: expired rows are removed whenever someone opens this page.
  await query("delete from public.assistant_messages where at < now() - interval '90 days'").catch(() => {})
  await query("delete from public.assistant_locks where updated_at < now() - interval '90 days'").catch(() => {})

  const where = FILTERS[filter]
  const [stats, perDay, intents, flags, rows, found] = await Promise.all([
    query<{ total: number; today: number; chats: number; answered: number; blocked: number; ai: number; locked: number }>(
      `select count(*)::int total,
              count(*) filter (where at >= date_trunc('day', now()))::int today,
              count(distinct session_hash)::int chats,
              count(*) filter (where answered)::int answered,
              count(*) filter (where flag is not null)::int blocked,
              count(*) filter (where source = 'ai')::int ai,
              (select count(*)::int from public.assistant_locks where locked_until > now()) locked
       from public.assistant_messages`,
    ),
    query<{ d: string; n: number }>(
      `select to_char(g, 'MM-DD') d, coalesce(c.n, 0)::int n
       from generate_series(date_trunc('day', now()) - interval '13 days', date_trunc('day', now()), interval '1 day') g
       left join (select date_trunc('day', at) as day, count(*) as n from public.assistant_messages group by 1) c on c.day = g order by g`,
    ),
    query<{ intent: string; n: number }>("select coalesce(intent, 'other') intent, count(*)::int n from public.assistant_messages where flag is null group by 1 order by 2 desc limit 8"),
    query<{ flag: string; n: number }>("select flag, count(*)::int n from public.assistant_messages where flag is not null group by 1 order by 2 desc"),
    query(`select id, at, page, question, flag, source, answered, intent from public.assistant_messages where ${where} order by at desc limit $1 offset $2`, [limit, offset]),
    query<{ n: number }>(`select count(*)::int n from public.assistant_messages where ${where}`),
  ])
  return NextResponse.json({ stats: stats[0], perDay, intents, flags, rows, found: found[0]?.n ?? 0, filter }, { headers: { "Cache-Control": "no-store" } })
}
