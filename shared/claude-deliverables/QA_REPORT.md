# QA_REPORT

Last updated 2026-11-27/28. Everything below was actually run on this machine against the **production build** (`next build` + `next start`) connected to the real Neon database and the real R2 bucket, unless marked otherwise. Nothing has been deployed to Vercel yet, so "live" checks are still to do (see OPEN_ISSUES R1).

## Build and types

| Check | Command | Result |
| --- | --- | --- |
| TypeScript | `pnpm exec tsc --noEmit` | exit 0 |
| Production build with type errors now blocking (`ignoreBuildErrors` was true, now false) | `pnpm build` | exit 0; 128 static pages; all 70 property pages and 27 area pages pre-rendered; First Load JS shared 87.3 kB (home 107 kB, /properties 101 kB, property page 102 kB) |
| Next.js security patch | `pnpm add next@14.2.35` | installed (was 14.2.16) |

## Data and media

| Check | Result |
| --- | --- |
| Neon vs backup, all 70 rows x 20 columns | 0 mismatches (re-run after the additive migration: still 0) |
| R2 originals vs backup (size and MD5 per object, listing equals expected) | 1178/1178 PASS, run twice (copy, then independent `--verify`) |
| Image variants | 3534 created (3 per image), 0 failures, listing = 3534, 239 MB, average 69 KB |
| Every property image reference has all three variants | 1036 references, 0 missing, 0 unmapped, 0 keys the media route would reject |
| `/media` route | 200 with immutable cache headers; 206 for range requests (video-ready); path traversal and unknown prefixes return 404 |
| Image weight | typical 960 px variant about 69 KB versus about 860 KB original |

## Public pages (production server)

| Route | Result |
| --- | --- |
| `/`, `/properties`, `/properties/[id]`, `/areas`, `/areas/[slug]` (checked dha-phase-5, dha-phase-7-extension, clifton, dha-phase-8-zone-b), `/dha-phase-6`, `/contact`, `/guides`, `/sitemap.xml`, `/robots.txt` | 200 |
| `/admin/listings`, `/add-property`, `/admin/enquiries` | 200 and show the email-code sign-in (screenshot reviewed) |
| Unknown property id, unknown area, hidden draft, deleted property | real HTTP 404 (soft-404 fixed by removing loading.tsx) |
| `/properties` | cached (x-nextjs-cache HIT), 276 KB HTML, 21 KB gzip, served in about 70 ms locally |
| Property page SEO | unique title (no duplicated "for sale"), description, canonical, Open Graph image, RealEstateListing and BreadcrumbList JSON-LD |
| Area pages | 27 pages generated; empty areas are noindex and omitted from the sitemap |
| Security headers | X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy, COOP, HSTS present; X-Powered-By removed |
| Visual check (Edge headless screenshots) | desktop property detail, area page and admin sign-in reviewed and correct. **Mobile not verified**: headless Edge enforces a minimum window width, so phone layouts still need a real device or Vercel preview check |

## Admin backend end-to-end (36 checks, all PASS)

Script exercised: unauthenticated access (401 on list, upload, delete-image); wrong code (401); cross-site request (403); owner sign-in; cookie is HttpOnly and SameSite=Strict; code replay refused; storage meter (1.268 GB of 10 GB); invalid property (400); create (201); duplicate id (409); area auto-detected from location; hidden draft is not public; image upload creates three variants served by /media; fake image renamed .jpg rejected (400); 5 MB file rejected (400); publish with image; page uses srcset and JSON-LD; area page lists the property; editor can sign in and update but gets 403 on delete; owner delete returns 200 and frees 3 R2 objects; deleted image 404; deleted page 404; media accounting rows removed; meter returns to its starting value; logout revokes the session; 7 audit-log entries. All test data was removed afterwards (properties, users, sessions, uploaded objects).

On-demand refresh: after a listing is created, `/properties`, the property page and its area page update immediately (MISS then HIT with the new data). The sitemap refreshes within 10 minutes (revalidate = 600).

## Contact form (server action, production server)

| Check | Result |
| --- | --- |
| Valid enquiry | success; row saved in `enquiries` (consent true, status new) |
| Honeypot filled | silent success to the bot, nothing stored |
| Invalid email | rejected with message |
| `<script>` and `<img onerror>` in name and message | stored as inert text; email templates escape HTML |
| Rate limit | 8 rapid requests from one IP: 4 blocked (limit 6 per hour per IP, 4 per hour per email) |
| Email sending | Resend accepted a message from noreply@dhakv.com (domain verified; send and receive enabled) |

**Incident:** the contact-form test also sent real notification emails to the business inbox (about 6, subject "New enquiry from ..."), because the default recipient is the business address. They are harmless test content and can be deleted. Future tests set ENQUIRY_TO_EMAIL to a test address.

## Security checks

