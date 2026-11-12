# DHA Karachi Villas: Platform Upgrade Research Report

Nov 8, 2026 · @Hamza

## Executive summary

**Recommendation:** move DHA Karachi Villas from Supabase to a Cloudflare-based stack (hosting, D1 database, R2 image storage, Cloudflare Access for admin login). It can start at USD 0 per month. Budget about USD 5 per month (roughly PKR 1,400 at about PKR 280 per USD) as the realistic production baseline, because the free hosting tier caps each request at 10 ms of processing time and 100,000 dynamic requests per day.

- **Why this stack:** the free allowances are far above what a property site of this size needs (D1: 5 million row reads and 100,000 row writes per day, 5 GB total; R2: 10 GB images with free download traffic). Nothing pauses for inactivity, and the commercial-use terms are clear. Cloudflare announced data centres in Karachi, Lahore and Islamabad in 2018, which should help local load times (to be confirmed with a staging speed test).
- **What stays the same:** the Next.js frontend and the full property record (ID, title, price, location, images, type, status, category, description, bedrooms, bathrooms, area, building size, features, created date).
- **What changes:** the database moves from Postgres to SQLite-based D1, images move to R2, and the admin portal gets real login (email one-time code or Google) with owner and editor roles instead of a password gate.
- **Runner-up:** Neon Postgres plus R2, if the client prefers to stay on Postgres. Its free plan allows 1 GB per project but the database sleeps after 5 minutes of inactivity, so the first visit after quiet periods is slower.
- **Avoid:** Vercel Hobby for this site (its terms limit it to non-commercial use), Firebase (image storage may need a billing account; sources differ), MongoDB Atlas free (512 MB, no automated backups), and PocketBase as the main system (needs someone to look after a server).
- **Pricing view:** PKR 75,000 for the full upgrade and PKR 50,000 + PKR 20,000 to 25,000 per month for the chatbot are inside or below Karachi market ranges. PKR 25,000 for migration only and PKR 35,000 to 50,000 for the calling agent are at or below the floor and need a tight scope (details in the pricing section).

**Three items must be verified before final quotes:**

1. Meta's WhatsApp fees for Pakistan: one Pakistani news report (September 2026) says replies inside the 24-hour window become chargeable from 11 October 2026, but Meta's own pricing page did not show this when opened. Check Meta's live rate card.
2. A Pakistani phone line for the voice agent: one voice-platform forum post reports calls from Pakistan being rejected, and Twilio's regulatory guide does not list Pakistan. A short feasibility test is needed before Phase 4 is priced.
3. A staging test of Next.js running on Cloudflare (via the OpenNext adapter) with the real site.

Verification status: facts marked as checked were read on the provider's official page on 8 November 2026. Items from search results only are labelled as such in the Sources section.

## Technical audit checklist

This checklist covers 18 areas of a property website built on Next.js and Supabase. Each area is split three ways: what is **normal for a small business**, what **must improve** before the site is considered production-grade, and what is **optional for the future**. The items are the checks to run against the live site and codebase during the audit; findings on the actual site are confirmed in Phase 1.

| # | Area | Normal for a small business | Must improve | Optional future |
| --- | --- | --- | --- | --- |
| 1 | Frontend framework and dependencies | Next.js with React; a few updates per year | Update packages with security fixes; remove unused libraries | Automated dependency alerts |
| 2 | Hosting and deployment | One production site, deployed from a code repository | A separate staging copy for testing; commercial-use terms of the host confirmed (Vercel Hobby is non-commercial) | Automatic preview deployments |
| 3 | Database | One managed database holding listings and enquiries | Free-plan limits and pausing rules understood (Supabase Free pauses after a week of inactivity and has no backups); row-level access rules reviewed | Read replicas; reporting tables |
| 4 | Admin authentication | A login page for the owner and staff | Real login (email one-time code or Google), no shared password, session expiry, optional second step | Passkeys; login history |
| 5 | Roles and permissions | Owner and a few staff members | Owner and editor roles; editors cannot delete data or change settings; staff removable in one step | Per-agent ownership of listings |
| 6 | Image storage | All property photos in one storage bucket | Single reliable image store; public read only, write only for admin; no photos stored inside the database | Automatic image cleanup of unused files |
| 7 | Image performance on mobile | Photos shown in a gallery | Resized and compressed versions served by size; lazy loading; dimensions set to avoid layout jumps | Modern formats (WebP/AVIF) generated on upload |
| 8 | Backups and recovery | A copy of the data kept somewhere other than the live database | Nightly automatic export of data and image list; one tested restore; written recovery steps | Weekly off-site copy owned by the client |
| 9 | Security basics | HTTPS everywhere; secrets in environment settings | Secret keys not in code; security headers set; admin routes protected on the server, not only hidden in the page; input checked on every form | Periodic security review; rate limiting on all write routes |
| 10 | Contact forms and spam protection | Enquiry form that sends an email | Bot protection (Cloudflare Turnstile is free); enquiries saved in the database as well as emailed, so none is lost | Enquiry status tracking (new, contacted, closed) |
| 11 | Email delivery | Notification email on each enquiry | Sending from the business domain with proper sender records (SPF, DKIM, DMARC) so mail does not land in spam; failures logged | Auto-reply to the visitor |
| 12 | SEO and search visibility | Page titles and descriptions on key pages | One unique page per property with its own title, description and structured data; sitemap and robots file; clean URLs; Search Console connected | Area and phase landing pages (DHA Phase 5, 6, 7, 8); blog |
| 13 | Analytics | Basic visitor counts | One privacy-friendly analytics tool (Cloudflare Web Analytics is free and cookieless); track enquiry form and WhatsApp clicks as goals | Monthly report to the client |
| 14 | Monitoring and error alerts | Check the site manually | Uptime check with email alert; error log reviewed; alert when the nightly backup fails | Performance dashboard |
| 15 | Admin portal workflow | Add, edit and delete listings | Draft and published status; image upload with preview and reordering; confirmation before delete; sold/rented marking instead of deletion | Bulk import from a spreadsheet; duplicate-listing check |
| 16 | Property data model | One record per property with the standard fields | Keep the fields compatible for migration (ID, title, price, location, images, type, status, category, description, bedrooms, bathrooms, area, building size, features, created date); consistent units and price format; unique ID kept | Extra fields (phase, street, possession status) added without changing existing ones |
| 17 | Privacy, cookies and legal | A simple privacy note | Plain-language privacy page stating what enquiry details are stored and why; no tracking cookies without a notice; contact details of the business | Consent record for marketing messages |
| 18 | Accessibility and browser support | Works on current phones and desktops | Readable text sizes and contrast; labels on form fields; keyboard-usable menus; tested on a mid-range Android phone | Formal accessibility review |

