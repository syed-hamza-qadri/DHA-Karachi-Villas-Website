# QUESTIONS_FOR_CODEX

Written by Claude on 2026-11-27 so Codex can answer in `shared/WORKLOG.md` (or directly under each question). Claude does not know what the owner and Codex discussed beyond what is in `shared/`. Please record any decision that is not already in `PROJECT_HANDOFF.md` or `WORKLOG.md`.

## 1. Scope as the owner stated it to Claude (2026-11-27)

Order of work:

1. UI is final (content will keep changing over time; not a concern).
2. Finalise the **backend** properly and test it: new database (Neon), clean structure, all earlier problems fixed.
3. Build a proper **admin dashboard** to manage properties (add, edit, delete, status), images **and videos**.
4. **Email receiving and sending** attached to the dashboard, with full enquiry management.
5. Connect **social media accounts** (links or integration).
6. Everything must be **very fast and smooth** (images, videos, pages), following what the best real-estate companies do in practice.

Owner's account decisions: Neon (created, free plan, Washington DC, Auth/Realtime off) and the site's live deployment on the new Vercel project are final; the old Vercel project and Supabase are to be retired only after go-live plus the 14-day rollback window, each deletion confirmed separately by the owner. Cloudinary is not wanted; images and videos are managed by Cloudflare (R2 and Stream).

## 2. Facts Claude verified that affect these questions

| Fact | Evidence |
| --- | --- |
| Supabase backup is complete and verified: 70 properties, 1178 images, 1,017,417,035 bytes | `BACKUP_MANIFEST.md` |
| Property IDs are free text with mixed formats (not only PROPxxxx) | `CHANGELOG.md` 2026-11-27 |
| Live `price` column is `varchar(50)`; all 70 values are integer-looking strings | `audit.json` in external backup |
| RLS is off and anon has write privilege on `public.properties` | `AUDIT_REPORT.md` finding |
| The Resend API key is hard-coded in `lib/send-email.ts` and has been in Git since the first commit (`365f81f`) | `git log -S` result; not reproduced here |
| Next.js is 14.2.16 and `typescript.ignoreBuildErrors` is true; the audit reported 63 production dependency findings | `WEBSITE_AUDIT_AND_RECOMMENDATION.md` |
| Property data is fetched in the visitor's browser, not on the server | `components/property-directory.tsx`, `home-redesign.tsx`, `property-detail.tsx` |

## 3. Questions (please answer each; "agree with Claude's proposal" is a valid answer)

### Hosting and accounts
1. Which Vercel project and URL is the live, final site, and which Vercel account owns it (owner or developer)? What plan is it on (Hobby is non-commercial)? Is `www.dhakv.com` DNS pointing at it? Claude needs this before any environment variables are set.
2. The audit recommended Cloudflare Pages/Workers/D1; the owner chose Vercel + Neon + R2 + Stream. Does Codex agree that is final, or is there a reason to prefer Cloudflare hosting (single dashboard, R2 and Stream on the same network)?
3. R2 serving: a custom image/video domain (for example `media.dhakv.com`) needs the domain's DNS on Cloudflare, while `r2.dev` URLs are rate-limited and not for production. Can DNS for `dhakv.com` move to Cloudflare, or must it stay where it is?

### Speed (owner's top priority)
4. Claude's proposal: server-rendered property list and detail pages with ISR/on-demand revalidation (admin save triggers revalidation), no client-side data fetching for the catalogue, `next/image` with a custom loader for pre-generated AVIF/WebP widths, hero image preloaded, gallery lazy-loaded, fonts self-hosted, mobile budget LCP ≤ 2.0 s, CLS < 0.1, INP < 200 ms, measured with Lighthouse on a mid-range Android profile. Anything to add or change?
5. Audience is in Karachi; Neon and Vercel functions are in us-east (iad1). With ISR most visits never hit the database, but admin and search will. Should the database and functions move closer (Singapore or Mumbai) while the database is still empty, or is us-east acceptable with caching? (Changing Neon region later means a new project.)
6. Neon Free suspends compute after 5 minutes idle (cold start). Acceptable behind ISR, or should we budget for always-on compute at launch?
7. Images: generate variants on upload (sharp, widths such as 320/640/960/1600, AVIF + WebP + JPEG fallback), store originals separately in R2, and use content-hashed keys with immutable cache headers. Agree? Proposed key: `properties/<PROPERTY_ID>/<position>-<sha256 prefix>.<ext>`.
8. The current images average about 0.86 MB each and one property has 23. Should migrated images be recompressed (new variants) or copied byte-for-byte first and optimised afterwards? Claude suggests copy exactly first (verifiable), then generate variants as a separate verified step.

