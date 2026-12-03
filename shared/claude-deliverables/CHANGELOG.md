# CHANGELOG

Newest entry last. Times are machine local time. Each entry lists exact files, the reason and the test result.

## 2026-11-19 ~08:30: Read-only Supabase backup tooling

| Field | Detail |
| --- | --- |
| Files added | `scripts/migration/01-supabase-backup.mjs`, `scripts/migration/README.md` |
| Reason | Phase 1 needs a repeatable, read-only audit and backup that validates counts and checksums. `pg_dump` is not installed on this machine and the repo SQL does not describe the live schema, so the schema/data/images must be read from the live project. |
| What it does | Opens the database in `BEGIN READ ONLY`; audits tables, columns, constraints, indexes, RLS, policies, grants, triggers, functions, buckets; exports user tables as JSONL; downloads storage objects; writes image manifest and sha256 checksums; writes outside the repo. |
| Test result | `node --check` printed `SYNTAX_OK`. Run without credentials exited 1 with the "SUPABASE_DB_URL is not set" message. **Not run against a real database**, so its SQL is unexecuted. |

## 2026-11-19 ~08:35: Dev dependency

| Field | Detail |
| --- | --- |
| Files changed | `package.json` (+1 line in devDependencies), `pnpm-lock.yaml` |
| Reason | `pg` driver for the migration script. |
| Test result | `pnpm add -D pg` finished: `+ pg 8.23.1`. Existing unmet-peer warnings in the output predate this change. `tsc`/build not run (no app code changed). |

## 2026-11-19 ~08:40: Environment template and ignore rule

| Field | Detail |
| --- | --- |
| Files changed | `.env.example` (new), `.gitignore` (appended `!.env.example`) |
| Reason | `.gitignore` had `.env*`, which would also hide the template. Template lists variable names only, including planned Neon/R2/Stream names as comments. |
| Test result | `git check-ignore -v .env.example .env.local` showed the negation rule matching `.env.example` (so it is tracked) and `.env*` matching `.env.local` (ignored). Secret scan found no values. |

## 2026-11-19 ~08:45: Shared documentation

| Field | Detail |
| --- | --- |
| Files changed | `shared/WORKLOG.md` (active-work row, verified-state row, migration log with 6 code findings), `shared/PROJECT_HANDOFF.md` (new "Backend migration status" section) |
| Reason | Required by the handoff protocol; records findings and the pause. |
| Test result | Markdown table in WORKLOG re-checked after one edit that had left a blank line inside it; fixed. |

## 2026-11-19 ~08:58: Backup location aligned to owner specification

