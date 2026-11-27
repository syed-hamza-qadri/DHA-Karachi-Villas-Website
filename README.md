# DHA Karachi Villas website

Next.js real-estate site for DHA Karachi and Clifton: property listings, area pages, enquiries, an admin dashboard and an AI-ready assistant UI.

## Stack

| Concern | Choice |
| --- | --- |
| Framework | Next.js 14 (App Router), React 18, Tailwind |
| Database | Neon PostgreSQL (pooled URL at runtime, direct URL for migrations) |
| Images and videos | Cloudflare R2 (private bucket) served through the site's `/media/...` route with immutable CDN caching |
| Email | Resend (sending and enquiry notifications; domain `dhakv.com` verified) |
| Hosting | Vercel |
| Data fetching | Server-rendered with ISR (pages refresh immediately when an admin changes a listing) |

Nothing secret lives in the repository. Copy `.env.example` to `.env.local` and fill the values locally. See `shared/` for the full project history, decisions and QA evidence.

## Run locally

```powershell
pnpm install
pnpm dev          # http://localhost:3000
pnpm exec tsc --noEmit
pnpm build        # type-checks; build fails on type errors
```

Without `DATABASE_URL` the public pages render empty states and admin sign-in is unavailable (safe local preview).

## Environment variables (names only; see `.env.example`)

| Name | Used by |
| --- | --- |
| `DATABASE_URL` | App runtime. Neon **pooled** connection string (host contains `-pooler`) |
| `NEON_DATABASE_URL` | Migration scripts only. Neon **direct** connection string |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET` | Image storage (server only) |
| `RESEND_API_KEY` | Email (server only). Prefer a restricted "sending access" key in production |
| `EMAIL_FROM`, `ENQUIRY_TO_EMAIL` | Optional. Defaults: `DHA Karachi Villas <noreply@dhakv.com>` and the business email |
| `ADMIN_EMAILS` | Migration script only: seeds the first owner(s). Staff are then managed in the `admin_users` table |
| `NEXT_PUBLIC_MEDIA_BASE_URL` | Optional. Defaults to `/media`; set to a custom media domain later |

## Admin dashboard

`/admin/listings`, `/add-property` and `/admin/enquiries` require a staff sign-in: enter an allow-listed email, receive a 6-digit code (valid 10 minutes, 5 tries), and get a 12-hour httpOnly session. Roles: **owner** (everything, including delete) and **editor** (add and edit, no delete). Every change is written to `audit_log`. The dashboard shows the storage meter (free R2 allowance) and warns at 70% and 90%.

To add staff, insert into `admin_users` (email, role) or use `ADMIN_EMAILS` with `scripts/migration/05-neon-app-schema.mjs`.

## Media pipeline

- Existing images were copied byte-for-byte to `originals/...` and WebP variants (480, 960, 1600 px) were generated under `variants/...`.
- New uploads are validated by content (not file name), resized in the browser, converted to the same three WebP variants on the server and stored under `uploads/<year>/<hash>/`. Listings store `r2:uploads/...` references.
- Pages use `srcset`, native lazy loading and explicit dimensions; the first image of a page is high priority.
- Deleting a listing also deletes its images from R2 unless another listing still uses them.

## Scripts (`scripts/migration`)

Read-only Supabase backup (`01`), Neon import and compare (`02`), R2 copy and variants (`03`, `04`), additive schema (`05`) and helpers. See `scripts/migration/README.md`. Backups are stored outside the repository.

## Security notes

No credentials in source. All writes go through authenticated server routes with same-origin checks; the public key is not used for data access. Upload and delete routes require a session. Baseline security headers are set in `next.config.mjs`. Not yet done: Content-Security-Policy (needs nonces for JSON-LD), bot challenge on forms (Cloudflare Turnstile), and a Next.js major upgrade (Next 14 is out of support; tracked in `shared/claude-deliverables/OPEN_ISSUES.md`).