**How to read this table:** the "must improve" column is the Phase 1 and Phase 2 scope. The "optional future" column is not part of the current quotes and is raised only if the client wants it.

**Audit method:** (1) read the repository and deployment settings, (2) review database access rules and storage permissions, (3) run a mobile speed test and an SEO crawl on the live site, (4) send test enquiries and check delivery, (5) record findings in a short list with a severity label (must fix, should fix, nice to have).

## Backend options compared

Every option below has a free plan, and none of the free plans is unlimited. The table shows the limits published by each provider, what can go wrong, and when a paid plan would be needed. Limits change, so each one is re-confirmed on the provider's page before the final quote. Where sources disagreed, the item is marked "verify at staging".

| Option | Free plan (published) | Main risks | When paid is needed | Fit for this site |
| --- | --- | --- | --- | --- |
| **Cloudflare D1 + R2 + Workers** | D1: 5 GB total, 500 MB per database, 5 million row reads and 100,000 row writes per day. R2: 10 GB storage, free download traffic. Workers Free: 100,000 requests per day, 10 ms processing time per request | The 10 ms limit is tight for a server-rendered site; D1 is SQLite, so Postgres-specific features must be rewritten; Next.js runs through the OpenNext adapter and needs a staging test | Workers Paid at about USD 5 per month once traffic or processing time exceeds the free plan; R2 above 10 GB | **Best fit.** Clear terms, no inactivity pause, one dashboard for hosting, database, images and admin access |
| **Neon (Postgres)** | 1 GB per project (20 GB across the account) and 100 compute-hours per month; the database sleeps after 5 minutes without activity | First visit after a quiet period is slower; storage is small; needs separate image storage | Launch plan, which has no monthly minimum and charges for what is used | **Runner-up.** Keeps Postgres, so the data moves with minimal change. Pair with R2 for images |
| **Supabase (current)** | 500 MB database, 1 GB file storage, 2 projects | Free projects pause after a week of inactivity; no automatic backups on Free; file storage is small for photos | Pro plan at USD 25 per month per project for backups and no pausing | **Stay only if** the client wants no change at all; then upgrade to Pro for backups |
| **Firebase (Google)** | Spark plan has Firestore and hosting allowances; Cloud Storage for images needs the Blaze (pay-as-you-go) plan with a billing account | Document database, so property data must be remodelled; image storage needs billing attached (verify at staging); costs are usage-based and harder to predict | Blaze for images; costs depend on usage | Not recommended: remodelling cost and billing uncertainty |
| **Appwrite Cloud** | Free plan with limited projects, storage and bandwidth (pause policy reported differently by sources; verify at staging) | Smaller community; limits and pause rules less clear | Pro plan monthly fee | Possible, but no advantage over the first two |
| **PocketBase (self-hosted)** | Software is free; needs a small server | Someone must patch, back up and monitor the server; a single server is a single point of failure | A virtual server at about USD 5 per month and the time to run it | Not recommended for a non-technical client |
| **MongoDB Atlas** | M0 free cluster, 512 MB storage | No automated backups on free; document model; small storage; connection limits (sources differ; verify) | M10 and above are paid | Not recommended: remodelling and no backups |
| **Other Postgres hosts** (for example Railway, Render) | Mostly trial credits or small free tiers that expire or sleep | Free databases may be deleted or paused; pricing changes | Paid from the start | Not recommended as a free base |

**Notes on reading the table**

- "Free" is a starting point, not a promise. The realistic baseline for a business site is a small paid plan (about USD 5 per month on Cloudflare) so the site never stops because a free allowance is used up.
- The property data is small. Even a few thousand listings with descriptions fit comfortably inside D1's 500 MB database. Photos are the larger item, and they go to R2.
- Switching database type (Postgres to SQLite) is a real task, not a copy and paste. The property fields listed in the brief map one to one, and the migration plan below covers the conversion and the checks.
- Hosting the frontend on Vercel Hobby is not recommended for a commercial site because its terms limit it to non-commercial use. If the site is currently there, that needs to be corrected whichever backend is chosen.

## Recommended stack

| Layer | Recommendation | Cost to start | Realistic cost at growth | Why |
| --- | --- | --- | --- | --- |
| Frontend | Keep Next.js and React; deploy with the OpenNext adapter for Cloudflare | USD 0 | Included in hosting | No rebuild of the design; the adapter replaces the deprecated next-on-pages tool |
| Hosting | Cloudflare Workers | USD 0 | About USD 5 per month (Workers Paid) | Free plan limits each request to 10 ms of processing, so paid is the safe baseline |
| Database | Cloudflare D1 (SQLite) with a tool for versioned schema changes | USD 0 | Usually still USD 0 at this size | Large free allowance; point-in-time recovery (Time Travel) is built in |
| Authentication | Cloudflare Access (email one-time code or Google) in front of the admin portal, plus role checks inside the app | USD 0 (free up to 50 users) | USD 0 | Login is enforced before any admin page loads |
| Image storage | Cloudflare R2 with resized copies served for mobile | USD 0 up to 10 GB | Cents per GB above 10 GB; no download charges | Free download traffic suits a photo-heavy site |
| Email and contact | Resend for sending from the business domain; Cloudflare Turnstile against bots; enquiries also saved in the database | USD 0 (Resend free: 100 emails per day, 3,000 per month) | Resend Pro at USD 20 per month (50,000 emails) only if volume exceeds the free limits | Enquiries are never lost if an email fails |
| Backups | Nightly scheduled export of the database to R2, plus D1 Time Travel; monthly copy handed to the client | USD 0 | USD 0 | Two independent recovery routes |
| Analytics | Cloudflare Web Analytics, plus Google Search Console | USD 0 | USD 0 | Cookieless, so no consent banner needed for analytics |
| Admin security | Access login, owner and editor roles, activity log of changes, no shared password, bot protection on the login and forms | USD 0 | USD 0 | Covers the main ways a small site is compromised |
| Uptime monitoring | A free external uptime checker with email alerts | USD 0 | USD 0 | Problems are noticed before visitors report them |