| Check | Result |
| --- | --- |
| Old hard-coded admin password and old Resend key in current source | 0 occurrences (README also cleaned). They remain in Git **history**; both must stay revoked/changed |
| Credentials in tracked or untracked files | 0 (.env.local is git-ignored) |
| Server secrets in the browser bundle (.next/static) | 0 |
| Public key used for data access | no; Supabase client removed; all reads and writes are server-side |
| Admin and upload/delete routes | session required, same-origin check, role check (owner-only delete), rate limits, audit log |
| Dependency audit | not re-run; Next 14 line is out of support (OPEN_ISSUES R6) |

## Final re-run on the last build (2026-11-28)

After the last code changes (all-or-nothing image upload cleanup, silent honeypot) the production build was rebuilt (exit 0) and both suites were re-run with ENQUIRY_TO_EMAIL pointed at Resend's test inbox: admin end-to-end **36/36**, 0 leftover media rows; contact action: valid saved, honeypot returns success but stores nothing (rows 1 to 1), invalid email rejected, injection stored as inert text, rate limit blocked 4 of 8. Final state check: 70 properties, 0 test properties, 0 enquiries, 0 sessions, 1 admin user (owner), 4712 media rows = 4712 R2 objects (1178 originals + 3534 variants + 0 uploads), 1,267,570,765 bytes; Neon vs backup compare re-run: 0 mismatches.

## Not tested yet

Live Vercel preview and production (env vars not set there yet); real phone layouts; WhatsApp and phone links on a phone (links are plain wa.me and tel: anchors); admin add/edit through the browser UI forms (the API behind them is tested; the form patches compile but were not clicked); email receipt in a real inbox; video upload (not built); inbound email (not built); Turnstile and CSP (not built).

## Vercel preview verification (2026-11-28)

Branch `backend-neon-r2` was pushed (commits 187aef1 content/SEO pages, e49879a backend, 80f565b phone fix). Vercel built a preview (status Ready) while production stayed on the old commit f8ab8ba. Checks run from the signed-in browser against the preview URL:

| Check | Result |
| --- | --- |
| 16 routes (home, properties, areas, area pages, SEO pages, contact, guides, faq, sitemap, robots, 3 admin pages) | all 200; pages prerendered or cached at the edge |
| /properties | 70 cards from Neon; edge cache HIT; images load from /media (R2) |
| Property page | title, canonical and RealEstateListing JSON-LD present |
| Unknown property and area | real 404 |
| Admin APIs without login (me, properties, storage, enquiries, upload-image) | 401 |
| /media | immutable cache-control; first request MISS then HIT at the Vercel edge (age increasing); path traversal 404 |
| Sitemap | 98 URLs including all 70 properties |
| Headers | HSTS, nosniff, X-Frame-Options present; no X-Powered-By |
| Phone layout at 360 px (iframe measurement) | first run found a real bug: property pages scrolled sideways (page 1229 px wide) because the 15-thumbnail strip widened the grid; fixed in 80f565b; re-measured 20 pages (home, properties, areas, area page, contact, guides, faq, sell, admin, 11 property pages): no overflow, 0 broken images |
| Admin sign-in with a real emailed code, real add/edit/upload through the forms, contact form delivery to a real inbox | NOT done on the preview (needs the owner inbox; contact submission would also email the business address) |

## Visual QA round 2 (2026-11-28) after the owner reported broken UI

The owner reported that the UI had become very bad, especially the areas page. Cause: my earlier QA measured overflow and HTTP status but I had not looked at the rendered /areas page or the filter bar, and the earlier phone emulation only cropped. Real problems found by looking and fixed:

| Page | Problem | Fix |
| --- | --- | --- |
| /areas | I nested small sub-area links inside the card grid, so the card styles were applied to them and the cards overlapped | Cards restored to the original design, one link per area; sub-areas (extensions, zones, sectors, blocks) shown in a separate chip panel with listing counts |
| /properties | A third dropdown (Area) pushed the Clear filters button onto a second row | Grid columns widened to 4 (search, area, buy/rent, clear) |
| /areas on phones | Explore listings text overlapped the description | On phones the link sits on its own line under the text; cards shortened |
| /areas/[slug] | Sub-area links were plain underlined text | Same chip style |
| 404 pages | Default framework 404 was a plain black screen | Branded 404 in the site design (still HTTP 404) |
| Admin forms | New dropdowns used a larger font than the other fields | Same text size and focus ring |

Method: Edge driven through the DevTools protocol with real phone emulation (390 px, mobile user agent, touch) and a signed-in test admin session. Pages looked at (screenshots reviewed): home, properties, property detail, areas, area pages, contact, 404 on desktop and phone; admin listings, add property and enquiries on desktop; admin listings on phone. No horizontal overflow on any phone page. Test admin data was removed afterwards (0 leftovers in Neon).

## Dashboard phase (2026-11-27)

Scripts live in the Claude scratchpad (not in Git): e2e-admin2.mjs (API checks), inbound-loop.mjs (mail loop), shots/shoot.mjs (Edge screenshots with phone emulation). Mail in tests only goes to Resend test inboxes (delivered@resend.dev) except the inbound loop, which sends one message from farhan@dhakv.com to info@dhakv.com and archives then deletes it.

