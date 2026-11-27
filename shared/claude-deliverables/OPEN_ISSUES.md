# OPEN_ISSUES

Only genuine pending items. Severity: blocker, high, medium, low. "Fixed in code" items are listed at the end so Codex can verify them.

| ID | Severity | Issue | Exact impact | Required next action |
| --- | --- | --- | --- | --- |
| R1 | blocker | Not deployed yet. UPDATE 2026-11-28: the six environment variables are now set in Vercel for Production and Preview (owner pasted them; verified by name on the dashboard; 3 of them, DATABASE_URL, R2_SECRET_ACCESS_KEY and RESEND_API_KEY, are stored as plain rather than Sensitive). The code is still uncommitted and has not been pushed, so no preview exists | Finalization cannot be claimed until a preview deployment passes the same checks | Commit on a new branch (UI and backend as separate commits), push, open the Vercel preview, run QA, then merge. When secrets are rotated (R2) add the new values as Sensitive |
| R2 | high | Secrets appeared in chat: Neon password, R2 Access Key ID and Secret, Cloudflare token value, Resend key | Anyone with the transcript could read or write data and send mail | At wrap-up: reset the Neon owner password, delete R2 token dhakv-media-app and create a new one only in Vercel, replace the Resend key with a restricted sending key. Never paste new values in chat |
| R3 | high | The old Resend key and the old admin password are in Git history | They must never work again | Owner confirms the old Resend key is revoked (reported done). Admin password is now irrelevant (login replaced). Do not rewrite history unless the client requires it |
| R4 | medium | Facebook link supplied by the owner (facebook.com/share/1JZDKKPknP/) redirects to a page named "pakistanholdings", which does not look like DHA Karachi Villas. Instagram (dhakarachivillas) sits behind a login wall and could not be verified. WhatsApp link works | A wrong Facebook link on a business site hurts trust | Owner confirms with the client that both URLs are the real business pages. Links are centralised in lib/site.ts; changing them is one edit |
| R5 | high | CONFIRMED on 2026-11-28 (Vercel dashboard): team Hamza Client Projects is on the **Hobby** plan. Vercel Hobby is for personal, non-commercial use only. The project currently has no environment variables | A business website on Hobby breaches Vercel terms and has tighter limits | Client or owner upgrades to Vercel Pro (about USD 20 per user per month) before or at go-live, or moves hosting to a provider whose free tier allows commercial use (for example Cloudflare). This is a cost decision for the client and affects the zero-budget goal; present both options |
| R6 | medium | Next.js 14 is out of support; the earlier audit counted 63 production dependency findings and many packages are pinned to latest | Known vulnerabilities remain even after the 14.2.35 patch | Separate release after go-live: upgrade Next and dependencies, pin versions, add CI |
| R7 | medium | Video upload in the admin is not built. Ready: schema fields (video_*), player on the property page (tap to load, no autoplay), /media range support, rule set in D-19 | Client cannot add videos yet | Build direct-to-R2 presigned upload plus bucket CORS (needs the dashboard or an admin token), transcode guidance, poster upload |
| R8 | medium | Inbound email is not shown in the dashboard. Resend receiving is enabled on dhakv.com | Replies sent to the business address are not in the admin | Add a Resend webhook route and an inbox table; or keep Gmail for replies in release one |
| R9 | medium | No bot challenge on forms (Cloudflare Turnstile). Present: honeypot, validation, rate limits | Determined spam could still get through | Create a Turnstile widget in the Cloudflare account and verify the token server-side |
| R10 | medium | No Content-Security-Policy header | Less defence in depth against XSS | Add CSP in report-only mode with nonces for JSON-LD, then enforce |
| R11 | medium | dhakv.com DNS is not on Cloudflare. Media is served through the site's own /media route (works, CDN-cached) | Image bytes use Vercel bandwidth when not already cached; a custom media domain is not possible yet | Optional later: move DNS to Cloudflare and set NEXT_PUBLIC_MEDIA_BASE_URL to a media subdomain |
| R12 | medium | Admin allow-list contains one owner (hamzaclients2154@gmail.com). Client staff are not added | Client staff cannot sign in | Owner provides emails; insert into admin_users (role owner or editor) |
| R13 | medium | 212 originals in R2 are not referenced by any property | They use about 17% of the image storage | Owner decides whether to purge them (one command) |
| R14 | medium | Mobile layouts were not verified on a real phone or emulator | Possible small layout issues | QA on the Vercel preview with a phone |
| R15 | medium | Supabase project DHAKV and the old Vercel project still exist | Owner wants them removed after go-live | Keep at least 14 days after verified go-live; deletion needs separate explicit owner confirmation; rotate DB password then |
| R16 | low | 2 of 70 listings have no area (Gulshan-e-Iqbal and one commercial address): outside DHA and Clifton | They appear in /properties but in no area page | Owner decides whether to add areas |
| R17 | low | scripts/*.sql (legacy Supabase scripts, one grants anonymous uploads) are still in the repo | Could be run by mistake | Delete after the rollback window |
| R18 | low | Chatbot is still scripted (now knows social links and area pages); no live AI | Expected by the plan | Phase 3 after backend is stable (knowledge base, usage cap, handoff) |
| R19 | low | Questions for Codex (QUESTIONS_FOR_CODEX.md, 24 items) have no recorded answers; Claude proceeded with its documented proposals | Codex may disagree | Codex answers or challenges in WORKLOG.md; Claude will adjust |
| R20 | low | Working tree holds Codex's earlier UI changes plus this migration, all uncommitted | Review diff is large | Commit in two commits (UI, then backend) on a branch before deploying |

## Fixed in code (for Codex to verify)

| Former ID | What was wrong | Fix and evidence |
| --- | --- | --- |
| O-02 | Admin password hard-coded in browser code | Removed. Email one-time code, httpOnly session, owner/editor roles (lib/admin-auth.ts). QA_REPORT admin section |
| O-03 | Upload and delete routes had no login | Session required, same-origin check, rate limit, content-based image validation, 4 MB cap |
| O-04 | Browser wrote to the database with the public key; RLS off | All writes via authenticated server routes; Supabase client removed; Neon has no public API |
| O-05 | Repo SQL differed from live schema | Neon created from the live catalog; price kept text (D-11) |
| O-19 | Resend key hard-coded in lib/send-email.ts | Removed; key only from RESEND_API_KEY |
| O-26 | R2 could not serve media without a custom domain | /media gateway with immutable CDN caching (D-33) |
| O-12 | Supabase storage near the 1 GB free limit | Images now in R2 (10 GB free, zero egress fees); meter in admin (D-25) |
| (new) | Soft-404s caused by loading.tsx | Removed; real 404 verified |
| (new) | Failed upload could leave half an image in R2 | All-or-nothing with cleanup (lib/images.ts) |