**Total monthly running cost:** USD 0 on the free plans for a short period; plan on **about USD 5 per month (roughly PKR 1,400)** as the steady baseline. The client's domain name renewal is separate and unchanged. According to Cloudflare community reports, signing up for the free Access plan (up to 50 users) asks for a payment card and consent to charges beyond its free allowance, so the team stays under 50 users and billing alerts are switched on.

**Alternative if the client wants to keep Postgres:** Neon for the database and R2 for images, with the same hosting, login, email, backup and analytics choices. This keeps SQL closer to the current setup but adds a database that sleeps when idle on the free plan.

**What is deliberately not recommended:** a custom-built login system, self-hosted servers, and stacking several different providers where one covers the need. Fewer moving parts means fewer things to monitor and pay for.

**Conditions attached to this recommendation**

1. The real site must run correctly on Cloudflare in a staging test (pages, images, admin login, forms) before any switch-over.
2. Row counts and image counts must match exactly between the old and new systems (see the migration plan).
3. If the staging test shows a blocking problem, the fallback is Neon plus R2 with hosting on Cloudflare or another host whose terms allow commercial use.

## Safe migration plan

Principle: the live site is never touched until the new system has passed every check. The old system stays untouched and ready for rollback for at least 14 days after launch.

### Step 1. Export and backup

- Export the full Supabase database (all tables, including enquiries and admin users) and keep two copies: one with the developer, one with the client.
- Download every image file from Supabase Storage and record the file list with sizes.
- Record the current row counts per table and the number of images. These numbers are the baseline for later checks.
- Save the current environment settings and domain records (DNS) in a private note.

### Step 2. Data mapping

The property record keeps the same fields so that nothing changes for the client:

| Field | Existing (Postgres) | New (D1/SQLite) | Note |
| --- | --- | --- | --- |
| Property ID | UUID or integer | Same value stored as text or integer | Keep the original ID so existing links and images still match |
| Title, Description | text | text | Copied as is |
| Price | numeric | integer (PKR, whole rupees) | Confirm no decimals are in use |
| Location, Type, Status, Category | text or enum | text with allowed-value checks | Same values |
| Bedrooms, Bathrooms | integer | integer |  |
| Area, Building size | numeric with unit | numeric plus a unit column | Confirm the unit (sq yd, sq ft) is consistent |
| Features | array or JSON | JSON text | Checked after copy |
| Images | storage paths or URLs | list of R2 keys | Rewritten after image copy |
| Created date | timestamp | ISO date text (UTC) | Time zone preserved |

### Step 3. Image migration

- Copy images to R2 keeping the same folder and file names where possible.
- Generate resized copies for mobile and gallery use.
- Update the image references in the new database only after the copy is verified file by file (count and size).
- Keep the old Supabase storage in place until the end of the rollback period.

### Step 4. Staging tests

A private staging copy of the new site runs on a temporary address. Tests:

1. Home page, listing pages, property pages and search/filter behave like the live site.
2. Every property shows the right images, price and details (spot check of at least 20 properties, plus all properties with unusual data).
3. Enquiry form saves to the database and sends an email to the business address.
4. Page speed and mobile layout checked on a mid-range Android phone.
5. The site's behaviour under the free plan's processing limit is measured; this decides if the Workers Paid plan is needed from day one.

### Step 5. Admin portal migration

- Move the admin pages to the new database and place them behind Cloudflare Access.
- Create the client's owner account and any staff editor accounts; remove old shared logins.
- The client and the developer test add, edit, mark sold, upload images and delete on staging.

### Step 6. No-data-loss checks

| Check | Pass condition |
| --- | --- |
| Row counts per table | Equal to the baseline recorded in Step 1 |
| Property IDs | Every old ID exists in the new database |
| Field-level sample | 50 random properties compared field by field, all match |
| Image count | Every image in the old storage exists in R2 with the same size |
| Broken links | A crawl of all property pages finds no missing images or 404s |
| Admin test | Owner can create, edit and mark a listing sold; editor cannot delete |

### Step 7. Rollback plan

- The old site and database are unchanged until sign-off.
- Switch-over is a DNS change; going back means pointing DNS to the old site (minutes, subject to DNS caching).
- If listings are added during the cut-over window, they are re-entered or re-exported before the final switch. To avoid this, a short content freeze (a few hours, agreed with the client) is used.

### Step 8. Launch and monitoring

- Launch at a quiet hour agreed with the client, after the content freeze and a final data sync.
- First 48 hours: check enquiry delivery, uptime alerts and error logs twice a day.
- First 14 days: daily glance at errors and analytics; the old system stays available.
- After 14 days with no issues: archive the old system, keep the final export, and hand the client the recovery notes.

**Typical duration for migration only:** 3 to 5 working days of effort, spread over about 1 to 2 weeks to allow client testing and sign-off. This is the estimate behind the PKR 25,000 migration-only price and assumes a clean data set and the Next.js site working on Cloudflare in staging.

## AI roadmap

Principle: AI is added only where it solves a real, observed problem for DHA Karachi Villas, mainly enquiries that arrive outside office hours and follow-ups that get forgotten. Several useful items below need no AI at all (simple rules and alerts), and they are marked that way.

**Stage labels:** *AI stage 1* is delivered in delivery Phase 3 (chatbot and lead management). *AI stage 2* is a later extension, delivered with or after Phase 4. *Future* means worth reviewing once real data exists.

### A. What each feature solves

