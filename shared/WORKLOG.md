# Shared Work Log

Use this document before and after every task. Keep entries factual, short and dated. Never put keys, passwords, full database exports or personal client data here.

## Active work

| Owner | Task | Files reserved | Started | Status |
| --- | --- | --- | --- | --- |
| Claude | Backend rebuilt on Neon + R2; admin, enquiries, SEO, locations, social links implemented and tested locally. Waiting for Vercel env vars / preview | `lib/*`, `app/api/*`, `app/admin/*`, `app/add-property/*`, `app/areas/*`, `app/media/*`, `components/{property-*,media-image,admin-*}`, `scripts/migration/*` | 2026-11-19 | Local work complete; deployment pending (see claude-deliverables/STATUS.md) |

## Latest verified state

| Date | Owner | Completed / verified | Result |
| --- | --- | --- | --- |
| 2026-11-08 | Codex | Header title removed and header logo replaced with refined current-identity asset | `pnpm exec tsc --noEmit` passed; `http://127.0.0.1:3002/` returned HTTP 200 |
| 2026-11-08 | Codex | Current website against real-estate and DHA guidance audited | Core journey is present; dedicated valuation page, phase pages, real reviews, FAQ, map and privacy policy remain backlog |
| 2026-11-08 | Codex | Local missing-Supabase crash addressed for preview | Safe fallback prevents crash; it does not restore live property data |
| 2026-11-08 | Codex | Full Claude platform upgrade research copied into shared workspace | Read `CLAUDE_PLATFORM_RESEARCH_REPORT_2026-11-08.md` alongside `PROJECT_HANDOFF.md`; current scope/pricing still needs staging validation |
| 2026-11-09 | Codex | Client property-video requirement added to shared scope | Optional video per property detail page; adaptive/lazy playback and admin media controls required before launch |
| 2026-11-09 | Codex | Public business-journey research and implementation pass | Added Services, Sell/List, DHA Areas, FAQ and Privacy pages; fixed existing buy/rent/area and sell-purpose route handling; `pnpm exec tsc --noEmit` and `pnpm build` passed; all primary routes returned HTTP 200 locally |
| 2026-11-09 | Shared workspace | Guides & Market Notes content hub added and verified | Home preview, footer link, `/guides` hub and four statically generated guide pages are present; `pnpm exec tsc --noEmit` and `pnpm build` passed |
| 2026-11-09 | Codex | Interactive chatbot interface added and browser-tested | Floating DHA Assistant supports quick property/listing/viewing/management routes and safe free-text guidance; it is frontend-only until the AI backend phase |
| 2026-11-16 | Codex | Owner content and SEO foundation implemented | Added six original SEO landing pages, updated owner-facing copy and WhatsApp contact, added canonical host, sitemap, robots and `RealEstateAgent` schema; unsupported claims were removed. `pnpm exec tsc --noEmit` passed and key local routes returned HTTP 200. |
| 2026-11-19 | Claude | Migration Phase 1 prepared: code audit of Supabase usage, read-only backup/audit script, `.env.example`, runbook | Script syntax-checked and confirmed to exit cleanly when credentials are absent. **Not yet run against Supabase** (needs owner's local `SUPABASE_DB_URL`); no Supabase data touched, no backup exists yet, no Neon/R2 resources created |
| 2026-11-27 | Claude | Supabase Phase 1 backup completed and verified | 70 properties exported 70/70; 1178 images, 1,017,417,035 bytes, 0 failures; 1187 files re-hashed OK. Stored outside Git (path in `claude-deliverables/BACKUP_MANIFEST.md`). Supabase untouched. Next: Neon staging (owner sign-in) |
| 2026-11-27 | Claude | Neon database created by owner (Free, iad1); clipboard helper added | Neon not connected to the live Vercel project; connection string not yet saved locally, so Neon is unverified. Details in `claude-deliverables/STATUS.md` |
| 2026-11-27 | Claude | Resend verified (key works, dhakv.com verified, send+receive enabled); media decisions D-18 to D-22 recorded (R2 for images, R2 MP4 for video in release one, Stream later) | Neon string still unsaved (one manual Copy click needed). See `claude-deliverables/DECISION_LOG.md` |
| 2026-11-27 | Claude | Neon staging import verified | 70/70 rows, 20 columns, 0 mismatches (two passes), images[] 966 = 966. Neon is a copy only; site still reads Supabase. Details in `claude-deliverables/MIGRATION_REPORT.md` |
| 2026-11-27 | Claude | R2 enabled by owner; bucket dhakv-media created; storage-meter requirement and DNS question recorded | dhakv.com not on Cloudflare (O-26). See `claude-deliverables/DECISION_LOG.md` D-25 to D-27 |
| 2026-11-27 | Claude | R2 API token created (bucket-scoped), client tested, 1178-image copy started | Verified so far: write/read/delete test passed; copy at 100/1178 with 0 failures when logged. Final result pending. See `claude-deliverables/CHANGELOG.md` |
| 2026-11-28 | Claude | Backend complete locally: R2 originals 1178/1178 + 3534 variants verified; website reads Neon and R2 only; admin end-to-end 36/36; production build passes with type checks on | NOT deployed yet. Codex: please review `claude-deliverables/` (STATUS, QA_REPORT, OPEN_ISSUES R1 to R20, DECISION_LOG D-28 to D-40) and the code diff. Note D-31 removed `app/loading.tsx` and `app/properties/loading.tsx` (soft-404 fix) |
| 2026-11-28 | Claude | Branch `backend-neon-r2` pushed (3 commits); Vercel preview verified (routes, cache, security, 360 px layout; fixed a real phone overflow on property pages) | Production untouched. Codex: review branch `backend-neon-r2` vs main. Details in `claude-deliverables/QA_REPORT.md` |

## Migration log (Claude, 2026-11-19)

**Codex: please answer `claude-deliverables/QUESTIONS_FOR_CODEX.md` (22 questions). It also records the owner scope stated on 2026-11-27 (backend first, admin dashboard incl. videos, email send/receive, social links, top performance).**

Independent cross-check documents for Codex live in `shared/claude-deliverables/` (STATUS, CHANGELOG, BACKUP_MANIFEST, MIGRATION_REPORT, QA_REPORT, OPEN_ISSUES, DECISION_LOG). They are the proof of work; this log only summarises.

Backup location: not created yet (default `Documents\DHA-Karachi-Villas-Backups\2026-11-19`, outside Git). Row/image counts: pending the audit run. Rollback method: Supabase stays untouched and read-only-in-practice (script is `BEGIN READ ONLY`); the website still points at Supabase until a staging-verified cutover.

Findings from reading the code (evidence: file:line):

1. `app/admin/listings/page.tsx:138` compares a hardcoded admin password in client-side code, so it ships to every visitor's browser. Treat it as exposed; do not reuse it. Needs real server-side auth (Phase 4).
2. `app/api/upload-image/route.ts` and `app/api/delete-image/route.ts` have no authentication: anyone who can reach the site can upload files to, or delete files from, the bucket using the service-role client once keys are configured.
3. `app/add-property/page.tsx:299`, `app/admin/listings/page.tsx:422,472` insert/update/delete `properties` straight from the browser with the anon key. That only works if Supabase policies allow anonymous writes (`scripts/20250715-allow-anon-upload-property-images.sql` also grants anon uploads). The audit will confirm. Neon cannot be called from the browser, so these three writers must become authenticated server routes.
4. `scripts/*.sql` do NOT describe the live schema (price is `VARCHAR`, id was `SERIAL`, sample data is Lahore; the app writes numeric price, text ids, `images` array). Do not build the Neon schema from them; build it from the audit output.
5. The linked Supabase project belongs to a `vercel_...` integration org (`supabase/.temp/linked-project.json`), so the site is probably on Vercel. If that is Hobby, its terms are non-commercial (see research report). Confirm the plan.
6. `next.config.mjs` has `typescript.ignoreBuildErrors: true` and an image domain that differs from the project host used in `app/layout.tsx` (images are `unoptimized`, so harmless today). `package.json` pins many deps to `latest`.

Decisions needing the owner:
- Provide `SUPABASE_DB_URL` locally (see `scripts/migration/README.md`), then run the audit.
- Later, at the exact step: sign in to Neon and Cloudflare yourself and approve any billing-relevant resource.

## Decisions log

| Date | Decision | Reason / evidence | Status |
| --- | --- | --- | --- |
| 2026-11-08 | Migrate backend/storage rather than merely buy a Supabase plan | Lower lock-in risk and supports current growth plan | Pending execution |
| 2026-11-08 | Preserve property IDs as strings and protect original data shape | Existing listings and routes use string IDs | Required |
| 2026-11-08 | Header uses `dha-current-identity-refined.png` without text title | Latest visual direction requested by client team | Implemented |
| 2026-11-08 | AI assistant and AI calling remain phased after stable backend | AI should solve real lead/follow-up problems, not add cost before foundation is reliable | Approved plan |
| 2026-11-16 | Use `https://www.dhakv.com` as the canonical host in website metadata | The owner-provided content specifies this address; production DNS/non-www redirect still needs external verification | Implemented pending DNS check |
| 2026-11-16 | Do not index Admin or Add Property routes | These are operational interfaces, not public search destinations | Implemented in `app/robots.ts` |

## Open questions for client / owner

1. Which target backend and storage provider is approved?
2. Is there a current, complete export/backup of properties and images?
3. What exact lead destination is required: email, WhatsApp, CRM, dashboard or all?
4. Which real client reviews, team details and office Maps pin are approved for public use?
5. Which DHA phases and property categories are core business priorities?
6. Confirm `www.dhakv.com` is the production canonical domain and provide GA4/Search Console access when launch work begins.

## Handoff template

Copy this for every task:

```text
Date:
Owner:
Task:
Files touched:
What changed:
Verification:
Challenge / concern:
Next person should:
```

## 2026-11-27 Claude: admin dashboard phase

Date: 2026-11-27
Owner: Claude
Task: Replace the single admin listing screen with a real multi-page dashboard (properties, mailbox, team, activity, page speed).
Files touched: app/admin/**, app/api/admin/**, app/api/metrics, app/api/webhooks/resend, components/admin/**, components/site-chrome.tsx, components/perf-beacon.tsx, lib/{dashboard,mail,mail-accounts,email-templates,admin-auth}.ts, scripts/migration/{apply-sql.mjs,sql/002_dashboard.sql}, app/globals.css, app/layout.tsx. Commit 7e7c704 on backend-neon-r2.
What changed: see claude-deliverables/CHANGELOG.md (dashboard entry).
Verification: tsc 0, build 0, 33/33 API checks, inbound mail loop, screenshots on desktop and phone, preview route checks. QA_REPORT.md.
Challenge / concern: sender domain assumed dhakv.com (D-43); webhook not configured yet (R8); real owner sign-in on preview not yet done (R23).
Next person should: review the branch diff; run the owner test list in STATUS.md; do not merge to main without the owner's go-ahead.

## 2026-11-27 Claude: admin UI redesign

Task: Make the admin simpler, lighter and more interactive (owner request). Files: components/admin/*, app/admin/page.tsx, app/globals.css. Commit a477ea1. Verification: screenshots on desktop and phone, tsc, build, preview bundle check. Next person should: review the branch diff and try Ctrl K, the tabs on the dashboard charts and the phone bottom bar. Concern: tables on Team access and Activity log still scroll sideways on phones.

## 2026-11-27 Claude: pagination

Task: proper pagination everywhere (owner request). Files: components/pagination.tsx, components/property-grid.tsx, lib/use-url-page.ts, property-directory, areas/[slug], admin pages (properties, enquiries, emails, activity), two admin APIs. Commit 5c5fea2. Verification in CHANGELOG. Next person should: open the emails and activity screens with more than 25 rows and confirm the pager and the Previous/Next buttons; note /areas/dha-phase-6 and /areas/dha-phase-8 are served by dedicated pages (404 under /areas by design).

## 2026-11-27 Claude: login hardening, gallery speed, CSP

Task: owner asked for allow-list-only login with a clear message, instant gallery switching, faster images, security pass and a full-height mail panel. Commit 812a148. Verification in QA_REPORT. Next person should: read D-47 to D-50 (they record the deliberate trade-offs), run scripts/warm-media-cache.mjs after go-live, and test one real sign-in from the preview.

## 2026-11-27 Claude: media CDN follow-up

Task: owner asked to implement the best large-scale approach for image speed. Done: auto-warm after upload, CSP follows the media host, runbook. Not done: the Cloudflare custom domain (needs the owner to move DNS; see MEDIA_CDN_RUNBOOK.md). Next person should: check that the runbook step 2 (DNS record comparison) is followed before anyone changes name servers.

## 2026-11-27 Claude: final hardening and release

Task: owner promoted the build to production and asked for a full re-check with no remaining bugs, then a release. Done: audit-driven upgrade to Next 15.5 and React 19, zod 4, legacy-id 404 fixed, canonical links added, JSON-LD escaping, all suites re-run (QA_REPORT). Open: R27 and R25. Next person should: confirm R27 with the owner, run scripts/warm-media-cache.mjs after each deploy, and read D-51 to D-53.

## 2026-11-27 Claude: links, SEO, loader

Task: owner asked for friendly links instead of ids, more SEO/AEO/GEO, 6 on home, bigger pages, and a photo loader. Done and tested (CHANGELOG, QA_REPORT). Next person should: submit the sitemap in Search Console (R30), keep slugs stable (D-54), and read D-55 about the middleware redirect.

## 2026-11-28 Claude: Cloudflare

Task: owner asked to start the Cloudflare work. Done in the browser pane with the owner's logins: zone added (Free), records verified against the baseline, owner changed the name servers, R2 custom domain, cache rule, Tiered Cache, Vercel variable, gateway fallback in the image component. Next person should: confirm photos load from media.dhakv.com after 48 hours (cf-cache-status HIT) and keep the fallback.

## 2026-11-28 Claude: mobile fixes, WhatsApp, sign-in, developer account

Task: owner listed UI changes (card title size, WhatsApp button, centred social icons, simpler sign-in) and asked for a protected developer account that alone sees Page speed. Done and tested (CHANGELOG, D-60, D-61). Migration 07 was run against Neon before deploy; it is additive. Next person should: add the owner's other staff emails in Team access, and the owner will delete the temporary client account himself after that.

## 2026-11-28 Claude: contact map, card, hyphens, email

Task: owner asked for a map under the contact form (equal heights on PC), What to consider icon and title on one line on phones, no hyphens in text, and info@dhakv.com everywhere with mail verified. Done and tested (CHANGELOG, D-62, D-63). Next person should: nothing pending from this task; the owner is testing live mail threads in the admin mailbox, so do not archive mail you did not create.

## 2026-11-28 Claude: final audit

Task: owner asked for a full code, security, SEO, AEO, GEO and LLM check, then a clean test data reset. Audit and fixes done (CHANGELOG, D-65 to D-67); data reset recorded separately below once done.

## 2026-11-28 Claude: fresh start for the client

Done at the owner's request after a backup of the removed rows (kept privately, outside Git). Removed: all sign-in codes and sessions, activity log, all mail, the one test enquiry, page speed samples, rate limit counters, and the temporary client account. Kept: 70 listings, their 4712 photo records (the storage meter and photo clean up depend on them) and the protected developer account. The developer sign-in code email was confirmed delivered before the old account was removed. Sign in at /admin with the developer address; Team access then adds Farhan and others.

## 2026-11-28 Claude: website assistant

Task: owner asked for a trained, locked down assistant (off topic lock, no private information, knows listings, pages and the business, free plans only) with the extras from the numbered list, 30 minute lock and 90 day question storage. Built and tested (ASSISTANT.md, CHANGELOG, D-68 to D-74). Migration 08 was run against Neon. Next person should: set AI_PROVIDER and AI_API_KEY in Vercel to switch the AI on (works without), and use Admin > Assistant to see unanswered questions. Open data issue: listing KS8832 says "for Sale" in its title and costs 32 Crore but is marked "For Rent" (shows "per month"); fix its status in the admin.

## 2026-11-29 Claude: AI connected and tested

Gemini key received from the owner (kept only in .env.local, not in Git or docs). Default model changed to gemini-3.5-flash-lite. A real model test found rule layer problems (office read as commercial listings, wrong intents on open questions, false off topic warnings) which were fixed; real model suite 81/81 and rules suite 193/193. Test rows removed. The owner must add AI_PROVIDER=gemini, AI_API_KEY and AI_DAILY_CAP=300 to Vercel Production and redeploy; until then the live site runs on built in answers.

## 2026-11-29 Claude: AI live on production

The owner added AI_PROVIDER, AI_API_KEY and AI_DAILY_CAP in Vercel Production and redeployed (identity code step done by the owner). Live checks: real model suite 81/81 against www.dhakv.com, key not present in served HTML or JavaScript, pages 200, security headers present, wrong origin refused (403). Test rows removed afterwards. Recommended: replace the Gemini key with a fresh one (it was pasted in chat once) and redeploy.

## 2026-12-02 Claude: final audit, polish and hand over documents

Task: owner asked for the last full check, removal of all demo data, an answer on whether form mail still arrives, a review of a cold sales email, suggestions, and client facing documents. Done: demo data removed (properties untouched), sales email deleted, live SEO audit (98 pages, 171 links, 0 issues), Lighthouse on 4 pages, contrast and tab role fixes, favicon.ico, hyphen free display of listing text, assistant free passes and attack patterns, lead flow verified (dashboard plus delivered mail), CLIENT_HANDOVER.md and CODEX_VERIFICATION.md written, STATUS and OPEN_ISSUES refreshed. A hero image preload was tried and removed again. Open: AI key (Google 403), owner tasks in CLIENT_HANDOVER section 9, guides editor proposed.

## 2026-12-03 Claude: exact office address

Owner supplied the exact address (Bukhari Commercial Lane 15, DHA Phase 6, Karachi). Changed at the single source (lib/site.ts) and in every hard coded place, added a map button to the assistant, widened location questions, added the office to llms.txt. Live verified on 5 pages, JSON-LD, llms.txt and 18 assistant phrasings. Noted: the client added IQ3813 and deleted KM0470 and ZS1113 through the admin (real use, audit log), so properties are 69.
