# BACKUP_MANIFEST

Counts and external location only. No keys, passwords, connection strings or data exports here.

**Backup status: COMPLETE and VERIFIED (read-only). Supabase was not modified.**

## Backup

| Field | Value |
| --- | --- |
| Backup date | 2026-11-27 local (folder is named by UTC date) |
| External location (outside Git) | C:\Users\02-239241-036\Documents\DHA-Karachi-Villas-Backups\2026-11-26\ |
| Source project | DHAKV (production), accessed through the owner's Supabase CLI login as the supabase_read_only_user role |
| Tool | scripts/migration/01-supabase-backup.mjs --via-cli |
| Final delta backup before cutover | NOT yet taken (pause property add/edit first) |

## Supabase tables (exact counts)

| Table | Rows | Exported | Match |
| --- | ---: | ---: | :--: |
| public.properties | 70 | 70 | yes |
| auth.users (count only) | 0 | n/a | n/a |
| other auth.* / storage.* tables | counts only in AUDIT_REPORT.md; no enquiry or other user tables exist | n/a | n/a |

## Storage

| Bucket | Public | Objects | Bytes |
| --- | :--: | ---: | ---: |
| property-images | true | 1179 (1178 files + 1 zero-byte folder placeholder, not downloaded) | 1,017,417,035 |

Files downloaded: 1178 attempted, 1178 ok, 0 failed, 1,017,417,035 bytes (equals the storage metadata total). Local file count under storage/: 1178.

## Image references from properties

- References: 1036 across 70 properties, all Supabase-hosted (external 0, local/placeholder 0, empty 0)
- Missing in storage: 0
- Storage objects not referenced by any property: 212 (kept in backup; decide later whether to migrate them)

## Verification

| Check | Result |
| --- | --- |
| properties rows counted = rows exported | 70 = 70, pass |
| Every object downloaded, size equals storage metadata | 1178/1178, pass |
| Total downloaded bytes = metadata total | 1,017,417,035 = 1,017,417,035, pass |
| sha256 recorded for every file | checksums.json (1187 entries) |
| Re-hash of finished backup: --verify | OK: 1187 files verified. (exit 0) |
| Script report | Failures: 0  Findings: 1  Warnings: 0 |

Finding (1): public.properties has RLS disabled and the anon role holds write privilege (see OPEN_ISSUES O-13).


## Second copy of the images: Cloudflare R2 (added 2026-11-27)

The 1178 images now also exist in R2 bucket `dhakv-media` under `originals/` (verified, MD5 per object) in addition to the local backup. This is a second copy, but both belong to the same owner and neither replaces an off-machine copy of the local backup folder (still recommended).