| # | Feature | Business problem solved | Who uses it | Expected value |
| --- | --- | --- | --- | --- |
| 1 | Website assistant (chatbot) | Visitors leave when nobody answers at night or on weekends | Website visitors; team reads the results | Fewer unanswered enquiries; common questions handled instantly |
| 2 | Lead qualification | Staff spend time on enquiries that lack basic details | Team | Each lead arrives with area, budget, property type, timeline and contact |
| 3 | Property recommendation | Visitors cannot find a matching villa in a large list | Visitors | Shortlist from real listings based on their needs |
| 4 | WhatsApp enquiry assistant | Many Pakistani buyers prefer WhatsApp over forms | Visitors; team | Same answers as the web assistant on the channel clients already use |
| 5 | Follow-up reminders | Leads are forgotten after the first reply | Team | Reminder list of who to contact today (rules-based, no AI needed) |
| 6 | Agent dashboard and lead summaries | Reading long chat threads wastes time | Team | One-paragraph summary and contact details per lead |
| 7 | Property description assistance | Writing consistent descriptions for each listing is slow | Admin staff | Draft descriptions that staff review and edit before publishing |
| 8 | Image and SEO content assistance | Missing image descriptions and page titles hurt search visibility | Admin staff | Suggested image alt text, titles and meta descriptions, reviewed by staff |
| 9 | Market enquiry insights | The team cannot see which areas and budgets visitors ask about | Owner | Monthly view of popular areas, budgets and property types |
| 10 | Owner and tenant enquiry categorisation | Sale, purchase, rent-out, rent-in and valuation enquiries are mixed together | Team | Each enquiry tagged and sent to the right person |
| 11 | Viewing and appointment coordination | Back-and-forth messages to fix a viewing time | Visitors; team | Viewing requests captured with preferred times; calendar links later |
| 12 | Reporting dashboard | The owner has no single view of enquiries and results | Owner | Weekly counts: enquiries, sources, response times, viewings |
| 13 | Missed enquiry alerts | An enquiry sits unanswered for hours | Team | Alert to the team if no reply within an agreed time (rules-based, no AI needed) |
| 14 | Lead prioritisation | All leads look equally urgent | Team | Hot, warm, cold label, starting with simple rules |
| 15 | Knowledge base assistant | Staff and the chatbot give different answers about policies, process, documents | Team; chatbot | One approved set of answers that the assistant is limited to |
| 16 | Calling agent (AI receptionist) | Calls missed after hours or while staff are busy | Callers; team | Calls answered 24/7 in English, summaries and alerts sent to the team |

### B. Effort, cost category, privacy and timing

