# STATUS

Last updated: 2026-12-02. Owner: Claude. Reviewer: Codex. Client guide: CLIENT_HANDOVER.md. Reviewer checklist: CODEX_VERIFICATION.md.

**State: live and handed over at https://www.dhakv.com (branch main equals production).** The site reads Neon (data) and Cloudflare R2 (photos); Supabase is untouched and kept as a rollback source until the owner decides.

## What is done (evidence in CHANGELOG, QA_REPORT, ASSISTANT)

| Area | State |
| --- | --- |
| Data | 70 listings at hand over (69 on 2026-12-03 after the client's own admin edits), 4712 photo records, one protected developer account; all test data removed (private backup kept outside Git) |
| Admin | Emailed code sign in, owner/editor/developer roles, listings with photo clean up, enquiries, mailbox, team access, activity log, assistant page, listing writing helper |
| SEO, AEO, GEO | 98 sitemap pages: 0 issues in the live audit; 171 internal links, 0 broken; JSON-LD valid; llms.txt and llms-full.txt; link preview images for listings; Lighthouse SEO 100 |
| Accessibility | Contrast and tab roles fixed on 2026-12-02; favicon.ico added |
| Visible text | No hyphens (listing descriptions are shown without hyphens, stored text unchanged) |
| Forms | Saved in the dashboard, emailed to info@dhakv.com (delivery confirmed by Resend), thank you email to the visitor |
| Assistant | Rules plus optional AI; safety layer, 30 minute lock, 90 day masked storage, limits; rules suite 200/200 |
| Security | No secrets in code or bundle (scanned live), same origin checks, rate limits, CSP, HSTS, one developer account protected by a database trigger |

## Not finished (genuine)

| Item | Note |
| --- | --- |
| AI key | Google rejected the free Gemini key on 2026-12-02 (403, free tier not available). Assistant runs on rules. Owner picks Groq or a new Google project and sets AI_PROVIDER and AI_API_KEY in Vercel |
| Search Console, Bing, Business Profile, analytics | Owner tasks |
| Vercel plan | Hobby is non commercial; owner decides on Pro |
| Guides and blog editor, daily digest, property alerts, viewing slots | Proposed in CLIENT_HANDOVER section 10 |
| Supabase delta check (R27) and removal | After the 14 day rollback window |

## Exact next step

Owner: replace the AI key, add staff in Team access, submit the sitemap to Google and Bing. Then build the guides editor (section 10 of CLIENT_HANDOVER.md).
