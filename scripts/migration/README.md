# Migration tooling (Supabase -> Neon + Cloudflare R2)

No secrets live in this folder. Backups are written **outside** the repo (default `Documents\DHA-Karachi-Villas-Backups\YYYY-MM-DD`).

## Phase 1: read-only Supabase audit and backup

`01-supabase-backup.mjs` only reads. The database session is `BEGIN READ ONLY`, and storage is read with HTTP GET.

### One-time setup (you do this yourself, not in chat)

1. Sign in to Supabase and open the project (it is linked through Vercel; open it from the Supabase dashboard or from Vercel > Storage).
2. Click **Connect** and copy the **Session pooler** connection string. Replace the password placeholder with the database password (Project Settings > Database > Reset password, if it is unknown).
3. Create `.env.local` in the repo root (it is git-ignored) and add one line, with your real value:
   `SUPABASE_DB_URL=postgresql://...`
4. Optional: `NEXT_PUBLIC_SUPABASE_URL` (auto-detected from image URLs if absent). `SUPABASE_SERVICE_ROLE_KEY` is needed only if the audit reports a **private** bucket.

### Run

```powershell
node scripts/migration/01-supabase-backup.mjs --audit-only   # step 1: schema, policies, counts. No data, no images
node scripts/migration/01-supabase-backup.mjs                # step 2: full data export + image download + manifest
node scripts/migration/01-supabase-backup.mjs --verify "$HOME\Documents\DHA-Karachi-Villas-Backups\<date>"   # re-hash later
```

Exit code `0` means every row count and image size matched. Exit code `2` means the backup is NOT validated; read `AUDIT_REPORT.md` > Failures.

### Outputs

`AUDIT_REPORT.md` (no secrets), `audit.json`, `schema-reconstructed.sql`, `supabase-policies-reference.sql`, `data/*.jsonl`, `storage-objects.jsonl`, `storage/<bucket>/...` (the images), `image-manifest.csv/json`, `storage-checksums.json`, `checksums.json`.

### After the migration

Rotate the Supabase database password (it was placed in a local file), and keep the backup folder and the Supabase project untouched for at least 14 days after verified go-live.

## Saving a secret without pasting it in chat

Copy the value in the provider's dashboard, then run (it prints no value and clears the clipboard afterwards):

```powershell
node scripts/migration/save-secret-from-clipboard.mjs NEON_DATABASE_URL
```

Allowed names: NEON_DATABASE_URL, R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET, R2_PUBLIC_BASE_URL, RESEND_API_KEY.