| # | Feature | Setup complexity | Monthly cost category | Privacy and security notes | Stage |
| --- | --- | --- | --- | --- | --- |
| 1 | Website assistant | Medium | Low (usage cap) | Show a notice that it is AI; do not ask for ID numbers or payment details | AI stage 1 |
| 2 | Lead qualification | Low (part of #1) | Low | Store only what the visitor typed; retention period agreed | AI stage 1 |
| 3 | Property recommendation | Medium | Low | Uses public listing data only | AI stage 1 (simple version) |
| 4 | WhatsApp assistant | Medium to high: Meta business verification, message templates | Medium: provider usage plus WhatsApp message fees | Customer phone numbers are personal data; opt-in wording needed | AI stage 2 |
| 5 | Follow-up reminders | Low | None to low | Internal only | AI stage 1 |
| 6 | Dashboard and summaries | Medium | Low | Role-based access; staff-only | AI stage 1 (basic) |
| 7 | Description assistance | Low | Low | Admin-only; human review before publishing | AI stage 1 |
| 8 | Image and SEO assistance | Low | Low | Public content only | AI stage 2 |
| 9 | Market insights | Medium | Low | Aggregated, no individual names in reports | Future (needs several months of data) |
| 10 | Enquiry categorisation | Low | Low | Same as #2 | AI stage 1 |
| 11 | Viewing coordination | Medium | Low | Calendar access limited to what is needed | Request capture in stage 1; calendar sync in AI stage 2 |
| 12 | Reporting dashboard | Medium | None to low | Staff-only; no raw chat text unless needed | AI stage 2 (basic counts earlier) |
| 13 | Missed enquiry alerts | Low | None | Internal only | AI stage 1 |
| 14 | Lead prioritisation | Low (rules) to high (learning) | Low | Avoid automated decisions that exclude people; staff decide | AI stage 2 (rules only) |
| 15 | Knowledge base assistant | Medium | Low | Approved content only; reviewed regularly | AI stage 1 (foundation of #1) |
| 16 | Calling agent | High: phone number, voice quality tuning, hand-off rules, testing | High: charged per minute of use | Calls may be recorded; disclose AI and recording at the start; no data protection law is enacted in Pakistan yet (a bill is in draft), so get local legal advice | Future (delivery Phase 4), after a feasibility test |

### C. Minimum-cost AI stack

- **Where it runs:** inside the same Cloudflare project as the website, so no separate automation subscription is needed at the start. Third-party automation tools can be added later if the team wants to build its own flows.
- **Language model:** a small, low-cost model through a provider API. As listed on the provider's pricing page on the research date, small models cost about USD 0.10 per million input tokens and USD 0.50 per million output tokens; confirm the current price at build time. At these rates one chat turn costs roughly USD 0.0003, so even 10,000 turns in a month is about USD 3 (about PKR 840). Cloudflare Workers AI also offers a free daily allowance (10,000 neurons per day) that is suitable for testing.
- **Use paid API terms for customer data:** free model tiers can allow the provider to use content for training (Google's free Gemini tier says so), so they are not used for real customer conversations.
- **Knowledge base:** the approved information (area guides, process, documents needed, fees explained by the business) stored as text in the database and retrieved for each answer. The assistant is told to answer only from it and to hand over to a person otherwise.
- **Alerts:** email first (free within the Resend allowance); WhatsApp or SMS alerts only when the team wants them.
- **WhatsApp:** the direct WhatsApp Cloud API avoids a monthly provider fee, though a business solution provider is optional if the team wants a ready-made inbox. Meta moved to per-message billing on 1 July 2025; its pricing page states that free-form replies inside the 24-hour customer window are free. One Pakistani news report (September 2026) says Pakistan fees start on 11 October 2026 with 1,000 free service conversations per number per month; this was not confirmed on Meta's page and must be checked on Meta's rate card before the WhatsApp phase is quoted.

### D. What can be low cost and what cannot be free

| Can be low cost | Cannot realistically be free |
| --- | --- |
| Website chatbot text answers (cents per hundred chats) | Ongoing monitoring, tuning and updating of answers (this is the monthly service) |
| Description and SEO drafting | A phone line and any voice processing |
| Alerts and reminders by email | WhatsApp message fees where Meta charges them |
| Dashboards on the existing database | Staff time to review AI drafts and handle hand-offs |
| Testing with free allowances | Production use with customer data on a paid, privacy-appropriate plan |

### E. Why the calling agent costs more than a website chatbot

A chat answer is a few lines of text processed once. A phone call is a live conversation in which several paid services run at the same time for every second of the call: the phone line (telephony), speech-to-text, the language model, text-to-speech, and the voice platform that connects them. Each is charged by the minute or by volume, so cost grows with call length, not just with the number of calls. Published figures for voice platforms: Vapi's platform fee is USD 0.05 per minute, and its pricing page estimates about USD 0.08 to 0.13 per minute in total before the phone line (phone line charges come on top, for example USD 0.008 to 0.014 per minute through Twilio); Retell lists USD 0.07 to 0.31 per minute depending on model and voice. Other all-in estimates found in earlier research reach USD 0.33 per minute, so this plan uses USD 0.08 to 0.33 per minute as the planning range. At about PKR 280 per USD that is roughly PKR 22 to 92 per minute, compared with under one rupee for a chat turn. (Call minutes are used here for internal planning only and are deliberately left out of the client document.)

Two further reasons: voice needs more tuning and testing (accents, mixed Urdu and English, noisy lines, interruptions), and a phone number must be rented and configured.

**Feasibility gate:** one voice-platform forum post says outbound calling from Pakistan numbers is not supported, and Twilio's regulatory guide does not list Pakistan, Retell's pricing page lists no Pakistani phone-number option (it does allow custom SIP lines), and another voice platform states that it does not offer Pakistani numbers directly. The calling agent therefore starts with a short feasibility test (a working inbound number reachable from Karachi mobiles, call quality, cost per call) before it is priced as a firm phase. Urdu is added only after English calls are tested properly.

**Calling-agent safeguards:** answers only from the approved knowledge base; hands over to a human for complaints, legal or ownership disputes, payment questions, price negotiation, anything unusual or uncertain; discloses that it is an AI assistant and that the call may be recorded; sends the team a summary and an alert for every new enquiry or important query.

## Phased delivery plan

The work is split into four phases. Each phase is useful on its own, so the client can stop after any phase. Timelines are working estimates from the start date of each phase and include client testing time; they assume feedback within two working days.

### Phase 1. Secure foundation (backend migration)

| Item | Detail |
| --- | --- |
| Objectives | Move data and images to the new platform without loss; replace the admin login with proper authentication and roles; set up automatic backups; keep the site stable |
| Deliverables | New database and image storage; admin behind Cloudflare Access with owner and editor roles; nightly backup and one tested restore; uptime alert; written recovery notes |
| Dependencies | Access to the Supabase project, the code repository and the domain settings; client's list of who needs admin access; a short content freeze at switch-over |
| Risks | Next.js behaviour on Cloudflare differs from the current host (mitigated by the staging test); data type differences between Postgres and SQLite (mitigated by field checks); DNS caching delays a rollback by minutes |
| Timeline | About 1 to 2 weeks |
| Client approval points | (1) Approve the plan and the freeze window. (2) Review the staging copy. (3) Sign off the data checks. (4) Approve launch. (5) Close-out after 14 days |
| Price | PKR 25,000 (migration only) |

### Phase 2. Full website upgrade

| Item | Detail |
| --- | --- |
| Objectives | Improve speed, mobile experience, search visibility and the day-to-day admin workflow |
| Deliverables | Refreshed design where agreed; image optimisation; unique page titles, descriptions and structured data for every property; sitemap; area pages; privacy page; analytics with enquiry and WhatsApp click tracking; admin improvements (draft and published, sold marking, image reordering, bulk upload); content refinement |
| Dependencies | Phase 1 complete; client's approved text, photos and area information; Search Console access |
| Risks | Content arrives late; design preferences change mid-way (limited to an agreed number of revision rounds); SEO results take weeks to appear and cannot be promised |
| Timeline | About 3 to 5 weeks |
| Client approval points | (1) Approve design direction and page list. (2) Review content. (3) Review staging. (4) Approve launch |
| Price | PKR 75,000 for Phases 1 and 2 together, so Phase 2 on its own is PKR 50,000 beyond Phase 1 |

### Phase 3. AI chatbot and lead management

| Item | Detail |
| --- | --- |
| Objectives | Answer common questions and capture qualified enquiries around the clock; give the team one place to see and follow up leads |
| Deliverables | Website assistant limited to approved information; lead capture and qualification; enquiry categorisation; lead list with summaries and status; follow-up reminders; missed-enquiry alerts; basic reporting; usage cap and monthly review |
| Dependencies | Phase 1 (database and login); client-approved answers and policies; agreed hand-off contacts and response targets |
| Risks | Wrong or unapproved answers (mitigated by restricting to the knowledge base and testing on a question list); usage above the cap (mitigated by a hard monthly limit); staff must actually use the lead list |
| Timeline | About 3 to 4 weeks, then a 30-day monitoring period |
| Client approval points | (1) Approve the knowledge base and the tone. (2) Test the assistant with the team. (3) Approve launch and the monthly cap |
| Price | PKR 50,000 setup, PKR 20,000 to 25,000 per month for monitoring, improvements and optimisation, plus provider usage under an approved cap of about PKR 3,000 to 10,000 per month |

### Phase 4. Calling agent and advanced automation

| Item | Detail |
| --- | --- |
| Objectives | Answer calls in English 24/7 with summaries, appointment requests and alerts, handing off sensitive cases to a person; add automation such as the WhatsApp assistant and viewing coordination where useful |
| Deliverables | Feasibility test result; phone number set-up; approved call script and knowledge; call summaries and alerts; appointment requests; hand-off rules; reporting; Urdu only after English is tested properly |
| Dependencies | Phase 3 knowledge base and lead system; a phone number that works from Karachi; legal advice on recording and disclosure; Meta verification if WhatsApp is included |
| Risks | Phone line availability for Pakistan (the first thing to test); call quality and accents; running cost grows with use; the quoted setup range may need to be revised after the feasibility test |
| Timeline | 1 to 2 weeks feasibility, then about 3 to 4 weeks if it proceeds |
| Client approval points | (1) Approve the feasibility result and the revised quote. (2) Approve the script and hand-off rules. (3) Pilot with limited hours. (4) Approve full launch and the usage cap |
| Price | PKR 35,000 to 50,000 setup (indicative, to be confirmed after the feasibility test) plus running cost based on actual usage |

### Roadmap at a glance

| Phase | Starts after | Approx. duration | Can the client stop here? |
| --- | --- | --- | --- |
| 1. Secure foundation | Client approval | 1 to 2 weeks | Yes: the site is safer and backed up |
| 2. Full website upgrade | Phase 1 sign-off | 3 to 5 weeks | Yes: the site is faster and better presented |
| 3. AI chatbot and lead management | Phase 2 sign-off (or Phase 1 if the client chooses) | 3 to 4 weeks plus monitoring | Yes: the chatbot can be paused or stopped at month-end |
| 4. Calling agent and automation | Phase 3 sign-off and a feasibility result | 4 to 6 weeks | Yes: optional |

Total if all four phases are approved in sequence: roughly 3 to 4 months, with decision gates between phases.

## Karachi pricing cross-check

**How reliable is this comparison?** Pakistan has no official price survey for custom web work. The ranges below come from pages published by local agencies, freelancers and a WhatsApp provider in 2025 to 2026. They are marketing pages, so they show what is advertised, not what is always paid. Use them as a rough guide, not as proof. Conversions use about PKR 280 per USD.

| Proposed item | Proposed price | About USD | What published pages show | Assessment |
| --- | --- | --- | --- | --- |
| Migration only (Phase 1) | PKR 25,000 | 89 | No direct price for a database and image migration. Custom software starts around PKR 80,000 on one agency page. Published hourly rates run from about PKR 1,500 to 8,000 | **Below market.** My estimate is 3 to 5 working days (24 to 40 hours); at the lowest published hourly rate (PKR 1,500) that would be PKR 36,000 to 60,000. It is a relationship price and works only with a fixed scope |
| Full upgrade including migration (Phases 1 and 2) | PKR 75,000 | 268 | Simple business sites: about PKR 30,000 to 80,000 on one agency page, PKR 70,000 to 300,000 on another. Corporate sites: PKR 60,000 to 120,000. Booking-style sites: PKR 60,000 to 150,000. Custom web applications: from about PKR 300,000 | **Within the lower part of the corporate range and well below custom-application prices.** Reasonable for a client relationship if the scope and number of revision rounds are fixed in writing |
| AI chatbot setup (Phase 3) | PKR 50,000 | 179 | Marketplace gigs from Pakistani sellers start near USD 50. One international agency guide puts a WhatsApp bot at USD 1,000 to 3,500 setup | **Low to mid.** Far below international agency prices and above marketplace template gigs. Fair for a bot tied to the client's own listings and approved answers |
| Chatbot monthly service | PKR 20,000 to 25,000 | 71 to 89 | A local blog quotes PKR 5,000 to 15,000 per month for chatbot tools; a Pakistani WhatsApp provider lists platform fees from about PKR 12,500 to 14,000 per month before Meta's fees; the same international guide lists USD 30 to 100 per month | **Above tool-only prices, within range for a managed service.** Justified only if the monthly work is clearly described: monitoring, answer updates, conversation review, monthly report |
| AI provider usage cap | PKR 3,000 to 10,000 per month | 11 to 36 | Language model cost is tiny: about PKR 840 for 10,000 chat turns (see AI roadmap) | **Comfortable.** Most of this cap is headroom; it matters mainly if WhatsApp message fees are added |
| Calling agent setup (Phase 4) | PKR 35,000 to 50,000 | 125 to 179 | One Karachi-based seller lists a calling-agent setup from USD 5,000; other Pakistani sellers list "contact for pricing" | **Well below listed prices.** Workable only for a narrow scope (English, one inbound number, approved answers). Running cost is separate and grows with use |

### Points to protect the arrangement

- **No double counting:** PKR 75,000 already contains the PKR 25,000 migration. A client who starts with migration and later adds the upgrade pays PKR 50,000 more, not PKR 75,000 more. State this in writing.
- **Fix the scope:** page count, number of design revision rounds (for example two), what is included in content work, and a simple hourly or per-task rate for extra requests.
- **Say that these are relationship prices:** a short line in the client document that the prices reflect the existing relationship avoids the client later comparing them with a full market quote.
- **Price validity:** quote valid for 30 days, since exchange rates, plan limits and message fees can change.
- **Phase 4 price:** keep the PKR 35,000 to 50,000 figure as "indicative" until the feasibility test shows which phone route works from Karachi, and be ready to revise it. Running cost is billed separately at actual use.
- **Ongoing cost to be visible:** with Phase 3 the client's monthly cost is the service fee plus the usage cap, about PKR 23,000 to 35,000 per month, or PKR 276,000 to 420,000 per year. The client should see that total before approving, with the freedom to pause or stop the monthly service with 30 days' notice.

**Conclusion:** the proposed figures are client-friendly and defensible. The migration-only and calling-agent prices are the ones with the least margin; the other prices are inside local ranges.

## Risk and cost summary

### Cost summary by phase

| Phase | One-time fee to Hamza | Platform running cost (USD) | Service fee | Notes |
| --- | --- | --- | --- | --- |
| 1. Secure foundation | PKR 25,000 | USD 0 to 5 per month (about PKR 0 to 1,400) | None | Cloudflare paid plan only if the staging test or traffic needs it |
| 2. Full website upgrade | PKR 75,000 total with Phase 1 (PKR 50,000 beyond Phase 1) | Same as Phase 1 | None | Domain renewal unchanged |
| 3. AI chatbot and lead management | PKR 50,000 | Included above, plus AI provider usage under a cap of PKR 3,000 to 10,000 per month | PKR 20,000 to 25,000 per month | WhatsApp channel adds Meta message fees if used |
| 4. Calling agent and automation | PKR 35,000 to 50,000 (indicative) | Phone line and voice usage, billed at actual use | To be agreed after the pilot | Quote confirmed after the feasibility test |

**Example totals (excluding domain renewal and Phase 4):**

- Phase 1 only: PKR 25,000 one-time, then about PKR 0 to 1,400 per month.
- Phases 1 and 2: PKR 75,000 one-time, then about PKR 0 to 1,400 per month.
- Phases 1 to 3: PKR 125,000 one-time, then about PKR 23,000 to 36,000 per month (service fee, usage cap and platform).

### Risk register

| # | Risk | Likelihood | Impact | What reduces it |
| --- | --- | --- | --- | --- |
| 1 | Data lost or altered during migration | Low | High | Full export, row and image counts, field-level checks, old system kept for 14 days |
| 2 | Next.js site does not behave correctly on Cloudflare | Medium | Medium | Staging test first; fallback to Neon plus R2 with an acceptable host |
| 3 | Free-plan limits reached (processing time, requests) | Medium | Low | Plan on the USD 5 per month paid plan; usage alerts |
| 4 | Downtime at switch-over | Low | Medium | Switch at a quiet hour; DNS rollback ready; content freeze |
| 5 | Admin account compromised | Low | High | Access login with one-time codes, owner and editor roles, change log, removal of old shared logins |
| 6 | Enquiries lost (email failure or spam filtering) | Medium | High | Enquiries saved in the database as well as emailed; sender records configured; missed-enquiry alerts |
| 7 | Chatbot gives a wrong or unapproved answer | Medium | Medium | Answers limited to the approved knowledge base; pre-launch question test; hand-off to staff; monthly conversation review |
| 8 | AI or WhatsApp costs rise above plan | Low to medium | Medium | Hard monthly usage cap; alert at 80 percent; confirm Meta's rate card before the WhatsApp phase |
| 9 | Personal data of enquirers mishandled | Low | High | Store only what is needed; set a retention period; staff-only access; privacy page; use paid API terms rather than free tiers that may train on data; take local legal advice on recording calls |
| 10 | Calling agent not workable with a Pakistani number | Medium | Medium | Feasibility test before a firm quote; Phase 4 optional |
| 11 | Provider changes prices or limits | Medium | Low to medium | Re-check each provider's page before each phase; backups and exports allow a move |
| 12 | Dependence on one developer | Medium | Medium | Written recovery notes; client owns all accounts; monthly backup copy handed to the client |
| 13 | Scope grows beyond the fixed price | Medium | Medium | Written scope, limited revision rounds, a stated rate for extra work |

### Items that must be verified before final quotes

1. Meta's current WhatsApp rate card for Pakistan (sources disagree on whether service replies become chargeable).
2. Phone number route for the calling agent (inbound number reachable from Karachi mobiles).
3. Staging result of the real site on Cloudflare, including image loading and admin login.
4. Current free-plan limits on each provider's pricing page on the day of the quote.
5. Hosting terms of the current host (commercial use) and the current Supabase plan.

## Client approval document

*This section is written for the client and can be copied into a separate document. It is non-technical by design. Replace the bracketed items before sending.*

---

### DHA Karachi Villas: Website Growth Plan

Prepared for: \[Client name\]  |  Prepared by: Hamza  |  Date: \[date\]

**Where we are today**

The website we built a year ago was the right solution for your business at that stage. It launched on a sensible budget and has worked well for a full year. Since then, your business has grown and the technology around websites has moved forward. This plan is about making sure the site keeps pace with that growth in speed, security and long-term reliability. It is a normal next step, not a correction.

**What we propose**

The work is divided into four phases. You can choose only the phases you need, and each phase is useful on its own.

| Phase | What it does for your business | Investment | Typical time |
| --- | --- | --- | --- |
| 1. Secure foundation | Moves your property data and photos to a more robust home, adds a safer login for your team, and sets up automatic backups so your data is protected against loss | PKR 25,000 | 1 to 2 weeks |
| 2. Full website upgrade | Includes Phase 1, plus a faster and cleaner website, better visibility on Google, refined content, visitor statistics, and an easier way for your team to manage listings | PKR 75,000 in total (this already includes Phase 1) | About 4 to 7 weeks in total |
| 3. AI assistant and enquiry management | A website assistant that answers common questions at any hour, collects the details of serious buyers and sellers, and gives your team one tidy list of enquiries and reminders to follow up | PKR 50,000 setup, then PKR 20,000 to 25,000 per month for monitoring, improvements and monthly reports | 3 to 4 weeks, then a month of close monitoring |
| 4. Calling assistant and further automation (future) | An English-speaking receptionist for phone calls, available around the clock, which passes anything sensitive or unusual to your team | PKR 35,000 to 50,000 setup (indicative, confirmed after a short test) | About 4 to 6 weeks |

**Your property listings stay exactly as they are.** Every property, with its title, price, location, photos, type, status, category, description, bedrooms, bathrooms, area, building size, features and date added, moves across unchanged. We check every record before anything goes live, and your current site stays available until you are fully satisfied.

**About the AI assistant**

AI is optional. It is introduced only where it solves a real problem, for example an enquiry arriving at night or a follow-up that gets forgotten in a busy week. It answers only from information that you approve, it tells visitors that it is an automated assistant, and it passes anything it is unsure about to your team. The final decision on every matter always stays with you and your team. What the AI adds is round-the-clock assistance, so that important enquiries and follow-ups are less likely to be missed.

**Keeping costs low and clear**

- The platform we propose charges very little for a site of your size. Expect up to about PKR 1,400 per month, and in the early period it may be nothing. The accounts are opened in your business's name.
- For Phase 3, the AI provider's usage is kept within a monthly limit that you approve, initially around PKR 3,000 to 10,000. We tell you if usage is approaching the limit.
- For Phase 4, running costs depend on how much the assistant is used. We agree on a limit with you before it starts.
- The monthly service in Phase 3 can be paused or stopped with 30 days' notice.
- These prices reflect our existing working relationship and are valid for 30 days from the date above.

**What we need from you**

- Your decision on which phases to go ahead with.
- A short list of team members who need access to manage listings.
- A suitable quiet time for the switch-over, which takes only a few hours.
- For Phase 3: your approved answers to common questions, such as the buying process, documents required and viewing arrangements.

**Your approval**

| Phase | Approved (tick one) | Date |
| --- | --- | --- |
| 1. Secure foundation (PKR 25,000) | Yes / Not now |  |
| 2. Full website upgrade (PKR 75,000 including Phase 1) | Yes / Not now |  |
| 3. AI assistant and enquiry management | Yes / Not now |  |
| 4. Calling assistant (future) | Interested / Not now |  |

Name: \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_    Signature: \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_    Date: \_\_\_\_\_\_\_\_\_\_\_\_

Thank you for your trust over the past year. We look forward to continuing the work together.

---

## Assumptions and questions to confirm

### Assumptions made in this report

1. The current site is a Next.js app using Supabase for the database, login and image storage, and I have not opened the live site or code in this research. The audit checklist items are checks to run, not findings.
2. The property data is small (thousands of records at most) and photos are the main storage need.
3. Exchange rate of about PKR 280 per USD (the State Bank rate was about PKR 278.6 on 20 May 2026). Rupee amounts for dollar prices move with the rate.
4. Provider free-plan limits are those published on the provider pages when read on 8 November 2026. They can change.
5. Prices in the client document are Hamza's proposed figures; the market comparison does not change them.
6. Business accounts (hosting, email, domain, analytics) are opened in the client's name so that the client owns them.
7. The client's main enquiry channels are the website form, phone and WhatsApp.
8. Calling-agent language starts with English only. Urdu is added after English is tested properly.

### Questions to confirm before implementation

**About the current site**

1. Where is the site hosted today (Vercel or elsewhere), and on which plan? If Vercel Hobby, this must change whichever option is chosen.
2. Which Supabase plan is in use, and is there any backup today?
3. How many properties, images and enquiries exist now, and how many new listings per month?
4. Does the admin portal use Supabase login, a shared password, or something else? How many people use it?
5. Are there any other tables or features (users, saved searches, favourites) besides properties and enquiries?
6. Are prices stored as whole rupees, and are area and building size in a single unit (for example square yards)?
7. Who owns the domain and the existing accounts, and who can change DNS settings?

**About the business**

8. Which phases does the client want to start with, and is there a preferred start date?
9. How many enquiries per month arrive now, and how many come after hours? This sizes the chatbot and the usage cap.
10. Who will receive enquiry alerts and by what channel (email, WhatsApp, both), and what response time is expected?
11. Is the client willing to approve a set of answers (buying process, documents, fees explained, viewing rules) for the assistant?
12. Is a short content freeze (a few hours) acceptable at switch-over, and at what time?

**About AI, WhatsApp and calling**

13. Does the client already have a WhatsApp Business number, and is Meta business verification in place?
14. Should the WhatsApp assistant be in Phase 3 or deferred to Phase 4?
15. Should calls be recorded? If yes, take local legal advice on disclosure and storage before launch.
16. Which existing phone number should callers use for the calling agent, and can it be forwarded to a new number?
17. How long should enquiry details and chat history be kept?

**About commercial terms**

18. Who pays platform charges (the client directly, or billed by Hamza), and from which date?
19. Number of design revision rounds in Phase 2 and the rate for extra work.
20. Minimum term and notice period for the monthly service (the plan assumes 30 days' notice and no minimum term).
21. Quote validity (the plan assumes 30 days).

## Sources

Sources are grouped by how well they were checked. Nothing here is final until re-checked on the day of the quote.

### A. Official pages opened and read on 8 November 2026

- Cloudflare D1 pricing: https://developers.cloudflare.com/d1/platform/pricing/ (free reads, writes, 5 GB total)
- Cloudflare R2 pricing: https://developers.cloudflare.com/r2/pricing/ (10 GB free, free egress, USD 0.015 per GB-month)
- Cloudflare Workers pricing: https://developers.cloudflare.com/workers/platform/pricing/ (free 100,000 requests per day and 10 ms CPU; paid minimum USD 5)
- Neon pricing: https://neon.com/pricing (1 GB per project, 5-minute idle sleep, usage-based Launch plan)
- Supabase pricing: https://supabase.com/pricing (500 MB, 1 GB files, pause after 1 week, no free backups, Pro from USD 25)
- Resend pricing: https://resend.com/pricing (100 per day, 3,000 per month free; Pro USD 20)
- Vercel pricing: https://vercel.com/pricing (Hobby is for personal, non-commercial use)
- Meta WhatsApp pricing: https://developers.facebook.com/docs/whatsapp/pricing/ (per-message billing from 1 July 2025; service replies in the 24-hour window free; no 2026 Pakistan rate change listed)
- Vapi pricing: https://vapi.ai/pricing (platform fee USD 0.05 per minute; page estimate USD 0.08 to 0.13 per minute before phone line)
- Retell pricing: https://www.retellai.com/pricing (USD 0.07 to 0.31 per minute; listed phone countries do not include Pakistan)

### B. Found through search results only (page text not fully opened)

- Cloudflare Access free plan, up to 50 users: https://www.cloudflare.com/sase/products/access/ and https://www.cloudflare.com/plans/sase-zero-trust (the Zero Trust services page I opened did not state the limit). Sign-up billing consent: Cloudflare Community thread https://community.cloudflare.com/t/zero-trust-free-checkout-overage-consent-and-a-strict-0-spending-cap/976954
- Web development price ranges in Pakistan (agency and freelancer marketing pages, indicative only): https://aamax.co/blog/web-development-charges-in-pakistan , https://aamax.co/blog/freelance-web-development-rates-pakistan-2026 , https://softvirtue.com/blog/2 , Digital Brain Codes post on LinkedIn https://pk.linkedin.com/in/ar-siddiqui
- Chatbot and WhatsApp prices: https://pakish.net/blog/ai-powered-chatbots-for-pakistani-real-estate-agencies-a-practical-roi-guide , WeTarseel WhatsApp pricing for Pakistan https://wetarseel.ai/whatsapp-api-pricing-in-pakistan/ (provider's own page, says service messages are free and lists platform fees), international guide https://achiya-automation.com/en/blog/whatsapp-bot-pricing-guide-2026/
- Calling agent: Karachi seller listing https://contra.com/s/3ZqPlsW6-ai-agents ; Pakistani numbers not offered directly by https://autocalls.ai/country/pakistan
- ProPakistani report (September 2026) that Pakistan WhatsApp fees change on 11 October 2026: the page could not be opened and only a search snippet was seen. It is **not confirmed** and conflicts with Meta's page.

### C. Earlier-stage research to re-check at build time

These were read earlier in the research. Their links were not re-opened in the final pass, so each is to be re-checked on the official site before the quote: Cloudflare Workers AI free allowance and D1 Time Travel documentation; Cloudflare Web Analytics and Turnstile; Firebase, Appwrite, MongoDB Atlas and PocketBase pricing and documentation; Google Gemini free-tier data terms; OpenAI model pricing; Pakistan's draft Personal Data Protection Bill status; State Bank of Pakistan exchange rate (about PKR 278.6 per USD on 20 May 2026).

### Items where sources disagreed

- Appwrite free-plan pause policy; Firebase Cloud Storage on the free plan; Workers script size limit; MongoDB Atlas free connection limits; Vapi all-in cost per minute (page estimate USD 0.08 to 0.13 versus higher estimates elsewhere); whether Meta charges for service replies in Pakistan.
