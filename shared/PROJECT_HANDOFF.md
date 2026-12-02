# DHA Karachi Villas: Shared Project Handoff

> **Current state (2026-12-02): live and handed over.** The text below is the original handoff from November and is kept for history. For the present state read `shared/claude-deliverables/STATUS.md`, `CLIENT_HANDOVER.md` (client facing, before and now) and `CODEX_VERIFICATION.md` (what to verify and how). Stack now: Next.js 15 on Vercel, Neon Postgres, Cloudflare R2 and DNS, Resend mail, website assistant (rules plus optional AI).

Last updated: 8 November 2026  
Working project: `C:\Users\02-239241-036\Documents\GitHub\DHA-Karachi-Villas-Website`  
Read-only visual reference: `C:\Users\02-239241-036\Documents\GitHub\car-listing-system-03`

## Read this first

This folder is the single shared handoff for Codex and Claude. Before changing code, read this file and `shared\WORKLOG.md`, add your task to the work log, then work only on that task. Keep decisions and blockers in the work log so that either assistant can continue if the other reaches a limit.

The full original Claude research is preserved without editing in `shared\CLAUDE_PLATFORM_RESEARCH_REPORT_2026-11-08.md`. It supports this handoff but is not itself a final technical commitment: provider limits, legal points, live prices, WhatsApp fees and phone-agent feasibility must be checked again at the start of the relevant phase. Where the report and this handoff differ, this handoff is the current working decision until both contributors record a replacement decision in `WORKLOG.md`.

Do not modify the reference project. It is for visual and interaction comparison only.

Never write, copy, print, commit or place credentials in this folder. Keep Supabase keys only in the local `.env.local` file when the backend is connected.

## Product and business context

DHA Karachi Villas is a DHA Karachi real-estate agency website. The purpose is to help buyers, tenants and property owners discover properties, enquire, request viewings and list a property. It is an agency website, not the official DHA Karachi authority website. Do not make legal, financial, valuation, investment-return or official-DHA claims unless the client provides proof.

The first website and Supabase setup ran for roughly one year. The current issue is assumed to be a backend quota, availability or configuration problem, not a failure of the original solution. Client communication must say the original stack was appropriate for the original scale and helped save initial hosting costs; now, data volume and modern needs justify an upgrade.

## Agreed client plan

1. Short term: migrate the database and storage instead of simply purchasing a Supabase plan.
2. Long term: modern, maintainable property platform with reliable data, image storage, enquiry handling, security and monitoring.
3. AI is phased, problem-solving support, not an over-selling pitch:
   - Phase 1: trained website AI assistant/chatbot for FAQs, property discovery, lead capture and human handoff.
   - Future phase: English-first AI calling receptionist for 24/7 calls, appointment/booking, follow-ups, call summaries, reporting and team alerts. Urdu is only added after tested quality is acceptable.
4. Client makes the final business decision; AI assists so that enquiries and follow-ups are less likely to be missed.

### Current chatbot interface

- An interactive frontend DHA Assistant is implemented in `components\ai-assistant.tsx` and replaces the old “coming soon” button.
- It can guide visitors through property search, listing a property, viewing requests and property management, with quick actions, free-text responses, clear limitations and routes to a human/team page.
- It is intentionally local scripted guidance only at this stage: no visitor chat is stored, sent to an LLM or submitted as a lead yet.
- Before live AI integration, connect it to the approved knowledge base, property search data, enquiry table, consent/retention rules, bot protection, usage cap and human handoff alerts. Keep the current safety rule: availability, price and formal/legal matters are confirmed by a person.

### Commercial discussion already agreed in principle

These are estimates, not a final invoice. Final scope determines final price.

| Item | Agreed estimate |
| --- | --- |
| Short database/storage migration | PKR 25,000 |
| Direct complete website upgrade, including migration | PKR 75,000 |
| Optional website support | To be scoped when backend is final; do not position as compulsory |
| AI chatbot setup | PKR 50,000 |
| AI chatbot improvement/support | PKR 20,000–25,000 per month |
| AI provider usage | Client-approved capped usage, initially around PKR 3,000–10,000 per month |
| Future AI calling agent | PKR 35,000–50,000 estimate, scope dependent; do not promise or mention fixed call minutes |

