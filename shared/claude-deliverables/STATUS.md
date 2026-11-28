# STATUS

Last updated: 2026-11-27 (final hardening round)
Owner: Claude. Reviewer: Codex. Companion files: CHANGELOG, BACKUP_MANIFEST, MIGRATION_REPORT, QA_REPORT, OPEN_ISSUES, DECISION_LOG, QUESTIONS_FOR_CODEX.

**State: live at www.dhakv.com. Latest round: readable property links with permanent redirects, SEO/AEO/GEO additions, 6 on home, 18 per page, photo loader (see CHANGELOG). Open: R27 (delta check), R25 (media CDN), R29 to R31 (share image, Search Console, Urdu).**

## Completed (with evidence)

| Item | Evidence |
| --- | --- |
| Supabase fully backed up (read-only), checksums verified | BACKUP_MANIFEST.md: 70 rows, 1178 images, 1,017,417,035 bytes, 1187 files re-hashed OK |
| Neon holds all data, identical to backup | MIGRATION_REPORT.md: 0 mismatches over 70 rows x 20 columns, two passes |
| R2 holds all originals, verified | 1178/1178 by size and MD5, two passes |
| Fast image variants for every image | 3534 WebP files, 69 KB average, all 1036 references covered |
| Website reads Neon and R2 only; Supabase removed from code | grep: 0 references; build passes with type checking on |
| Admin: email-code login, roles, audit log, add/edit/delete, upload/delete with R2 cleanup, storage meter, enquiries inbox | QA_REPORT.md: 36/36 end-to-end checks |
| Admin dashboard (multi-page): stats and charts, properties, mailbox (send/receive, CC/BCC, templates, info@ and farhan@), team access, activity log, page speed | QA_REPORT.md dashboard phase: 33/33 API checks, inbound mail loop, screenshots reviewed; Vercel preview checked (commit 7e7c704) |
| Enquiries saved to Neon and emailed through Resend (domain verified) | QA_REPORT.md contact section |
| Locations (DHA phases, extensions, zones, Clifton blocks) in filters, admin, area pages, chatbot | 27 area pages, 68/70 listings mapped |
| Social links (Facebook, Instagram, WhatsApp) in footer, contact page, property sidebar, schema, chatbot | lib/site.ts (Facebook URL needs client confirmation, R4) |
| SEO: server-rendered pages, unique titles, canonical, JSON-LD (RealEstateAgent, RealEstateListing, BreadcrumbList), dynamic sitemap, noindex for drafts/empty areas, real 404s | QA_REPORT.md |
| Security: no secrets in code or bundle, old password and key removed from source, headers, same-origin checks, rate limits | QA_REPORT.md security table |

## In progress

Nothing running. Waiting on the owner for the Vercel environment variables and a preview deployment.

## Exact next step

1. Owner opens the preview (https://dha-karachi-villas-website-git-backend-neon-r2-hamzaclients2154.vercel.app), signs in at /admin with the emailed code, adds a test listing with photos, edits it, deletes it, and sends no real enquiry (or sets ENQUIRY_TO_EMAIL first).
2. Client decision on Vercel Hobby versus Pro (OPEN_ISSUES R5) before go-live.
3. Final delta backup of Supabase (scripts 01, 02, 03, 04 are re-runnable), then merge the branch to main; Vercel deploys production; 48-hour watch; 14-day rollback window.
4. Rotate every secret that appeared in chat and mark Vercel variables Sensitive (R2).

## Not finished (genuine)

Video upload UI, website content/SEO editor, external analytics, instant inbound-mail webhook, Turnstile, CSP, live AI assistant, Next major upgrade, Facebook link confirmation. All listed in OPEN_ISSUES.md with severity.

## Accounts and environments (no secrets)

| Item | Status |
| --- | --- |
| Supabase DHAKV | Backed up; untouched; rollback source; delete only after 14 days and explicit confirmation |
| Vercel team "Hamza Client Projects", project dha-karachi-villas-website (www.dhakv.com) | Final host per owner; needs env vars; plan unconfirmed |
| Neon project dhakv (US East, Free, Postgres 18.7) | Holds the data; migrations applied |
| Cloudflare R2 bucket dhakv-media (Asia Pacific, private) | 4712 objects (1178 originals, 3534 variants) |
| Resend | Key works; dhakv.com verified; sending and receiving enabled |

## Commands and tests run

```
pnpm exec tsc --noEmit                                  -> exit 0
pnpm build                                              -> exit 0 (type errors now block)
node scripts/migration/01-supabase-backup.mjs --via-cli <ref>   -> Failures: 0
node scripts/migration/01-supabase-backup.mjs --verify <dir>    -> OK: 1187 files
node scripts/migration/02-neon-import-compare.mjs --backup <dir> (+ --compare-only) -> PASS, 0 mismatches
node scripts/migration/03-r2-copy-originals.mjs --backup <dir> (+ --verify)         -> PASS 1178/1178
node scripts/migration/04-r2-make-variants.mjs --backup <dir>   -> PASS 3534/3534
node scripts/migration/05-neon-app-schema.mjs --backup <dir>    -> schema applied, media rows loaded
admin end-to-end script (local, production build)       -> 36/36
contact server-action script                            -> pass (honeypot, validation, injection, rate limit)
```

Backup location: C:\Users\02-239241-036\Documents\DHA-Karachi-Villas-Backups\2026-11-26\ (outside Git). Rollback: redeploy the previous Vercel deployment; Supabase is unchanged.

## 2026-11-28 addendum

Cloudflare is active for dhakv.com. Photos come from media.dhakv.com (Cloudflare cache) with an automatic fallback to the site's own /media gateway. DNS baseline: DNS_BASELINE_2026-11-28.md. Rollback: set the Hostinger name servers back to ns1.dns-parking.com and ns2.dns-parking.com, and delete the Vercel variable NEXT_PUBLIC_MEDIA_BASE_URL.
