# DHA Karachi Villas website: hand over guide

Written 2 December 2026. For the owner and the team. Plain words, no technical background needed.
Live site: https://www.dhakv.com  |  Admin: https://www.dhakv.com/admin

---

## 1. In one minute

Your website was rebuilt and moved to a modern, faster and safer set up. Nothing was lost: all 70 listings and all their photos are exactly as they were. Visitors can now search properties, ask a chat assistant questions any time of day, and leave their details. The team gets every enquiry in the admin dashboard and by email. The site shows up properly on Google, WhatsApp and Facebook, and runs on free plans, so there is no monthly bill for the technology today.

---

## 2. Before and now

| Area | Before | Now |
| --- | --- | --- |
| Data and photos | Supabase free plan, nearly full (about 1 GB limit), risk of the site stopping | Data in Neon, photos in Cloudflare R2 (10 GB free). Every photo has fast small copies, average 69 KB. The old data is kept untouched as a safety copy |
| Speed of photos | Full size photos from one place | Photos are served through Cloudflare from media.dhakv.com, with a safe fallback if that address is ever unreachable |
| Admin login | One shared password written inside the page code. Anyone who read the code could log in | No password at all. You type your email and get a 6 digit code. Only emails on the team list can sign in. Codes expire, are rate limited and every sign in is recorded |
| Uploads and deletes | Possible without logging in | Only for signed in team members. Photos are checked, resized and cleaned up automatically |
| Secrets (keys, passwords) | A mail key was written inside the code | Removed. Keys live only in the hosting settings, never in the code or in the browser |
| Team | One owner | Owner and editor roles. Add or remove people at Admin > Team access. One protected developer account cannot be removed |
| Enquiries | Email only, easy to lose | Saved in the dashboard first (never lost), then emailed to info@dhakv.com. The visitor also gets a thank you email |
| Business email | Gmail address on the site | info@dhakv.com everywhere. Mail can be read and answered from the admin Mailbox, replies stay in the same conversation |
| Property links | Numbers and codes in the link | Readable links such as /properties/500-yards-brand-new-house-for-sale-dha-phase-8-zone-a-zs1125. Old links redirect permanently |
| Google (SEO) | Basic | Every page has its own title, description, canonical address, structured data, a live sitemap, correct 404 pages. Lighthouse SEO score is 100 out of 100 on the pages tested |
| AI search (AEO and GEO) | Nothing | Plain text index for AI tools (/llms.txt and /llms-full.txt), FAQ and listing data in machine readable form, area pages for DHA phases and Clifton |
| Sharing a listing | Plain link | Sharing on WhatsApp, Facebook, LinkedIn and X shows the listing photo, title and price. The picture is made once and stored |
| Website assistant | A scripted menu, not stored, no real answers | A real assistant: finds listings from the database, answers about the page or listing the visitor is on, knows services, areas, hours, FAQ, social pages; English and Roman Urdu; leaves details for the team. See section 6 |
| Speed | Heavy photos | Small cached photos, pages built on the server. A lab test on a simulated slow phone gives about 50 to 78 for performance (it varies each run) and 96 to 100 for the other scores. Real visitor numbers appear in Google Search Console after launch and are the true measure |
| Mobile | Several layout problems | Fixed: cards, buttons, map, social icons, WhatsApp button above the assistant button |
| Text rules | Hyphens and mixed styles | No hyphens in visible text (also shown without hyphens inside listing descriptions) |
| Data tidy up | Test entries mixed with real data | Clean: only the 70 listings and their photos remain, plus the protected developer account |

---

## 3. Everyday use of the admin

Sign in at /admin with your email and the 6 digit code.

| Task | Where | Notes |
| --- | --- | --- |
| Add a listing | Properties > Add property | Fill every field, add photos, press save. It is on the website within a minute |
| Edit a listing | Properties > the pencil on the listing | Change price, status, text or photos |
| Hide a listing | Set availability to Hidden | Hidden listings are not shown and not indexed |
| Sold or rented | Set availability to Sold, Rented or Under offer | Better than deleting: the page stays visible with the right label |
| Delete a listing | Properties > delete | Also removes its photos from storage. Cannot be undone |
| See enquiries | Enquiries | New, contacted and so on. Enquiries from the assistant are marked "assistant" |
| Mail | Mailbox | Read, reply (stays in the thread), use templates. New mail appears after "Check for new mail" |
| Add staff | Team access | Owner or editor role. Remove access at any time |
| What visitors ask the assistant | Assistant | Counts, topics, questions it could not answer (add those answers to the website) |
| Writing help | Add or edit listing > Suggest title and description | Builds a clean title and description from what you typed. Nothing changes until you press Use |