Positioning: these rates are deliberately relationship-friendly and lower than a custom modern-agency build. Do not compare unfairly with cheap template sites; explain that a tailored, secure, maintainable solution needs ongoing infrastructure and AI-model usage costs.

## Current implementation status

### Completed or implemented in the local project

- Redesigned responsive public website with DHA Karachi Villas visual direction.
- Home page: hero search, buy/rent/sell routing, latest listings, process, services, locality cards, office and listing CTA.
- Property directory with search and buy/rent filter.
- Dedicated property detail page with gallery, schema-compatible data mapping, enquiry actions and sticky listing-summary card on desktop.
- About, contact and property-management pages.
- Dedicated Services, List/Sell Property, DHA Areas, FAQ and Privacy pages now provide clear routes for buyers, tenants and owners without unverified business claims.
- Homepage and area/buy/rent links now pass their query to the Property Directory; sell/list links preselect the listing purpose on the contact form.
- Admin listing portal and add-property interface visually aligned with public theme.
- Header, footer, responsive styling, light page transitions and an interactive frontend DHA Assistant. It includes safe scripted guidance, quick routes, smooth message scrolling and a short typing state; it is not connected to an LLM, database or lead system yet.
- Footer routes now include one Property Management page rather than duplicate buy/rent/DHA links.
- Property-card red price colour softened; typography and contrast adjusted across major sections.
- Mobile layout improvements and hidden gallery scrollbar.
- Header now displays the refined current-identity logo only, with no title text or background.
- Client logo approval document was created separately in `client-approval\DHA-Karachi-Villas-Logo-Approval-Options.docx`.
- Owner-supplied residential content has been incorporated on Home, About, Services, Sell and Contact pages. Unsupported statements such as “100% recommendation”, “24/7 support”, automatic valuation and “full legal support” were removed rather than presented as facts.
- SEO landing pages now exist for: `/houses-for-sale-dha-karachi`, `/dha-phase-6`, `/dha-phase-8`, `/luxury-houses-dha-karachi`, `/houses-for-rent-dha-karachi` and `/residential-plots-dha-karachi`.
- `app/robots.ts` and `app/sitemap.ts` are implemented. Admin and Add Property URLs are blocked from indexing. The sitemap includes all stable public pages and guide articles; do not include dynamic property URLs until backend data is server-accessible and stable.
- Global `RealEstateAgent` structured data is in `app/layout.tsx`, using owner-provided business name, phone, email, Bukhari Commercial address and DHA Phase 6/8 service area. Canonical host is currently `https://www.dhakv.com`, based on owner content; DNS and production redirects still need verification.
- Contact page now has an explicit WhatsApp link and the approved number is consistently displayed as `+92 311 1468 222`.

### Current local behaviour

- Local dev command: `pnpm dev` (port selected by Next; latest verified preview was `http://localhost:3000`).
- `pnpm exec tsc --noEmit` passed after the latest SEO/content/menu changes.
- Home, all six SEO landing pages, `robots.txt` and `sitemap.xml` returned HTTP 200 locally on 2026-11-16.
- Missing public Supabase variables previously caused `supabaseUrl is required`. `lib\supabase.ts` now supplies safe local preview fallback values, so pages load but property results remain empty until a valid backend is configured. This is a preview safeguard, not the production backend solution.
- Image upload/delete server routes now return a safe “not configured” response if Supabase server variables are absent, rather than crashing the production build. They still require full migration to R2 before launch.

### Backend and data state

- Public frontend reads the Supabase `properties` table via `lib\supabase.ts`.
- Existing property IDs are strings and should remain strings, e.g. `PROPxxxx`; do not force numeric IDs.
- Preserve the existing property data shape during migration. Use a mapper/adaptor if the new backend schema differs.
- Image upload and deletion API routes still depend on Supabase service-role configuration. They must be migrated, secured and tested before launch.
- No `.env.local` file was detected during the latest handoff check. Use `.env.local`, never source code, for credentials.

### Property video requirement

The client must be able to add an optional video to each property detail page. This is a committed Phase 2 platform requirement, not a cosmetic afterthought.

