# MIGRATION_REPORT

Last updated 2026-11-27. Database step (Supabase to Neon staging) is **done and verified**. Image copy to R2, website adapter and cutover are **not started**.

## 1. Source schema summary (Supabase DHAKV, verified from the live catalog)

One user table: `public.properties` (70 rows, RLS off, anon has write privilege). No other user tables; no auth users (0); no enquiries table. One storage bucket `property-images` (public). Columns (20): id text PK; title varchar(255); price varchar(50); location varchar(255); image text; type varchar(100); status varchar(20) CHECK (For Sale, For Rent); category varchar(20) CHECK (residential, commercial); description text; bedrooms int; bathrooms numeric(3,1); area varchar(50); building_size varchar(50); total_floors int; parking_spaces int; zoning varchar(100); lease_term varchar(50); features jsonb default []; created_at timestamptz default now(); images text[]. Indexes: PK plus category, status, type. Id default was a stale nextval() on a sequence.

## 2. Neon target schema summary

Neon project "dhakv" (AWS US East 1, Free plan, Postgres 18.7, database neondb, role neondb_owner, Auth and Realtime off). `public.properties` created from the reconstructed schema with **one** deliberate change (D-12): the stale nextval() default on id was removed. Everything else is identical: same column types (price stays varchar(50), D-11), PK, both CHECK constraints, NOT NULL constraints, the three indexes. Verified in Neon: constraints properties_pkey, properties_category_check, properties_status_check plus NOT NULLs; indexes idx_properties_category/status/type and pkey; id has no default; images is an array; features jsonb default [] kept; created_at timestamptz default now() kept. RLS is off in Neon, which is acceptable only because Neon has no public API enabled; access is by connection string, and the app will use server routes with a least-privilege role (to do).

## 3. Field mapping

Identity mapping, no transformation, all 20 columns. Additive nullable columns planned for after verification (status workflow, updated_at, provider-neutral video_* fields per D-19) will be a separate, versioned migration so the verified import stays comparable to the backup.

## 4. Property ID preservation check

Pass. 70 source ids, 70 Neon ids, 70 distinct. Missing in Neon: 0. Extra in Neon: 0. Ids are mixed-format free text (not only PROPxxxx) and were copied byte-for-byte.

## 5. Supabase versus Neon comparison

| Check | Supabase backup | Neon | Result |
| --- | --- | --- | --- |
| Row count | 70 | 70 | pass |
| ID set equality | 70 | 70 | pass |
| Field-by-field, all 20 columns x 70 rows (arrays compared in order, NULL stays NULL, created_at compared to the microsecond) | n/a | n/a | 0 mismatches |
| Total entries in images[] | 966 | 966 | pass |
| Second independent compare pass (--compare-only) | | | pass |

Evidence: `node scripts/migration/02-neon-import-compare.mjs --backup <folder>` printed "Imported 70 rows ... (committed)", "missing in Neon: 0 | extra in Neon: 0 | field mismatches: 0", "RESULT: PASS (zero mismatches)", exit 0. The script wrote neon-compare-report.json in the external backup folder. The import ran in one transaction and refuses to run if the table already exists.

## 6. Image mapping status for R2

Not started. R2 bucket not created (owner sign-in needed). Inputs ready: image-manifest.csv/json (1036 references, 966 unique referenced objects, 212 unreferenced objects), storage-checksums.json (sha256 for 1178 files). Neon still holds the original Supabase image URLs in `image` and `images`, which keep working while Supabase stays untouched. Plan (D-08, D-18): copy originals exactly, verify size and sha256 per object, then generate variants, then rewrite the URLs in Neon in one verified step.

## 7. Rollback plan

1. Supabase DHAKV is untouched (the backup used a read-only role). The live site still reads Supabase until cutover.
2. Neon holds a copy only; nothing reads from it yet. To undo the database step, drop nothing in Supabase; simply do not switch the app.
3. Cutover is an environment-variable plus code switch on the Vercel project; rollback = redeploy the previous deployment (Vercel keeps previous deployments) and restore the previous variables.
4. Before cutover: pause property add/edit, take a final delta backup (re-run 01 script), re-import/compare, switch.
5. Keep Supabase and its backup for at least 14 days after verified go-live; any deletion needs separate owner confirmation.

## 8. Mismatches and unresolved issues

Database: none. Open items are in OPEN_ISSUES.md (admin auth, upload routes, RLS in Supabase until cutover, Neon owner role and password handling, image migration, video storage, Vercel plan).


## Update 2026-11-27/28: images, application schema, code

### R2 image migration (done and verified)

| Step | Result |
| --- | --- |
| Originals copied byte for byte to `originals/<name>` | 1178/1178, 1,017,417,035 bytes; size and MD5 per object; listing equals expected; independent second pass PASS |
| WebP variants (480, 960, 1600 px) generated from the verified local backup | 3534 objects, 239 MB, listing equals expected, 0 failures |
| Property image references covered by variants | 1036 of 1036 (0 missing) |
| Neon image data | Unchanged and still byte-identical to the backup; the website maps stored Supabase URLs to `/media/variants/...` at read time (lib/media.ts), so no data was rewritten and Supabase stays a clean rollback source |
| Storage meter | media table holds 1178 originals + 3534 variants = 1,267,571,107 bytes (1.27 GB of the 10 GB free allowance) |

### Application schema in Neon (additive)

Columns added to `properties`: availability (default active), updated_at, area_slug, video_provider, video_key, video_poster_key, video_status. Tables added: admin_users, admin_login_codes, admin_sessions, enquiries, media, rate_limits, audit_log. After this change the original 20 columns still compare with 0 mismatches.

### Website switched to Neon and R2 (code)

All reads are server-side from Neon (pooled URL, HTTP driver). All writes go through authenticated server routes. The Supabase client, keys and helper files were removed from the app. Supabase is no longer referenced by the running code.

### Cutover and rollback (updated)

1. Deploy to a Vercel **preview** from a branch with the new environment variables; run QA (OPEN_ISSUES R1).
2. Freeze admin edits, take a final delta backup from Supabase (re-run script 01), re-import and compare (02), copy any new images (03, 04).
3. Merge to main to deploy production. Rollback: redeploy the previous Vercel deployment; the old site still reads Supabase, which was never modified.
4. Keep Supabase and the backup at least 14 days; then delete only after explicit owner confirmation.