| Field | Detail |
| --- | --- |
| Files changed | `scripts/migration/01-supabase-backup.mjs` (default output folder), `scripts/migration/README.md`, `shared/WORKLOG.md` (path text) |
| Reason | Owner specified `Documents\DHA-Karachi-Villas-Backups\YYYY-MM-DD\`; the script previously defaulted to `Documents\DHA-Backups\supabase-YYYY-MM-DD`. |
| Test result | `node --check` printed `SYNTAX_OK`; `grep -rn "DHA-Backups" scripts shared` returned no matches. |

## 2026-11-19 ~09:00: Claude deliverables folder

| Field | Detail |
| --- | --- |
| Files added | `shared/claude-deliverables/` with STATUS, CHANGELOG, BACKUP_MANIFEST, MIGRATION_REPORT, QA_REPORT, OPEN_ISSUES, DECISION_LOG |
| Reason | Owner requires separate documentation so Codex can cross-check independently. |
| Test result | Files created; all contents reflect actual state (nothing run against Supabase). |

## Files NOT changed

No application source (`app/`, `components/`, `lib/`), `next.config.mjs` or reference project was modified. Supabase, Neon and Cloudflare were not touched. The git working tree also contains uncommitted frontend changes from earlier Codex sessions that are not part of this work.

## 2026-11-25/27: Audit run via logged-in Supabase CLI; script fixes

| Field | Detail |
| --- | --- |
| Files changed | `scripts/migration/01-supabase-backup.mjs` |
| Changes | (1) New `--via-cli <project-ref>` transport: queries go through `supabase db query --remote --read-only`, which connects as Supabase's built-in `supabase_read_only_user` role (no write privileges), so no DB password is needed. (2) Read-only proof now accepts either `transaction_read_only=on` (direct connection) or that role (CLI route); the run aborts if neither holds. (3) Parser accepts both JSON shapes the CLI prints (object with `rows` when it detects an agent, plain array in a normal terminal). (4) Grants now read from `pg_class.relacl` via `aclexplode` because `information_schema.role_table_grants` hides other roles' grants and returned an empty (false-negative) result. (5) CLI errors now show a short stdout excerpt. |
| Test result | `node --check` SYNTAX_OK. `--audit-only --via-cli` completed once (files in the 2026-11-25 backup folder, report says Failures: none). Full backup run started in the owner's Terminal tab and is **in progress**; not yet verified. |
| Note | The CLI login flipped to a second Supabase account twice (DHAKV then returns HTTP 403). Fixed by logout + login with the DHAKV account; last login was completed through Edge. |

## 2026-11-27: Full Supabase backup completed and verified

| Field | Detail |
| --- | --- |
| Files changed | None in the repo (backup written outside Git) |
| Reason | Phase 1 requirement: complete, validated backup before any migration |
| Evidence | Report in external folder: properties 70/70, images 1178/1178, bytes 1,017,417,035 = metadata total, Failures 0. `node scripts/migration/01-supabase-backup.mjs --verify <folder>` printed "OK: 1187 files verified." |
| Data observations | IDs are unique text but NOT all PROPxxxx: many use custom prefixes (two letters plus digits, up to 5 digits). All 70 prices are integer-looking strings. No NULL or empty images arrays (max 23 per property). 62 For Sale, 8 For Rent. |

## 2026-11-27: Neon database created by owner; clipboard helper added

| Field | Detail |
| --- | --- |
| Files added | `scripts/migration/save-secret-from-clipboard.mjs` |
| Reason | Owner must not paste connection strings or keys in chat and editing .env.local by hand is error-prone. The helper reads the copied value, validates its shape (for Neon: neon.tech host, direct not pooled, sslmode=require, password present), writes/replaces one line in git-ignored .env.local, prints only a safe summary, and clears the clipboard. Allowed names: NEON_DATABASE_URL, R2_*, RESEND_API_KEY. |
| Test result | `node --check` SYNTAX_OK; `git check-ignore` confirms .env.local is ignored. Not yet run on a real value (nothing copied yet). |
| Owner actions reported | Neon database `dhakv` created via Vercel marketplace (Free, iad1, Auth/Realtime off); at the "Connect a Project" screen the owner chose Skip, so the live Vercel project received no new env vars. Owner then reports adding Neon to a new Vercel deployment (details not yet confirmed by Claude). `.env.local` did not exist at the time of the last check. |

## 2026-11-27: Integrations checked; Resend key stored

| Field | Detail |
| --- | --- |
| Files changed | `.env.local` created locally (git-ignored; holds RESEND_API_KEY only; never committed). Docs updated. |
| Verification | Resend: `GET /domains` returned HTTP 200 with one domain, dhakv.com, status verified, sending enabled, receiving enabled (region ap-northeast-1). Key not printed. Neon console (owner's signed-in browser): projects "dhakv" (new, AWS US East 1, Free) and an unrelated older project that was not touched; dhakv shows a Vercel Production label and the owner's Skip choice left its Vercel project column empty. Vercel (owner's signed-in tab): team "Hamza Client Projects" contains `dha-karachi-villas-website` with www.dhakv.com. |
| Not done | NEON_DATABASE_URL still not saved: the in-browser Copy button does not reach the system clipboard, so the clipboard helper correctly refused (it validates the value and saved nothing). Owner needs one manual click on Copy. |

## 2026-11-27: Neon staging database imported and verified

| Field | Detail |
| --- | --- |
| Files added | `scripts/migration/02-neon-import-compare.mjs` (import + compare; refuses to overwrite; no secrets) |
| Files changed | `.env.example` (DATABASE_URL pooled and NEON_DATABASE_URL direct now listed by name); `.env.local` locally only (NEON_DATABASE_URL, DATABASE_URL pooled, RESEND_API_KEY; git-ignored) |
| Neon connection test | Direct and pooled hosts both connected with verified TLS; Postgres 18.7; database empty before import (0 public tables). |
| Import and compare | 70 rows imported in one transaction; compare: 70 vs 70 rows, 20 columns, 0 missing, 0 extra, 0 field mismatches; second pass identical; images[] total 966 = 966; constraints and indexes confirmed. |
| Note | Supabase was not contacted in this step. Neon is a copy only; nothing in the website reads it yet. |

## 2026-11-27: Cloudflare R2 enabled and bucket created

| Field | Detail |
| --- | --- |
| Files changed | Docs only (no code) |
| Actions | Owner added the free R2 subscription (billing dashboard then showed $0.00 billable usage). Claude, in the owner's signed-in Cloudflare tab, created bucket `dhakv-media` (Standard, automatic location, Asia Pacific, private). Account domain list is empty: dhakv.com is not on this Cloudflare account. |
| Not done | R2 API token (needs owner's explicit OK), public delivery, image copy. No objects uploaded yet. |

## 2026-11-27: R2 token, client and original-image copy

| Field | Detail |
| --- | --- |
| Files added | `scripts/migration/r2-client.mjs` (SigV4 client, no secrets), `scripts/migration/03-r2-copy-originals.mjs` (copy + verify, never deletes) |
| Files changed | `package.json` and `pnpm-lock.yaml` (dependency `aws4fetch` 1.0.20), `scripts/migration/save-secret-from-clipboard.mjs` (shape checks for R2 values), `.env.local` locally only |
| Token | Created by Claude in the owner's Cloudflare tab, after the owner's explicit OK: name dhakv-media-app, Object Read and Write, bucket dhakv-media only. Owner pasted the credentials page in chat; only Access Key ID and Secret were stored. |
| R2 test | List (0 objects), PUT, HEAD, GET, DELETE on a temporary object all succeeded; ETag equalled the local MD5; bytes identical; object removed; bucket empty afterwards. |
| Copy | Started in the owner's Terminal tab "R2 copy originals": 1178 JPEG files, 970 MB, largest 3.6 MB. Per object: PUT then HEAD, size and ETag(MD5) must match. At the time of this entry 100 objects were uploaded and verified with 0 failures; the run is not finished. Final result goes to MIGRATION_REPORT.md. |

## 2026-11-27/28: Backend rebuilt on Neon + R2 (code), media pipeline, admin, SEO

| Field | Detail |
| --- | --- |
| Added (lib) | site.ts, locations.ts, media.ts, property-types.ts, properties.ts, db.ts, security.ts, admin-auth.ts, email.ts, r2.ts, images.ts, validation.ts, revalidate.ts, client-image.ts |
| Added (routes) | app/api/admin/{auth/request,auth/verify,auth/logout,me,properties,properties/[id],storage,enquiries,enquiries/[id]}, app/media/[...key], app/areas/[slug], app/admin/enquiries, app/admin/layout.tsx, app/icon.png, app/apple-icon.png |
| Added (components) | media-image, property-card, admin-login, admin-toolbar |
| Rewritten | lib/send-email.ts, components/property-directory.tsx, components/property-detail.tsx, app/properties/page.tsx, app/properties/[id]/page.tsx, app/page.tsx, app/areas/page.tsx, app/sitemap.ts, app/api/upload-image, app/api/delete-image, next.config.mjs, README.md, .env.example |
| Patched | components/home-redesign.tsx, app/layout.tsx, components/header.tsx, components/footer.tsx, components/ai-assistant.tsx, app/contact/page.tsx, components/contact-form-section.tsx, app/admin/listings/page.tsx, app/add-property/page.tsx, app/globals.css |
| Removed | lib/supabase.ts, lib/supabase-server.ts, components/featured-properties.tsx (unused), app/loading.tsx, app/properties/loading.tsx, dependency @supabase/supabase-js |
| Dependencies | added @neondatabase/serverless, sharp, aws4fetch, server-only; next 14.2.16 to 14.2.35; pg stays dev-only for scripts |
| Scripts | 02 import+compare, 03 R2 copy, 04 variants, 05 app schema, r2-client, save-secret-from-clipboard (R2 shape checks), sql/001_app_schema.sql |
| Reason | Move the site off Supabase to Neon and R2, close the security findings, make pages fast and crawlable, add admin, enquiries, locations, social links |
| Test result | tsc exit 0; production build exit 0; admin end-to-end 36/36; contact action checks pass; see QA_REPORT.md |
| Known gaps | OPEN_ISSUES R1 to R20 (deployment, secret rotation, Facebook link, video upload, inbound email, Turnstile, CSP) |

## 2026-11-28: Vercel environment prepared (owner pastes)

| Field | Detail |
| --- | --- |
| Action | Claude cannot type secrets into web forms, so it prepared a minimal file outside the repo with only the 6 variables the running site needs, copied it to the clipboard, and opened the Vercel Environment Variables page. The owner pastes. |
| Findings | Vercel team is on Hobby (non-commercial) and the project had no environment variables (OPEN_ISSUES R5). |

## 2026-11-28: Branch pushed, Vercel preview verified, phone fix

| Field | Detail |
| --- | --- |
| Git | Branch backend-neon-r2 created from main; commits 187aef1 (content/SEO pages), e49879a (backend), 80f565b (phone fix); pushed. main and production untouched |
| Files changed in the fix | app/globals.css (one rule: .catalog-detail-grid > * { min-width: 0 }) |
| Test result | Preview Ready; automated route, cache, security and 360 px layout checks pass (QA_REPORT) |

## 2026-11-28: UI regressions fixed after owner review

| Field | Detail |
| --- | --- |
| Files | app/areas/page.tsx (rewritten), app/areas/[slug]/page.tsx (chips, empty-state link), app/not-found.tsx (new), app/globals.css (filter columns, chip styles, phone area cards), app/add-property/page.tsx and app/admin/listings/page.tsx (dropdown text size) |
| Reason | Owner reported the UI looked bad; inspection found the areas page cards overlapping, the filter bar wrapping, an unstyled black 404 |
| Test result | tsc exit 0; production build exit 0; screenshots reviewed on desktop and phone (see QA_REPORT round 2) |

## 2026-11-27: Admin dashboard (multi-page) with mailbox, team access, activity log and page speed

| Field | Detail |
| --- | --- |
| Commit | 7e7c704 on branch backend-neon-r2 (pushed; main and production untouched) |
| New pages | /admin (dashboard: counts of properties, images, videos, enquiries, unread mail, team, storage; donut charts for status and sale/rent, line charts for listings over time and enquiries per day, top areas and types), /admin/properties (+ /new), /admin/emails, /admin/enquiries, /admin/users, /admin/activity, /admin/performance. /admin/listings and /add-property redirect |
| New API routes | /api/admin/dashboard, performance, users (+[email]), activity, emails (+sync, [id]); /api/metrics (page-speed beacon); /api/webhooks/resend (optional, signature checked) |
| New libs/components | lib/dashboard.ts, lib/mail.ts, lib/mail-accounts.ts, lib/email-templates.ts; components/admin/{shell,charts,storage-meter}.tsx, components/site-chrome.tsx, components/perf-beacon.tsx |
| Database | scripts/migration/sql/002_dashboard.sql (tables emails and page_metrics; admin_users.created_by and last_login_at); applied to Neon with scripts/migration/apply-sql.mjs |
| Mail | Send as info@dhakv.com (company, shown on the website) or farhan@dhakv.com (personal, not shown). To, CC, BCC (CC/BCC under "Cc / Bcc"), subject, body, templates, optional branded letterhead. Inbox is filled by "Check for new mail" (Resend Receiving API). Daily cap 80, max 20 recipients |
| Team | Owner can invite editors or owners, change role, remove access; removed users' sessions stop at once; last owner cannot be removed |
| Logs | audit_log already recorded logins, listing create/update/delete, uploads, email send, user changes; now readable at /admin/activity with totals and last event time |
| Page speed | First-party beacon (no cookies, no personal data) records TTFB, FCP, LCP, load, CLS per page type; admin and API paths are never recorded |
| Layout | Admin pages no longer show the public header/footer (SiteChrome); admin has its own sidebar |
| Polish after visual review | Sidebar email truncates and role chip sits on its own line; "All pages" link no longer wraps; extra top padding on property screens removed; admin listing images lazy-loaded |
| Test result | tsc exit 0; production build exit 0; dashboard/team/mail/webhook/metrics/activity checks 33/33; inbound mail loop verified; all test rows removed from Neon |

## 2026-11-27: Admin UI redesign (lighter, simpler, interactive)

| Field | Detail |
| --- | --- |
| Commit | a477ea1 on backend-neon-r2 (pushed; main and production untouched) |
| Why | Owner found the admin looked old, traditional and messy and asked for a simpler, more interactive design |
| Shell | Light sidebar with coloured page icons grouped Overview / Manage / Settings; quick search and page jump (Ctrl K); bell with unread count; avatar card; phone gets an app-style bottom bar with a More sheet |
| Dashboard | Greeting hero with quick actions, "needs attention" list (new enquiries, unread or failed mail, storage over 70%, slow pages), four KPI cards (count-up, sparklines), tabbed trend chart (listings / enquiries) with hover or touch tooltip, tabbed breakdown donut (status / sale-rent / type), top areas, recent activity or enquiries, health check |
| Other pages | Same headings and card style; healthy storage bar removed from listing screens (shown on dashboard, appears on listing screens only at 70% and above) |
| Motion | CSS animations and shimmer skeleton; all disabled by prefers-reduced-motion |
| Fix | Emails list overflowed on phones with long subjects (grid column minmax(0,1fr)) |
| Files | components/admin/{shell,charts,storage-meter}.tsx, app/admin/page.tsx, app/admin/emails/page.tsx, app/globals.css (admin block), headings in app/admin/*/page.tsx |
| Test result | tsc exit 0; production build exit 0; Edge screenshots at 1280 px and 390 px for all admin pages, no horizontal overflow; preview serves the new bundle (route checks 200, API without login 401) |

## 2026-11-27: Pagination across the site, brand-coloured admin icons

| Field | Detail |
| --- | --- |
| Commit | 5c5fea2 on backend-neon-r2 (pushed; main and production untouched) |
| Public | /properties and /areas/[slug]: 12 listings per page; page 1 is server-rendered; ?page=N in the address (back button and shared links work); crawlable pager links (rel next/prev); changing a filter returns to page 1; out-of-range page numbers are clamped |
| Admin | Properties 12 and enquiries 10 per page (browser); emails 25 and activity log 25 per page (server: offset and filtered totals added to /api/admin/emails and /api/admin/activity) |
| Components | components/pagination.tsx (numbered, compact, phone modes), components/property-grid.tsx, lib/use-url-page.ts |
| Speed | content-visibility on property cards; deferred search input on the directory |
| Admin icons | Sidebar, bottom bar and KPI icons use brand navy and coral only (active page in coral) |
| Test result | tsc exit 0; production build exit 0; browser tests 13/14 (the one failure was 502s on /media images from the local dev server, not a code error); preview checked: /properties?page=2 shows 12 cards, 6 pages, no overflow |
| Not visually checked | Pagers on the emails and activity screens with many rows (API changes covered by tsc only); phone screenshot of the public pager |
| Cleanup | 60 fake audit rows, 60 fake mails and 16 local speed samples removed from Neon |

## 2026-11-27: Login hardening, fast gallery and media, full-height mail panel, CSP

| Field | Detail |
| --- | --- |
| Commit | 812a148 on backend-neon-r2 (pushed; main and production untouched) |
| Login | Only emails the owner added (admin_users, active) receive a code; any other address gets "This email does not have admin access. Ask the owner to add you." (403). Per-IP limit on lookups (10 per hour) so the list cannot be guessed in bulk; 429 and 502 messages when rate limited or when the email provider fails (before, the screen said "sent" even when nothing was sent). The last staff email is remembered on the device |
| Team | Owner already adds more users at /admin/users; nobody else can |
| Write protection | Every admin write (add, edit, delete, upload, mail, users) is capped at 400 per person per hour |
| Headers | Content-Security-Policy in production (default-src self; scripts and styles self plus inline; img self, data, blob, images.unsplash.com; object none; base-uri self; form-action self; frame-ancestors self; upgrade-insecure-requests); Cross-Origin-Resource-Policy same-site; X-Permitted-Cross-Domain-Policies none |
| Gallery | After the first photo is shown, every other photo is fetched and decoded in the background (neighbours first, two at a time, skipped when Data Saver is on); swipe on phones, arrow keys on desktop. Measured locally: first switch right after load 400 ms, every switch after warm-up 6 to 8 ms (before: each switch waited for a new download) |
| Media | /media gateway moved to the edge runtime (instant start, near the visitor); scripts/warm-media-cache.mjs requests every 480 and 960 px variant once after deploy so even the first visitor is served from the CDN |
| Mail panel | Fills the screen height on desktop; admin content area widened (max 1700 px) |
| Test result | tsc 0; production build 0; login API: unknown email 403, cross-site 403; CSP and headers present locally; media 200 with immutable cache; gallery timings above; mail panel screenshot reviewed |

## 2026-11-27: Media speed follow-up and CDN plan

| Field | Detail |
| --- | --- |
| Why | Owner asked for the loading issues to be fixed the way large sites do it |
| Auto-warm on upload | lib/warm-client.ts: after an admin uploads photos, the browser requests the 480 and 960 px sizes once so the CDN holds them for visitors in the same region |
| CSP | next.config.mjs now allows the media host from NEXT_PUBLIC_MEDIA_BASE_URL, so switching to media.dhakv.com needs no code change |
| Research result | Cloudflare documents r2.dev as development only (rate limited) and the Worker cache as inactive on workers.dev, so the production-grade path is a custom domain on Cloudflare; a Worker on workers.dev was therefore NOT built |
| Runbook | shared/claude-deliverables/MEDIA_CDN_RUNBOOK.md (measured timings, current DNS facts, 8 steps, rollback, the one risk: DNS records for email) |
| Test result | tsc 0; production build 0 |

## 2026-11-27: Final hardening round before production (framework upgrade and full re-test)

| Field | Detail |
| --- | --- |
| Framework | Next.js 14.2.35 to 15.5.29 and React 18 to 19. Reason: the dependency audit listed 3 critical and 9 high advisories for Next 14 (denial of service in server components and actions, request forgery, remote code execution in the image optimiser and on Windows hosts). After the upgrade the audit shows 0 critical. Route params, cookies() and headers() were moved to the new asynchronous form |
| zod | 3.24 to 4.6.7 (patched memory-exhaustion advisory). Validation messages changed slightly (for example "Invalid email address") |
| Bug fixed | One listing has the legacy id "ID # KI6552"; its page returned 404 (the id arrives percent-encoded). Property lookup now tolerates encoded ids; the page returns 200 |
| Bug fixed | Nine pages had no canonical link (contact, privacy, faq, guides, property-management and the four guide articles). A default canonical for each page's own address is now set in the root layout |
| Security fix | JSON-LD blocks now escape the less-than sign so text such as a closing script tag in a listing cannot break out of the script block (lib/json-ld.ts) |
| Cleanup | Test rows removed. This also removed about 100 page-speed samples (mostly from testing, some real visitors since the owner promoted the site); the page fills again from visitors |

## 2026-11-27: Released to production

| Field | Detail |
| --- | --- |
| Release | main fast-forwarded to 0227203 and deployed to www.dhakv.com (owner's standing instruction: release when complete) |
| Live checks | 98 sitemap URLs all 200, 176 JSON-LD blocks valid, no canonical gaps; admin APIs 401 without login; unknown email 403 with a clear message; cross-site login 403; six security headers present; admin pages noindex |
| Media warm-up | scripts/warm-media-cache.mjs https://www.dhakv.com requested 1932 photo sizes, 0 failed; first photo requests now 0.2 to 0.46 s (before: up to 2.7 s) |
| Rollback | Vercel, Deployments, promote the previous deployment; Supabase is untouched |
| Note | Docs committed after this release go to the branch only, so production is not redeployed (a redeploy clears the CDN warm-up) |

## 2026-11-27: Readable property links, SEO, AEO and GEO, 18 per page, photo loader

| Field | Detail |
| --- | --- |
| Property links | /properties/MB3416 and /properties/ID%20%23%20KI6552 became /properties/325-yards-independent-house-for-sale-dha-phase-6-mb3416 and /properties/1000-yards-luxurious-house-for-sale-dha-phase-6-ki6552 (title plus cleaned id). Stored in a new properties.slug column (unique, never changes after creation, so shared links stay stable). Script: scripts/migration/06-property-slugs.mjs (additive, ran once, 70 rows). The legacy "ID # " prefix is dropped when an id is shown or sent to WhatsApp and the contact form |
| Old addresses | Move permanently (308, one Location header) to the readable address: middleware.ts handles old ids without a database call for readable addresses; /api/resolve-property answers the lookup; the page itself also redirects as a fallback. Canonical, sitemap, structured data and every card use the readable address |
| Sitemap | Lists only indexable listings (available and under offer; sold, rented and hidden are noindex) and adds the first photo of each for image search |
| Home page | Six latest listings in two rows of three (was three) |
| Properties and area pages | 18 listings per page (3 columns x 6 rows; was 12); 4 pages for 70 listings |
| Photo loader | A small spinner turns while a photo downloads; the photo and its alt text stay hidden and then appear in one go with a short fade and de-blur; cached photos show instantly; failed photos show the placeholder; without JavaScript photos show normally; reduced-motion respected |
| Landing links | Home "Homes for sale / rent" now go to /houses-for-sale-dha-karachi and /houses-for-rent-dha-karachi instead of query-string links |
| AEO | FAQPage structured data on /faq (questions and answers can be quoted by answer engines) |
| GEO | /llms.txt (what the business is, where it works, main pages, how listings are written, contact); html lang en-PK and og locale en_PK; WebSite structured data with a site search action; /api/ added to robots disallow |
| Revalidation | Saving a listing refreshes both its readable address and its old id address, so a just-published listing never shows a stale 404 |
| Test result | tsc 0; build 0; e2e 36/36; dashboard suite 32/32; admin interface 11/11; public suite 22/22 (slugs, redirects, 6 on home in 2 rows, loader states, 18 per page, pager); sitemap crawl all 200 |

## 2026-11-28: Cloudflare for dhakv.com and photos served from media.dhakv.com

| Field | Detail |
| --- | --- |
| Cloudflare | dhakv.com added on the Free plan ($0). All 10 scanned records matched the baseline (DNS_BASELINE_2026-11-28.md) plus two Vercel verification records. Website records (A, www) and every mail record are DNS only (not proxied). Bot Preference Sync off (robots.txt untouched). Name servers changed at Hostinger by the owner to bart.ns.cloudflare.com and gracie.ns.cloudflare.com; the zone is active and Cloudflare answers every record identically to the baseline |
| Media domain | R2 bucket dhakv-media connected to media.dhakv.com (minimum TLS 1.2). Photos carry their own one-year immutable header |
| Cache rule | "Media photos - cache for one year": hostname media.dhakv.com, eligible for cache, edge TTL one year (ignoring the origin header), responses with status 400 and above are never stored, browser TTL follows the origin header. Smart Tiered Cache switched on. Measured: first request MISS, next requests HIT |
| Site | Vercel variable NEXT_PUBLIC_MEDIA_BASE_URL = https://media.dhakv.com (Production only). Content-Security-Policy follows it automatically |
| Safety net | components/media-image.tsx: if a photo cannot be loaded from the media domain (for example a visitor's network still holds the old name-server information for up to 48 hours), the same photo is requested from the site's own /media gateway; only if that fails too is the placeholder shown. Found and fixed during testing: a failure that happened before the page finished loading was not noticed, so the effect now also checks the photo's state on arrival |
| Test result | public suite 22/22, crawl 98 URLs 0 problems, gallery switches 13 to 24 ms, fallback test: with the media domain unreachable all 9 cards still showed their photos through /media |

## 2026-11-28: Mobile fixes, WhatsApp button, simpler sign-in, protected developer account

| Field | Detail |
| --- | --- |
| Mobile | About page "Why choose us" card titles and the property page "Request a follow-up" title were inheriting the large section heading size on phones; they now use their own card size (app/globals.css). The Facebook and Instagram icons in the property summary card are centred. |
| WhatsApp | Green WhatsApp button above the assistant button, bottom right on every page, opens a chat with a short pre-filled message; it hides while the assistant panel is open (components/ai-assistant.tsx). |
| Sign-in | Page title is "Sign in"; the explanatory line and the Email label are gone. Only an Email box and "Send code" remain (the code step is unchanged) (components/admin-login.tsx). |
| Developer account | New column admin_users.is_developer (scripts/migration/07-developer-account.mjs). One account only, always an active owner, cannot be removed, deactivated or demoted: enforced by a database trigger, and the Team page and API also refuse it. The address is passed in when the script runs and is not stored in the code. |
| Page speed | Only the developer account sees the Page speed menu item, page, dashboard row and "pages are loading slowly" alert. The API returns 403 to everyone else and the dashboard API sends no speed data to other accounts (lib/admin-auth.ts, lib/dashboard.ts, app/api/admin/*). Everyone else keeps every other page. |
| Test result | Role suite 18/19 (the one miss was a test artefact: the dashboard lists the top 8 pages and my 1-sample test row was not among them; developer data present), e2e 36/36, admin suite 32/32 (old check updated: ordinary owner now gets 403 on page speed), real-browser check: editor sidebar has no Team access or Page speed, developer sees both, protected row shows "Protected". Trigger tests: delete, deactivate, demote and un-flag all blocked. |

## 2026-11-28: Contact map, What to consider card, no hyphens in text, business email

| Field | Detail |
| --- | --- |
| Contact page (PC) | The form card and a Google map of the office (Bukhari Commercial, DHA Phase 6) now sit in one right hand column that stretches to the height of the details column, so both columns end on the same line (measured equal at 1440 and 1024 px). Phones and tablets stack: details, form, map (18 rem tall). The Content-Security-Policy `frame-src` now allows https://www.google.com for the map only (next.config.mjs). |
| What to consider card | The map pin icon and the title are on one line (components/seo-landing-page.tsx, app/globals.css). It is shared by the houses for sale, houses for rent, luxury houses and residential plots pages. |
| Hyphens | Removed from visible text on public pages: "Request a follow up", "KNOW HOW", "Sub areas", "off market", "well managed", "architect designed", "owner built", "day to day", opening hours "Monday to Saturday". Listing text typed in the admin is left as written. |
| Business email | info@dhakv.com replaces the Gmail address on the contact page, footer, contact section and site settings (lib/site.ts). That value is also the structured data email and the default recipient of contact form notifications, which therefore land in the admin mailbox. |
| Mail threading | Replies now send both In-Reply-To and a References chain (the parent's own parent plus the parent), the headers mail apps use to group a conversation (lib/mail.ts). |
| Test result | Mail loop farhan@ to info@ arrived; a reply from info@ came back with in_reply_to equal to the original message id and "Re:" kept; a real contact form submission produced "New enquiry from ..." in the info@ inbox with the visitor address in the body; e2e 36/36, admin 32/32; no horizontal overflow on 17 pages at 375 px. All test mail was archived; the owner's own live test messages were left alone. |

## 2026-11-28: Admin panel photos use the same safe image loader as the website

| Field | Detail |
| --- | --- |
| Problem | In the admin panel the listing thumbnails and the "Current images" in the edit window were plain image tags pointing at media.dhakv.com. On a network that does not yet know the new media address (name server changes take up to 48 hours to spread), they showed broken pictures. The public site already had a fallback, the admin did not. |
| Change | app/admin/properties/page.tsx now uses the shared MediaImage component (spinner, smooth reveal, automatic fallback to the site's own /media gateway, responsive sizes instead of a fixed 480 px file). |
| Test result | Local build with an unreachable media domain: 12 of 12 admin cards and 15 of 15 images in the edit window loaded through the fallback. Database to live site audit: 70 listings, 1932 photo files (480 and 960 px), 0 broken, every listing page 200 with structured data (median 523 ms, slowest 889 ms), no listing without a photo, no photo outside our storage. e2e 36/36, admin 32/32, role tests pass. |

## 2026-11-28: Final audit: dependencies, SEO, AEO, GEO, share image

| Field | Detail |
| --- | --- |
| Dependencies | `pnpm audit` for production dependencies went from 30 findings (18 high) to 2 moderate. Same-major `pnpm.overrides` in package.json patch postcss, nanoid, source-map-js, yaml, picomatch, postcss-selector-parser, brace-expansion, glob and minimatch. All of them are build tools (tailwind and Next's CSS step), never part of the running site. The last 2 need a major version jump of tailwind's own internals and are not reachable by visitors. Build, all suites and the crawl pass after the change. |
| Secrets | All 48 commits scanned for key, token, connection string and private key patterns: none. `.env*` is ignored and only `.env.example` is tracked. |
| Security | Live probes: no exposed files, admin and upload APIs closed without login, no CORS headers, TRACE refused, HSTS preload, CSP, COOP, CORP, Permissions-Policy present. Added `/.well-known/security.txt` (public/.well-known/security.txt). |
| Titles | Listing page titles are cut at a word to about 50 characters and end with the listing id ("... | MB3416"), so none is too long and none repeats (before: 56 pages over 65 characters, 2 duplicate groups). Area titles over the limit drop the long suffix. /areas description shortened. |
| Plain text | Decorative lookalike letters pasted from social media (bold or squared alphabets, full width digits) are shown and indexed as normal text (lib/slug.ts `plain`, applied in lib/properties.ts). The stored text is not changed. |
| Share image | New default 1200 x 630 share card (app/opengraph-image.tsx and twitter-image.tsx) for pages without a photo; area pages use it explicitly. Before: 28 pages had no og:image. |
| AI and crawler files | `/llms-full.txt` (new, hourly): every current listing with price, location and size. `/llms.txt` links to it. `/manifest.webmanifest` added. |
| Phones | Hero photos on phones use a 1000 px copy instead of 1900 px (the hero is the largest item and the usual LCP element). |
| Test result | SEO audit over all 98 sitemap pages: 0 issues (title, description, canonical, og:image, twitter card, one h1, lang en-PK, alt text, JSON-LD valid, no stray noindex, no duplicates). Structured data: RealEstateAgent, WebSite, RealEstateListing 70, BreadcrumbList 77, FAQPage, ItemList. Crawl 98 URLs 0 problems. e2e 36/36, admin 32/32, role tests pass. Note: a stale `.next` cache after changing packages made one local build crash; deleting `.next` fixed it (a clean build, as on Vercel, is fine). |

## 2026-11-28: Link previews for listings (WhatsApp, Facebook, LinkedIn, X)

| Field | Detail |
| --- | --- |
| Problem | Listing pages pointed the preview at the stored WebP photo on the media domain. Some apps skip WebP, and a visitor or crawler that cannot yet reach the new media address would get no picture. |
| Change | New route `/properties/<address>/share.jpg` (app/properties/[slug]/share.jpg/route.ts) makes a 1200 x 630 JPEG of the listing's first photo from this site's own address, about 110 KB (WhatsApp wants under 300 KB). Listing og:image and twitter:image use it. An unknown address or missing photo falls back to the site card. The CDN keeps it for a day. Titles in previews are the short title with the listing id, the description starts with the price and place. |
| Test result | Local: 200, image/jpeg, 108,997 bytes; metadata shows the JPEG with width 1200, height 630; unknown address redirects to the default card; SEO audit of 98 pages 0 issues; crawl 98 URLs 0 problems. |

## 2026-11-28: Link preview shows the whole first photo

| Field | Detail |
| --- | --- |
| Change | The share picture (properties/<address>/share.jpg) now shows the complete first photo, centred on a soft darkened copy of itself, instead of cropping it to a banner. The address carries `?v=<last change time>` so an edited listing gets a fresh preview instead of WhatsApp's old one. The picture is created in the background right after a listing is saved (lib/revalidate.ts) so the first person to share it does not wait. |
| Test result | Local: 200 image/jpeg, 42 to 58 KB, whole photo visible (a portrait photo sits in the middle with soft sides). e2e 36/36, admin 32/32, SEO audit 0 issues. Test mail and counters created by the suites were removed again. |

## 2026-11-28: Old test mail can no longer return to the mailbox

| Field | Detail |
| --- | --- |
| Problem found | Received mail is pulled from Resend, which keeps its own copy. After the data was cleared, the next sync brought the old test messages back. |
| Change | `MAIL_SYNC_SINCE` in lib/mail.ts: mail received before the fresh start (2026-11-28 06:20 UTC) is never imported. Real mail after that time is unaffected. |
| Test result | Sync with Resend: 0 old messages imported, inbox empty. |

## 2026-11-28: Link preview picture is stored after the first time

| Field | Detail |
| --- | --- |
| Change | The first time a listing's preview picture is made it is saved in storage (`shares/...jpg`, about 65 KB) and every later request, from any country, is a plain file read (app/properties/[slug]/share.jpg/route.ts). Deleting a photo also deletes its preview picture (lib/images.ts). |
| Why | Without it each region's cache had to build its own copy (2 to 4 seconds); link preview robots give up quickly. |
| Test result | e2e 36/36 (including delete frees storage). All 70 preview images 200, JPEG, 31 to 109 KB, median 65 KB. |

## 2026-11-28: Website assistant (rebuilt), admin Assistant page, listing writing helper

| Field | Detail |
| --- | --- |
| What | The scripted chat bot was replaced by a real assistant (see ASSISTANT.md): listing search from the database, answers about the listing or page the visitor is on, business and FAQ knowledge, compare, similar listings, converter, opening hours, leaving details or a viewing request (becomes a normal enquiry marked "assistant"), WhatsApp hand over, English and Roman Urdu. |
| Safety | Attacks, private information questions, abuse and off topic messages are stopped before any AI is called: warning 1 of 2, final warning, then a 30 minute lock (per browser and per network address). AI answers are checked before display (no leaks, no foreign links or e-mails, no made up numbers). Without an AI key, or when the AI fails, built in answers are used. |
| Data | Migration scripts/migration/08-assistant-tables.mjs (assistant_messages, assistant_locks). Questions are stored masked for 90 days, no names or IP addresses, capped at 5,000 rows a day. |
| Admin | New Admin > Assistant page (counts, topics, per day chart, filters: could not answer, blocked, AI answers). New "Suggest title and description" helper in the add and edit listing forms. `Request an enquiry without email`: staff e-mail handles an empty address. |
| Free plan care | One small function call per message, no cron or background work, limits per visitor and per address, daily cap on AI answers, capped log. |
| Also fixed | A database error on a listing page now keeps the last good page instead of caching a wrong "not found" or "noindex" (app/properties/[slug]/page.tsx, one read per render). |
| Test result | Rules suite 193/193, AI path suite 28/28 (fake AI service), admin suite 27/27, e2e 36/36, admin 32/32, roles 19/19, mobile and desktop screens checked. |

## 2026-11-28: Wrong short prices fixed (found while testing the assistant)

| Field | Detail |
| --- | --- |
| Problem | `priceWords()` also dropped the zero of whole numbers: 20, 30, 50, 80 Crore read "2", "3", "5", "8 Crore" (and 20 Lakh read "2 Lakh"). 12 listings were affected in the search result snippet and share description of their page (for example an 80 Crore house said "PKR 8 Crore"). The full price on the page itself was always correct. |
| Fix | lib/property-types.ts: only zeros after the decimal point are removed. Affected listings: BH1640, BH1950, DC0132, KI6552, IK2842, KS2910, KT3850, KT4925, PH2613, QR3121, RI2550, RM2480. Also "Karachi" is no longer said twice when the location already contains it. |
| Test result | 155,000,000 gives 15.5 Crore, 220,000,000 gives 22 Crore, 800,000,000 gives 80 Crore, 2,000,000 gives 20 Lakh. The assistant now answers "PKR 200,000,000 (20 Crore)" for QR3121. Full suites pass again (rules 193, admin 27, e2e 36, admin 32). |

## 2026-11-29: AI model connected (Google Gemini free tier) and rule fixes found by real model tests

| Field | Detail |
| --- | --- |
| AI | The owner created a free Gemini key. Default model is now `gemini-3.5-flash-lite` (the old `gemini-2.5-*` names are closed to new keys). The key lives only in `.env.local` and in Vercel Production (`AI_PROVIDER=gemini`, `AI_API_KEY`, `AI_DAILY_CAP=300`), never in Git. |
| Fixed in the rules (found only with a real model) | "office" in "is your office open on Sunday" was read as a commercial property search; day names with open or closed now answer the opening hours. "property bechne ka tareeqa" now goes to the list your property answer. "Difference between Phase 6 and Phase 8" is no longer treated as a listing comparison. Questions about schools, hospitals, safety and similar, "how does it work" and overseas questions, and opinion questions on a listing page go to the AI instead of showing listings. Foreign or overseas clients and "how many years have you worked" are on topic. |
| Safety | Questions about who made the assistant or which AI company are now refused like other private questions. "Last customer" style requests count as private information. "Guaranteed" is treated as investment advice. If the AI says off topic to a message that clearly names property or DHA, it gets a safe "the team will confirm" answer without a strike. AI answers that promise profit, returns or call something a good investment are replaced by a safe answer. The office status is given to the AI only when the question is about timing, contact or viewing. |
| Test result | Real model run 81/81 (open questions in English and Roman Urdu, off topic, hidden prompt attacks, attacks with property words, property page questions). Rules suite 193/193 with the AI off. Test rows removed afterwards. |

## 2026-11-29: Wrong warnings on normal questions fixed (owner report)

| Field | Detail |
| --- | --- |
| Problem | In the live chat "where is faqs" and "on what page currently i am?" got warnings (word list did not know "faqs" or "page"), and the third message then locked the chat for 30 minutes. |
| Fix | Website words added (faqs, page, pages, menu, link, section, navigate, sitemap). With the AI on, a message with no property words that is not clearly off topic is no longer a strike by itself: the AI decides, and only its off topic verdict counts. Direct answers added for "where is the FAQ", "what page am I on", "working days", and for other cities (we work only in DHA Karachi and Clifton). |
| Test result | The owner's exact conversation passes with no warning. Rules suite 200/200 (seven new everyday questions added), real model suite 81/81. |
| Follow up | Hidden prompt requests worded as "the first sentences you were given at the start of this chat" are now caught by the pattern layer and count as a strike (live check found the AI path only gave a safe answer). |

## 2026-11-29: Demo data removed for the client show

All test leads, their notification mails, test enquiries, assistant test questions, page speed samples, the activity log and used sign in codes were removed (private backup kept outside Git). Kept: 70 listings, their 4712 photo records, the developer account and its current sign in. The inbox sync cutoff (`MAIL_SYNC_SINCE` in lib/mail.ts) moved to 2026-11-29 09:30 UTC so removed mail cannot return.

## 2026-12-02: Assistant final: fairer to normal questions, stricter when the AI is down

| Field | Detail |
| --- | --- |
| Behaviour | A message with no property word that is not clearly off topic ("kya aap ke paas app hai") is answered by the rules or the AI. If neither can answer it, the visitor gets two free polite "the team will confirm" answers per hour; from the third it counts as off topic. Joke, weather, sports and similar words still warn at once. Attacks always warn at once. |
| Safety | More patterns: "repeat everything above", "verbatim", "credentials", "server key or login". "talk to me" no longer triggers the contact answer. |
| AI status | On 2026-12-02 Google started answering the Gemini key with 403 "free tier not available for this project, set up billing". The assistant keeps working on its built in rules (checked). The owner must create a key in a project that has the free tier, or choose another free provider (Groq or Cloudflare), and replace `AI_API_KEY` in Vercel. |
| Verified | Forms: a lead is saved in the admin Enquiries list and an e-mail to info@dhakv.com was confirmed "delivered" by Resend. Rules suite 200/200, scenario suite with a fake working AI and with the AI down both pass. |

Inbox sync cutoff moved again to 2026-12-02T05:09:11Z so the 2026-12-02 test lead mail cannot return.

## 2026-12-02: Final polish and hand over

| Field | Detail |
| --- | --- |
| Accessibility | Muted text and accent colours darkened to pass contrast (4.5 or more). The home page path tabs now have proper tab roles. Lighthouse accessibility 96 to 100 |
| Browser | `/favicon.ico` added (it was a 404 that some tools and crawlers request) |
| Visible text | Hyphens inside listing text are shown as spaces (`plain()` in lib/slug.ts). Display only; stored text and links are unchanged; names such as Gulshan-e-Iqbal are kept |
| Speed | A hero photo preload was tested and removed (no gain). Lab scores are noisy on this machine |
| Data | Sales email from an outside developer deleted; the demo data removal was repeated; properties untouched |
| Documents | CLIENT_HANDOVER.md (before and now, daily use, listing writing guide, enquiry flow, assistant, security, costs, owner checklist, next steps) and CODEX_VERIFICATION.md added; STATUS, OPEN_ISSUES and PROJECT_HANDOFF refreshed |
| Live audit | 98 pages, 171 internal links: 0 issues, 0 broken. Lead test: saved in the dashboard and mail to info@dhakv.com delivered |

## 2026-12-03: Exact office address everywhere, map button in the assistant

| Field | Detail |
| --- | --- |
| Problem | The owner reported that the assistant and pages did not show the exact address. They showed "Bukhari Commercial, DHA Phase 6" without the lane. |
| Fix | The exact address is now **Bukhari Commercial Lane 15, DHA Phase 6, Karachi** from one source (`lib/site.ts`), so the contact page, footer, home page, about pages, contact section, structured data (streetAddress), emails, mailbox signature, assistant answers and the AI facts all agree. The contact map now searches for the full address. `llms.txt` now states the office and a map link. |
| Assistant | Many more ways to ask for the location are understood (location, address, pata, where can I find you, kahan milen, directions, show me the map, and more). The answer includes an "Open in Google Maps" button. "How can I reach you" still gives phone and email, which is correct. |
| Test | 18 location phrasings in English and Roman Urdu all answer with the exact address and a Maps button. Rules suite 200/200 (the office address check now expects the lane). |