- Videos are stored outside the database. The database stores only secure media metadata, status, poster image and playback reference.
- For a proper fast experience, use an adaptive video service such as Cloudflare Stream after a staging cost/performance check. R2 remains suitable for images and original video uploads/archives, but raw large MP4 files must not be embedded as the default public player.
- Property cards show only an image/poster and optional video badge. Video never auto-plays on listing cards or when the detail page first loads.
- On the property detail page, load the player only after visitor action. Use a poster image, responsive stream quality, lazy loading and clear controls.
- Admins need upload, replace, remove and publish/draft control. Establish acceptable duration/file-size limits during staging so performance and cost remain predictable.
- Include video migration and real Android/mobile playback tests before release. Existing videos, if any, must be inventoried separately from images.

## Visual system and client preferences

- Brand palette: deep navy `#142b3a`, soft navy `#274457`, muted blue-grey `#667789`, off-white `#f4f6f8`, coral-red `#c83b4d`, darker coral `#9f2938`, pale blush `#f3c7cc`.
- Visual goal: refined DHA property consultancy, quiet luxury, light background image sections where relevant, high readability and no overly bright red.
- Heading direction: restrained editorial serif where already used; body/UI text remains clean and readable. Do not introduce mismatched display fonts.
- Property card typography should feel medium-weight, not excessively bold.
- Hero overlays on all pages need enough depth for text contrast.
- AI assistant uses a simple modern message-style icon, navy with a subtle coral detail. It opens the interactive DHA Assistant; hover text is “Ask DHA Assistant”. Pointer cursor is required.
- Current logo asset used in header: `public\brand\dha-current-identity-refined.png`.
- Do not change visual direction without recording the reason in `WORKLOG.md`.

## Important code map

| Purpose | Main files |
| --- | --- |
| Global styles and responsive rules | `app\globals.css` |
| Global metadata and layout | `app\layout.tsx` |
| Header / floating AI control | `components\header.tsx` |
| Footer | `components\footer.tsx` |
| Home page content | `components\home-redesign.tsx` |
| Property list | `components\property-directory.tsx` |
| Property detail UI | `components\property-detail.tsx` |
| Supabase browser data mapping | `lib\supabase.ts` |
| Server Supabase helper | `lib\supabase-server.ts` |
| Image APIs | `app\api\upload-image\route.ts`, `app\api\delete-image\route.ts` |
| Property management | `app\property-management\page.tsx` |
| Admin listings | `app\admin\listings\page.tsx` |
| SEO landing page component/data | `components\seo-landing-page.tsx` |
| SEO landing route wrappers | `app\houses-for-sale-dha-karachi`, `app\dha-phase-6`, `app\dha-phase-8`, `app\luxury-houses-dha-karachi`, `app\houses-for-rent-dha-karachi`, `app\residential-plots-dha-karachi` |
| Crawl controls | `app\robots.ts`, `app\sitemap.ts` |

## Audit: important additions not yet built

Do not start all of these at once. They are the approved backlog, ordered by practical value.

### Before public relaunch

1. Backend migration, secure configuration, data/image migration and end-to-end testing.
2. Verify every form, WhatsApp, call link, property search/filter, admin action and upload/delete operation with real test data.
3. Upgrade the current Sell page into a fully verified owner lead/valuation request flow after the final lead destination is approved. Do not promise an automatic valuation.
4. Add concise form-consent text and confirm actual email/enquiry retention practice against the existing Privacy page.
5. Add an embedded office map and “Get directions” action after the exact Google Maps location is confirmed.
6. Add a real availability/status workflow: active, under offer, sold/rented, hidden/draft. Avoid stale listings.
7. Add optional, fast property-detail video upload and playback using the media requirements above.

### SEO and trust growth

1. Six core SEO landing pages are complete: houses for sale, Phase 6, Phase 8, luxury houses, houses for rent and residential plots. Add further Phase 5/7 or property-type pages only when the client can maintain unique, meaningful content.
2. Add server-rendered individual property metadata, canonical URLs, `RealEstateListing`/appropriate property markup and dynamic sitemap URLs after the new backend is live. Current listing data is browser-fetched from Supabase, so it cannot reliably power search crawl data yet.
3. Real, permissioned Google/Facebook reviews. Never invent testimonials or statistics.
4. FAQ page/section for buyers, tenants and sellers. Link official DHA material only as an external reference, not as the agency’s policy.
5. Team/agent profiles only after genuine names, roles, photos and consent are available.
6. A Guides & Market Notes hub is now in the local project, with four evergreen, non-promotional guides and individual SEO article pages. Future price/rate market reports require a clear content owner, source record and publication review before they are added.

