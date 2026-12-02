# OPEN_ISSUES

> **Update 2026-12-02.** Resolved since this table was written: R1 (production is live and verified), R18 (the assistant is no longer scripted: rules plus optional AI, see ASSISTANT.md), R20 (everything is on `main`), R22 (SEO and AEO done; analytics and the content editor remain owner/next phase), R29. New: **R32** the Google Gemini free key was rejected with 403 on 2026-12-02 (assistant runs on rules; owner replaces the key, no code change). **R33** Lighthouse performance on a simulated slow phone is 49 to 78 and noisy; use real visitor data after launch. Everything else below stands as written.

Only genuine pending items. Severity: blocker, high, medium, low. "Fixed in code" items are listed at the end so Codex can verify them.

| ID | Severity | Issue | Exact impact | Required next action |
| --- | --- | --- | --- | --- |
| R1 | high | A Vercel PREVIEW now exists and passes the automated checks (branch backend-neon-r2, commit 80f565b; env vars set for Production and Preview). Production (www.dhakv.com) still runs the old main commit f8ab8ba until the branch is merged | Go-live not done | (1) Owner signs in to the admin on the preview with a real email code and clicks through add/edit/upload; (2) final delta backup; (3) merge the branch to main (Vercel deploys production); (4) 48-hour watch |
| R2 | high | Secrets appeared in chat: Neon password, R2 Access Key ID and Secret, Cloudflare token value, Resend key | Anyone with the transcript could read or write data and send mail | At wrap-up: reset the Neon owner password, delete R2 token dhakv-media-app and create a new one only in Vercel, replace the Resend key with a restricted sending key. Never paste new values in chat |
| R3 | high | The old Resend key and the old admin password are in Git history | They must never work again | Owner confirms the old Resend key is revoked (reported done). Admin password is now irrelevant (login replaced). Do not rewrite history unless the client requires it |
| R4 | medium | Facebook link supplied by the owner (facebook.com/share/1JZDKKPknP/) redirects to a page named "pakistanholdings", which does not look like DHA Karachi Villas. Instagram (dhakarachivillas) sits behind a login wall and could not be verified. WhatsApp link works | A wrong Facebook link on a business site hurts trust | Owner confirms with the client that both URLs are the real business pages. Links are centralised in lib/site.ts; changing them is one edit |
| R5 | high | CONFIRMED on 2026-11-28 (Vercel dashboard): team Hamza Client Projects is on the **Hobby** plan. Vercel Hobby is for personal, non-commercial use only. The project currently has no environment variables | A business website on Hobby breaches Vercel terms and has tighter limits | Client or owner upgrades to Vercel Pro (about USD 20 per user per month) before or at go-live, or moves hosting to a provider whose free tier allows commercial use (for example Cloudflare). This is a cost decision for the client and affects the zero-budget goal; present both options |
| R6 | low | RESOLVED 2026-11-27: Next 15.5.29 and React 19 installed; audit shows 0 critical. 19 high and 11 moderate remain, all in build-time tooling (see D-53) | None at runtime | Revisit on the next dependency refresh |
| R7 | medium | Video upload in the admin is not built. Ready: schema fields (video_*), player on the property page (tap to load, no autoplay), /media range support, rule set in D-19 | Client cannot add videos yet | Build direct-to-R2 presigned upload plus bucket CORS (needs the dashboard or an admin token), transcode guidance, poster upload |
| R8 | low | Inbound email is pulled on demand (Check for new mail); the instant webhook is built but not configured | New mail appears only after a check or sync | After production deploy: add RESEND_WEBHOOK_SECRET in Vercel and a Resend webhook for email.received to /api/webhooks/resend |
| R9 | medium | No bot challenge on forms (Cloudflare Turnstile). Present: honeypot, validation, rate limits | Determined spam could still get through | Create a Turnstile widget in the Cloudflare account and verify the token server-side |
| R10 | low | Content-Security-Policy is enforced but allows inline scripts and styles (needed by Next.js bootstraps) | XSS defence in depth is partial | Move to nonce-based CSP only if the site becomes dynamic; keep admin free of third-party scripts |
| R11 | low | RESOLVED 2026-11-28: dhakv.com DNS is on Cloudflare (Free) | None | None |
| R12 | medium | Admin has one owner (hamzaclients2154@gmail.com). Client staff are not added yet | Client staff cannot sign in | Owner signs in and adds people at /admin/users (no database edit needed any more) |
| R13 | medium | 212 originals in R2 are not referenced by any property | They use about 17% of the image storage | Owner decides whether to purge them (one command) |
| R14 | low | Phone layouts: 20 pages measured at 360 px on the preview (no horizontal overflow, no broken images). A real device check by the owner is still advised | Small visual differences possible | Owner glances at the preview on a phone |
| R15 | medium | Supabase project DHAKV and the old Vercel project still exist | Owner wants them removed after go-live | Keep at least 14 days after verified go-live; deletion needs separate explicit owner confirmation; rotate DB password then |
| R16 | low | 2 of 70 listings have no area (Gulshan-e-Iqbal and one commercial address): outside DHA and Clifton | They appear in /properties but in no area page | Owner decides whether to add areas |
| R17 | low | scripts/*.sql (legacy Supabase scripts, one grants anonymous uploads) are still in the repo | Could be run by mistake | Delete after the rollback window |
| R18 | low | Chatbot is still scripted (now knows social links and area pages); no live AI | Expected by the plan | Phase 3 after backend is stable (knowledge base, usage cap, handoff) |
| R19 | low | Questions for Codex (QUESTIONS_FOR_CODEX.md, 24 items) have no recorded answers; Claude proceeded with its documented proposals | Codex may disagree | Codex answers or challenges in WORKLOG.md; Claude will adjust |
| R20 | low | The change is committed on branch backend-neon-r2 (3 commits: content/SEO pages, backend, phone fix) and not yet merged to main | Review needed | Codex reviews the branch diff or the PR |

## Added in the dashboard phase (2026-11-27)

| ID | Severity | Issue | Impact | Next action |
| --- | --- | --- | --- | --- |
| R21 | medium | Sender domain assumed to be dhakv.com ("thakb.com" in the owner's message) for info@ and farhan@ | Wrong domain means mail is not delivered | Owner confirms; both mailboxes must exist as Resend receiving addresses on that domain |
| R22 | medium | Website content and SEO editor (titles, descriptions, page text) and external analytics (Cloudflare, Vercel, Google Search Console), plus SEO/GEO/AEO tooling, are not built | Content changes still need a developer | Next phase after listings, mail and team are accepted |
| R23 | low | Owner has not yet signed in on the preview with a real code, nor sent a real mail from the preview | Production Resend path untested from Vercel | Owner test list in STATUS.md |
| R24 | low | Page-speed numbers are real-visitor only; the preview has no real visitors, so the page is empty until traffic arrives | Looks empty at first | Expected; fills after go-live |

| R25 | low | RESOLVED 2026-11-28: photos are served from media.dhakv.com through Cloudflare's cache (see CHANGELOG). Remaining: the first view of a brand-new photo in a region is one cache miss (about 0.3 to 0.9 s), then it is cached; uploads from the admin warm the common sizes | None significant | None |
| R26 | low | Login error for unknown emails reveals that an address is not on the list (owner request, D-47) | Someone could test which emails are admins, slowly (10 per hour per IP) | Owner can ask for the generic message again at any time |

| R27 | medium | The final delta check of Supabase against Neon could not be run: the Supabase CLI is logged in with an account without access (HTTP 403). The owner promoted the new site to production on 2026-11-27 | Anything edited in the OLD admin after the 2026-11-26 backup would exist only in Supabase | Owner confirms nothing was edited in the old admin since the backup, or logs the CLI in again so the script can compare. Supabase stays untouched for 14 days as the rollback source |
| R28 | low | Preview and production share the same Neon database and R2 bucket | Tests on a preview change real data | Keep tests on localhost with example.invalid users, as done so far |

| R29 | resolved | No designed 1200x630 share image: pages without their own photo (home, guides, areas) share a small logo when posted on social media | Link previews look plain | Owner or designer supplies one image; it is a one-line change in app/layout.tsx |
 **Resolved 2026-11-28:** default share card added (app/opengraph-image.tsx); a designed version can replace it later.
| R30 | low | Search engines still hold the old id-based addresses until they recrawl | Both versions known for a few weeks | The 308 redirects and canonical tags move them over; submit the sitemap in Google Search Console and Bing Webmaster Tools (owner account needed) |
| R31 | low | Listing text is entered once in English; there is no Urdu version or hreflang | Urdu searches are not served | Optional later phase |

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