---

## 4. How to write a listing that Google, WhatsApp and AI tools understand

This is the most useful habit for the business. Each listing page is a search result waiting to be found.

1. **Title**: plain words, in this order: size, condition, type, for sale or rent, place. Example: "500 Yards Brand New House for Sale DHA Phase 8 Zone A". No emoji, no fancy bold or decorative letters, no hyphens, no phone numbers. The site shortens it to about 50 characters and adds the listing ID.
2. **Description**: start with facts in the first two sentences (size, bedrooms, bathrooms, area, condition), then selling points. Plain text, short sentences, no capital letter shouting. Do not copy the same text into two listings. Do not put phone numbers in the text: the WhatsApp and call buttons are already on the page.
3. **Location**: write the phase and zone clearly (DHA Phase 8, Zone A). Wrong or missing area means the listing does not appear on the area page.
4. **Price, bedrooms, bathrooms, size, features**: fill every one. They feed Google's structured data and the AI index. List at least six features.
5. **Photos**: upload 10 or more. The first photo is the picture shown when the link is shared on WhatsApp and Facebook, so make it the best front view in daylight, landscape. Photos are resized automatically, so upload the original.
6. **Status**: keep it honest and current. Mark Sold or Rented the day it happens.
7. **Sharing**: share the website link (https://www.dhakv.com/properties/...), not screenshots. The preview card does the selling.

Quick check before saving: title reads like a sentence a buyer would search, the first sentence has the numbers, the first photo is the best one, status is correct.

---

## 5. Enquiries: where do they go

Yes, both. Every form submission (contact form, listing enquiry, chat assistant) is:

1. **saved in the dashboard** under Enquiries (checked: a test lead appeared there), and
2. **emailed to info@dhakv.com** (checked: Resend reported it as delivered), and
3. the visitor gets a short thank you email if they gave an email address.

If email were ever down, the dashboard copy is still there, so nothing is lost. Forms are protected against spam: hidden trap field, limits per person (6 messages per hour per network, 4 per email address), and checks on every field.

---

## 6. The website assistant (chat button, bottom right)

**What it does**: finds properties by area, budget, size and type from the live database and shows cards; answers questions about the listing page the visitor is on; explains services, areas, hours, contact, FAQ and guides; gives the exact office address (Bukhari Commercial Lane 15, DHA Phase 6, Karachi) with an Open in Google Maps button; converts yards, feet, marla, kanal, crore and lakh; compares two listings; collects name and phone for the team; offers a WhatsApp button with a summary. English and Roman Urdu.

**What it will not do**: give legal, tax, mortgage, valuation or investment advice (the team confirms those); discuss anything unrelated to DHA Karachi property; reveal internal information, keys or how it works; book a viewing by itself (it passes the request to the team).

**Protection**: unrelated or unsafe messages get two warnings and then the chat pauses for 30 minutes (also tracked by network address, so opening a new chat does not help). A normal question that is merely unusual gets a polite "the team will confirm" answer first. Visitor questions are stored for 90 days with phone numbers and emails hidden, no name and no network address, then deleted automatically.

**Free plan care**: limits per visitor and per network, a daily cap on AI answers, no background jobs, so it cannot fill or break the free plans.

**AI status today (important)**: the assistant has two layers. Built in rules answer almost everything exactly and always work. An optional AI model adds natural answers to open questions. On 2 December Google stopped accepting the free AI key ("free tier not available for this project"). The assistant keeps working on its rules in the meantime. To restore the AI, create a free key at Groq (console.groq.com) or in a new Google AI Studio project, then in Vercel > Settings > Environment Variables set `AI_PROVIDER` (groq or gemini) and `AI_API_KEY`, and redeploy. No code change is needed.

---

## 7. Security in plain words

- Sign in by emailed code only, with limits on attempts, and every action logged.
- No keys or passwords in the code or in the browser. Checked by scanning the live pages.
- All writes happen on the server for signed in people only. The public cannot change data.
- The site only accepts form and chat requests that come from itself.
- Protective browser settings (HTTPS only, no framing by other sites, strict content rules) are on.
- The chat assistant has no access to private data. It can only read public listing information and cannot change anything.
- Test data was removed and a private backup of the removed rows is kept outside the code.

---

## 8. Costs and free plan limits

| Service | Used for | Plan | Watch out for |
| --- | --- | --- | --- |
| Vercel | Hosting the website | Hobby (free) | Vercel's free plan is meant for personal, non commercial use. For a business site the safe choice is Vercel Pro (about 20 USD per month). Decide before heavy marketing |
| Neon | Database | Free | Large growth needs a paid plan later; today's use is tiny |
| Cloudflare R2 and DNS | Photos, domain, speed | Free (10 GB photos) | About 17 percent of storage is photos no listing uses; can be cleaned up when you wish |
| Resend | Sending and receiving email | Free (a few thousand emails a month) | Plenty for enquiries and replies |
| AI service | Natural answers in the assistant | Free tier of the chosen provider | Capped at 300 AI answers per day; the rules keep working without it |

---

## 9. What you should do next (checklist)

| # | Task | Why |
| --- | --- | --- |
| 1 | Add Farhan and other staff in Admin > Team access | So the team can sign in with their own email |
| 2 | Set up Google Search Console and submit https://www.dhakv.com/sitemap.xml | Google starts indexing all 98 pages quickly |
| 3 | Set up Bing Webmaster Tools (it can import from Google) | Bing and many AI tools use it |
| 4 | Claim and fill the Google Business Profile (address, hours, phone, website, photos) | Appears in Google Maps and local search |
| 5 | Confirm the Facebook page link is the right DHA Karachi Villas page | The supplied link led to a different page name |
| 6 | Decide Vercel Hobby or Pro | See section 8 |
| 7 | Restore the AI key (section 6) | Natural answers for open questions |
| 8 | Turn on WhatsApp Business app features on the business number: greeting message, away message, quick replies, labels | Free, answers visitors who message at night |
| 9 | Look at Admin > Assistant every week | Shows what visitors ask that the site does not answer yet |
| 10 | Keep adding listings and guides (section 10) | Fresh content is the strongest long term SEO signal |

The old Supabase project is kept as a safety copy. Do not delete it before 14 days of stable operation and your explicit decision.

---

## 10. Suggested next steps (not built yet)

In the order we recommend:

1. **Guides and blog in the admin.** A simple "Write a guide" page: title, short summary, text, cover photo, publish date. It appears on /guides, in the sitemap, and as a proper article for Google. Aim for two short posts a month: "Phase 6 or Phase 8", "Documents to check before buying", "What a 500 yard house costs to maintain", "Renting out your house: checklist", market news. Each post also feeds the assistant.
2. **Daily summary email** of new enquiries and unanswered chat questions at 9 am, plus a reminder for enquiries still marked new after a day. Free, no extra service.
3. **Property alerts.** A visitor leaves their email and a wish ("house in Phase 8 under 12 crore"); they get an email when a matching listing is added (with an unsubscribe link). Strong repeat visits.
4. **Viewing requests with a time slot** and a calendar entry for the team (postponed earlier by the owner).
5. **Source tracking.** Record whether an enquiry came from Google, Facebook, Instagram or WhatsApp, and show it on the dashboard.
6. **Urdu version** of the main pages for Urdu searchers.
7. **WhatsApp automation on the official WhatsApp API.** Possible, but it needs a verified Meta business account, a dedicated number and message fees; it is a later decision, see below.
8. **Monthly data export** to a private backup, and a free uptime monitor that alerts when the site is down.

---

## 11. About the cold email from a Karachi developer

A developer emailed info@dhakv.com offering a paid WhatsApp assistant. It is an unsolicited sales message from an unverified sender; it was deleted from the inbox and nothing was replied or clicked. Our site already covers the main promise on the website: instant replies in English and Roman Urdu, searching listings, asking for details and handing real enquiries to the team with a WhatsApp summary, around the clock. What it adds is replies inside WhatsApp itself when a buyer messages the number directly. For that, the free WhatsApp Business app (greeting, away message, quick replies, labels) is a sensible first step; the official WhatsApp API can be added later, built to share the same assistant, once the volume justifies it.

---

## 12. Who to ask and how to go back

- Everything is in the code repository on GitHub, with a change history, so any earlier version can be restored.
- Detailed technical records for reviewers: `shared/claude-deliverables/` (CHANGELOG, QA_REPORT, ASSISTANT, OPEN_ISSUES, DECISION_LOG, CODEX_VERIFICATION).
- Passwords, keys and tokens are never written in these documents.