### Later product features

- Saved listings and property alerts.
- Property comparison.
- Lead reporting and CRM integration.
- Chatbot, then calling agent after real enquiry flow is stable.

## Risks and quality checks

- Inspect the admin authentication flow before launch. Hardcoded or client-side-only access is not acceptable for production.
- Do not expose service-role keys to the browser or Git.
- Use least privilege and server-side authorization for upload/delete/admin actions.
- Keep redirects from any old public URLs when migration/relaunch happens.
- Test on narrow mobile, tablet and desktop before every significant delivery.
- Maintain SEO titles/descriptions, structured data and image alt text when new pages are added.
- GA4, Google Search Console and production DNS/HTTPS verification remain unimplemented because they require the owner’s account access and confirmed production deployment. Do not claim they are live.
- For property videos, add `VideoObject` metadata only once the actual watch page, stable thumbnail and crawlable stream URL exist. Do not add placeholder video markup.
- Do not claim “24/7 support”, “legal support”, “market valuation”, “secure transactions” or “100% recommendation” unless the client verifies those claims. Current copy containing these claims should be reviewed during final content approval.

## Coordination protocol

1. Read this document and `WORKLOG.md`.
2. Put one task in the “Active work” section with owner and files.
3. Inspect existing code before editing. Do not overwrite another person’s active files without first recording a handoff.
4. Make focused changes. Use `apply_patch` for text/code edits.
5. Run the smallest relevant verification, normally `pnpm exec tsc --noEmit`; run production build before release.
6. Add exact files changed, test results and remaining concern to the work log.
7. Challenge assumptions constructively. A challenge must include evidence, impact and a practical alternative. Record accepted/rejected decisions.

## Backend migration status (updated 28 November 2026)

Proof of work and review checklists: `shared\claude-deliverables\` (start with `STATUS.md`).

The site now reads **Neon PostgreSQL** (data) and **Cloudflare R2** (images; videos later) only. Supabase is no longer referenced by the code and remains an untouched rollback source for at least 14 days after verified go-live. Backup, Neon comparison, R2 verification, admin end-to-end tests and the production build are recorded with evidence in the deliverables. **Not yet deployed**: the next step is a Vercel preview with the new environment variables, then QA, then merge. Data layer: `lib/db.ts`, `lib/properties.ts`; media: `lib/media.ts`, `app/media/[...key]`; admin auth: `lib/admin-auth.ts` (email code, roles); enquiries: `lib/send-email.ts`. Locations (client's DHA and Clifton list) live in `lib/locations.ts`; social links and business details in `lib/site.ts`.

Property IDs are free text with mixed formats; keep them as text. Listings keep their original free-text location; `area_slug` is derived.

## Admin dashboard (added 2026-11-27)

Admin lives at /admin (noindex, own sidebar, no public header/footer): Dashboard, Properties (+ add), Emails, Enquiries, Team access (owner only), Activity log, Assistant (visitor questions), Page speed (developer account only: admin_users.is_developer, protected by a database trigger; created by scripts/migration/07-developer-account.mjs). Mail: Resend send and receive, senders info@dhakv.com (company) and farhan@dhakv.com (personal). Logs: audit_log is written for logins, listing changes, uploads, email sends and user changes. Page speed: first-party beacon into page_metrics. Details: claude-deliverables/CHANGELOG.md, DECISION_LOG.md D-42 to D-46.

## Immediate recommended next move

Backend, storage, admin and enquiry flow are implemented and verified locally. Next: Vercel preview deployment with environment variables, live QA (including phones), final delta backup, merge, 14-day rollback window, secret rotation. Then website content/SEO editor, external analytics, video upload, instant inbound-mail webhook, Turnstile, CSP, the live AI assistant and the Next.js upgrade.
