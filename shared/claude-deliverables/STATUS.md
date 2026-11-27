# STATUS

Last updated: 2026-11-28
Owner: Claude. Reviewer: Codex. Companion files: CHANGELOG, BACKUP_MANIFEST, MIGRATION_REPORT, QA_REPORT, OPEN_ISSUES, DECISION_LOG, QUESTIONS_FOR_CODEX.

**State: backend work is complete and verified LOCALLY. NOT yet deployed, so finalization is NOT claimed. The next step is a Vercel preview deployment with the new environment variables (OPEN_ISSUES R1).**

## Completed (with evidence)

| Item | Evidence |
| --- | --- |
| Supabase fully backed up (read-only), checksums verified | BACKUP_MANIFEST.md: 70 rows, 1178 images, 1,017,417,035 bytes, 1187 files re-hashed OK |
| Neon holds all data, identical to backup | MIGRATION_REPORT.md: 0 mismatches over 70 rows x 20 columns, two passes |
| R2 holds all originals, verified | 1178/1178 by size and MD5, two passes |
| Fast image variants for every image | 3534 WebP files, 69 KB average, all 1036 references covered |
| Website reads Neon and R2 only; Supabase removed from code | grep: 0 references; build passes with type checking on |
| Admin: email-code login, roles, audit log, add/edit/delete, upload/delete with R2 cleanup, storage meter, enquiries inbox | QA_REPORT.md: 36/36 end-to-end checks |
| Enquiries saved to Neon and emailed through Resend (domain verified) | QA_REPORT.md contact section |
| Locations (DHA phases, extensions, zones, Clifton blocks) in filters, admin, area pages, chatbot | 27 area pages, 68/70 listings mapped |
| Social links (Facebook, Instagram, WhatsApp) in footer, contact page, property sidebar, schema, chatbot | lib/site.ts (Facebook URL needs client confirmation, R4) |
| SEO: server-rendered pages, unique titles, canonical, JSON-LD (RealEstateAgent, RealEstateListing, BreadcrumbList), dynamic sitemap, noindex for drafts/empty areas, real 404s | QA_REPORT.md |
| Security: no secrets in code or bundle, old password and key removed from source, headers, same-origin checks, rate limits | QA_REPORT.md security table |

## In progress

Nothing running. Waiting on the owner for the Vercel environment variables and a preview deployment.

## Exact next step

1. DONE: environment variables set in Vercel (Production and Preview), checked by name. Remaining hygiene: mark DATABASE_URL, R2_SECRET_ACCESS_KEY, RESEND_API_KEY as Sensitive when secrets are rotated.
2. Commit on a new branch (UI work and backend work as separate commits), push, and open the Vercel preview URL. Needs the owner go-ahead because pushing publishes code; pushing to main would deploy the live domain, so use a branch.
3. Claude runs the QA checklist against the preview (routes, admin sign-in with a real email code, add/edit/delete, upload, contact form to a test address, phone layouts), then records results.
4. Final delta backup, merge to main, 48-hour watch, then 14-day rollback window.
5. At wrap-up: rotate all secrets that appeared in chat (OPEN_ISSUES R2).

## Not finished (genuine)

Video upload UI, inbound email in the dashboard, Turnstile, CSP, live AI assistant, Next major upgrade, Facebook link confirmation. All listed in OPEN_ISSUES.md with severity.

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
