import "server-only"
import { query } from "@/lib/db"

const one = async <T,>(sql: string, params: unknown[] = []) => (await query<T>(sql, params))[0]

export interface PagePerf { path: string; samples: number; ttfb: number | null; lcp_p75: number | null; load: number | null; mobile: number }

export async function pagePerformance(days = 7, limit = 40): Promise<PagePerf[]> {
  return query<PagePerf>(
    `select path, count(*)::int samples, round(avg(ttfb))::int ttfb,
            round(percentile_cont(0.75) within group (order by lcp))::int lcp_p75, round(avg(load))::int load,
            count(*) filter (where device = 'mobile')::int mobile
     from public.page_metrics where at > now() - ($1 || ' days')::interval group by path order by samples desc limit $2`,
    [String(days), limit],
  )
}

// Page-speed numbers are developer-only: everyone else gets an empty list.
export async function dashboardData(includePerf = false) {
  const [props, byType, byArea, monthly, enq, enqDaily, mail, users, storage, audit, recentEnq, perf, logInfo] = await Promise.all([
    one<Record<string, number>>(`select count(*)::int total,
        count(*) filter (where availability='active')::int active, count(*) filter (where availability='under_offer')::int under_offer,
        count(*) filter (where availability='sold')::int sold, count(*) filter (where availability='rented')::int rented,
        count(*) filter (where availability='hidden')::int hidden,
        count(*) filter (where status='For Sale')::int for_sale, count(*) filter (where status='For Rent')::int for_rent,
        coalesce(sum(coalesce(array_length(images,1),0)),0)::int images, count(*) filter (where video_key is not null)::int videos
      from public.properties`),
    query<{ type: string; n: number }>("select initcap(type) type, count(*)::int n from public.properties group by 1 order by 2 desc limit 8"),
    query<{ area_slug: string | null; n: number }>("select area_slug, count(*)::int n from public.properties where area_slug is not null group by 1 order by 2 desc limit 8"),
    query<{ m: string; n: number }>("select to_char(date_trunc('month', created_at), 'YYYY-MM') m, count(*)::int n from public.properties group by 1 order by 1"),
    one<Record<string, number>>(`select count(*)::int total, count(*) filter (where status='new')::int new,
        count(*) filter (where created_at > now() - interval '7 days')::int last7 from public.enquiries`),
    query<{ d: string; n: number }>(`select to_char(g, 'MM-DD') d, coalesce(c.n, 0)::int n
        from generate_series(date_trunc('day', now()) - interval '29 days', date_trunc('day', now()), interval '1 day') g
        left join (select date_trunc('day', created_at) as day, count(*) as n from public.enquiries group by 1) c on c.day = g order by g`),
    one<Record<string, number>>(`select count(*) filter (where direction='in' and not is_read and not archived)::int unread,
        count(*) filter (where direction='in')::int inbox, count(*) filter (where direction='out' and status='sent')::int sent,
        count(*) filter (where direction='out' and status='failed')::int failed from public.emails`),
    one<{ n: number }>("select count(*)::int n from public.admin_users where active"),
    one<{ bytes: string; images: number; variants: number }>("select coalesce(sum(bytes),0)::bigint bytes, count(*) filter (where kind='original')::int images, count(*) filter (where kind='variant')::int variants from public.media"),
    query("select at, actor, action, entity, entity_id from public.audit_log order by at desc limit 8"),
    query("select id, created_at, name, purpose, status from public.enquiries order by created_at desc limit 5"),
    includePerf ? pagePerformance(7, 8) : Promise.resolve([] as PagePerf[]),
    one<{ n: number; last: string | null }>("select count(*)::int n, max(at)::text last from public.audit_log"),
  ])
  // cumulative listings over time
  let run = 0
  const growth = monthly.map((r) => ({ label: r.m, value: (run += r.n) }))
  return {
    props, byType, byArea, growth, enquiries: enq, enquiriesDaily: enqDaily, mail, users: users.n,
    storage: { bytes: Number(storage.bytes), objects: storage.images + storage.variants },
    recentActivity: audit, recentEnquiries: recentEnq, perf, logs: { total: logInfo.n, last: logInfo.last },
  }
}