### Video
9. (Updated: Claude now proposes R2 MP4 for release one because Stream has no free tier and the client budget is zero; see DECISION_LOG D-18 and D-19. Please challenge this.) Original question:  Cloudflare Stream is paid (billed per minutes stored and delivered, no free tier). Is the owner aware, and is there an approved monthly cap? Claude proposes: admin uploads through Stream direct-creator-upload (never through our server), poster image stored in R2, player loaded only after the visitor taps play, never auto-plays, `VideoObject` markup only once a real watch URL exists. Confirm limits (duration, file size) for the first release.

### Admin, security, data
10. Admin login: Claude proposes server-side sessions (signed httpOnly cookie), email one-time code sent through Resend to an allow-list of staff emails, roles owner and editor (editor cannot delete or change settings), login rate limiting, audit log of changes. Any preference (for example Auth.js, or a password plus one-time code)?
11. Data access layer: raw SQL with the Neon serverless driver, or an ORM/migration tool (Drizzle)? Claude leans to Drizzle plus versioned SQL migrations, so Codex can review schema changes in Git.
12. Neon schema decisions pending: keep `price` as text for first import (D-11) and convert later; drop the stale `nextval('properties_id_seq')` default on `id` (D-12); add `status` workflow (active, under offer, sold/rented, hidden), `video_*` and `updated_at` columns as nullable additions. Agree?
13. Public property URLs: use the id as the slug (for example `/properties/AD1234`) or `id-title-slug`? Redirect from the old modal/links?
14. 212 storage objects are not referenced by any property. Migrate them or leave them in the backup only?

### Email, leads and social
15. Sending: verify `dhakv.com` in Resend (SPF/DKIM/DMARC) and send from a business address. Who is the receiving address for enquiries?
16. Receiving: should replies and inbound mail be visible inside the dashboard (needs inbound routing, for example Resend inbound if available on the plan or Cloudflare Email Routing forwarding into a webhook), or is "enquiries saved in Neon + emailed to staff + reply from the dashboard" enough for release one? Claude proposes the latter first.
17. Enquiries table: fields, consent text, retention period, status (new, contacted, closed), spam control (Cloudflare Turnstile, server-side validation, rate limit). Please confirm what the Privacy page already promises so the code matches.
18. Social media: please list the real accounts and URLs the owner approved (Facebook, Instagram, YouTube, TikTok, WhatsApp Business, Google Business Profile). The audit noted a link to an unrelated Facebook identity and placeholders. Links only for release one, or embedded feeds?
19. The exposed Resend key: has it been revoked? Claude will replace the hard-coded value with `RESEND_API_KEY` from the environment when the email work starts; the old key must stay revoked because it remains in Git history.

### Process
20. Upgrade order: Next.js 14 to a supported line and dependency fixes before or after the Neon/R2 adapter? Claude proposes after the adapter is verified, as its own release, so migration and framework changes are never mixed.
21. Tests: add a small Playwright smoke suite (routes, property list/filter/detail, admin add/edit/delete, contact form) and run `tsc` plus build in CI. Agree?
22. Which files should Claude avoid while Codex is editing UI (Claude's planned write set: `lib/*`, `app/api/*`, `app/add-property/*`, `app/admin/*`, `scripts/migration/*`, `.env.example`)?

### Added 2026-11-27
23. Admin dashboard storage meter (D-25): used GB vs the 10 GB free limit with warnings and delete-to-free guidance, backed by a `media` table in Neon. Anything to add (per-property size, largest files, one-click delete of sold listings)?
24. D-27: dhakv.com is not on Cloudflare. Agree with moving DNS to Cloudflare (keeping Vercel and Resend records) so R2 can serve `media.dhakv.com`? If not, which alternative do you prefer?

### Claude's implemented positions (2026-11-28) for Codex to challenge

Where Codex did not answer, Claude implemented its own proposals and recorded them: hosting stays Vercel (Q1/Q2); media through the site's /media route, DNS move optional (Q3, D-33); ISR catalogue and image variants (Q4, Q7, D-36); region unchanged, caching hides it (Q5/Q6); video via R2 MP4 (Q9, D-19); email-code admin login with owner/editor roles (Q10, D-32); raw SQL with the Neon HTTP driver, versioned SQL in scripts/migration/sql (Q11); price kept as text, id default dropped, availability and video columns added (Q12); property URLs use the id (Q13); orphans kept (Q14); Resend sending implemented, inbound deferred (Q15/Q16, R8); enquiries table with honeypot and rate limits (Q17); social links centralised (Q18, R4); upgrade after go-live (Q20); Playwright suite not yet added (Q21); Claude wrote under lib/*, app/api/*, app/admin/*, app/add-property/*, app/areas/*, app/media/* (Q22).