| Area | Result |
| --- | --- |
| Dashboard data | 70 properties, 966 image references, 0 videos, 30-day enquiry series, storage 1.27 GB: PASS |
| Login needed for every new API (dashboard, users, emails, performance, activity) | 401 without a session: PASS |
| Team: owner adds editor (invite mail), duplicate refused (409), editor cannot list/add users (403), owner cannot change own access (400), removed editor's session returns 401, last-owner rule enforced | PASS |
| Mailbox: send as farhan@ with CC and BCC; stored in Sent; branded letterhead; invalid recipient 400; arbitrary sender 400; needs login; archive works | PASS |
| Inbound: message from farhan@dhakv.com to info@dhakv.com appears in Inbox after sync with direction in, parsed text and html | PASS |
| Webhook: valid signature 200, bad signature 401 (synthetic secret) | PASS |
| Page speed beacon: sample accepted 204, grouped per page type, admin and API paths never stored | PASS |
| Activity log: sign-in, user and email actions recorded; totals and last event reported | PASS |
| Total API checks | 33/33 |
| Visual review (Edge, 1280 px desktop and 390 px phone, signed-in test admin) | Dashboard, emails, compose window, properties, add property, enquiries, team, activity, page speed reviewed. Fixed: sidebar email/role wrapping, wrapping "All pages" link, extra top padding on property pages. No horizontal overflow on any admin page |
| Vercel preview after push (commit 7e7c704) | / /properties /areas /areas/dha-phase-1 /dha-phase-6 /admin/* /sitemap.xml return 200; unknown area 404; /api/admin/dashboard without login 401; /admin shows the sign-in screen. Preview is noindex because it is a Vercel preview |
| Not done on the preview | Real owner sign-in (code goes to the owner's inbox) and a send/receive test with the production Resend key: owner or Codex to do |

Cleanup: all test admin users, sessions, codes, audit rows, speed samples and test mails were deleted from Neon; remaining: 1 admin user (owner), 70 properties.

## Login, gallery, media and headers (2026-11-27, production build served locally)

| Check | Result |
| --- | --- |
| Unknown email requests a code | 403 with a clear message, no email sent: PASS |
| Cross-site request to the login API | 403: PASS |
| Security headers on pages | CSP, X-Frame-Options, CORP, nosniff present: PASS |
| /media image | 200, image/webp, immutable one-year cache: PASS |
| Gallery switch time | 400 ms right after load, 6 to 8 ms (five switches) after warm-up; arrow key works: PASS |
| Mail panel | Fills desktop height, no sideways scroll on desktop or phone: PASS |
| Not tested | Real OTP email delivery to an allowed address from the preview (owner test); CDN timings on Vercel after go-live (use the warm script) |

## Final cross-check (2026-11-27, Next 15.5.29, React 19, zod 4; production build served locally against the live Neon and R2)

| Suite | Result |
| --- | --- |
| Type check | tsc exit 0 |
| Production build | exit 0 |
| Admin end to end (login, roles, create, upload, edit, delete, R2 clean-up, audit) | 36/36 |
| Dashboard, team, mail, webhook, speed beacon, activity | 32/32 (an earlier 31/32 was real visitor samples mixed into the test sample, not a code fault) |
| Contact form (valid, honeypot, invalid, injection stored inert, rate limit) | pass |
| Admin interface in a real browser (React 19, Radix dialogs): tabs, Ctrl K, compose, pager, edit dialog, add form, no console errors | 11/11 |
| Public pagination, URL, back button, filters, area pages, phone | 14/14 |
| Gallery switching | 6 to 9 ms after load; arrow keys work |
| Sitemap crawl: 98 URLs | all 200, title and canonical present, 176 JSON-LD blocks valid, robots and 404 correct, 0 problems |
| Phone layout: 31 public and admin pages at 390 px | no horizontal overflow |
| Failed requests or script errors on 12 pages, desktop and phone | none after the legacy-id fix |
| Secret scan of tracked files and branch diff | clean; only .env.example is tracked |
| Dependency audit | 0 critical (was 3); see R6 and D-53 |

## Links, SEO and photo loader round (2026-11-27)

| Check | Result |
| --- | --- |
| Server HTML: 18 readable card links, pager links, spinner markup | PASS |
| Old id, legacy "ID # KI6552", lower-case id: 308 to the readable address (first and later requests, one Location header) | PASS |
| Readable address: 200 with matching canonical; unknown address 404 | PASS |
| New listing flow: create hidden (404), publish, old id redirects, readable address renders | PASS |
| Home: 6 listings, 2 rows | PASS |
| Loader on a slow connection (400 kbit/s, 250 ms): 18 spinners, 18 hidden photos, 0 alt-text flashes; photos appear after loading | PASS |
| Sitemap crawl: all addresses 200, title and canonical, JSON-LD valid, FAQPage and WebSite blocks parse | PASS |
