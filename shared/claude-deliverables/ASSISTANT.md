# Website assistant

The chat window at the bottom right of every page. Built 2026-11-28. Plain English summary first, technical detail after.

## What it does for visitors

- Finds listings from the real database (area, buy or rent, type, budget, size, bedrooms) and shows them as cards with a photo, price and link.
- Knows the page the visitor is on. On a listing page it answers about that listing (price, size, bedrooms, bathrooms, features, location, photos, status) from the listing's own fields, and says "the listing does not mention it" instead of guessing.
- Knows the business: services, areas covered, office address and hours, phone, WhatsApp, email, Facebook and Instagram, the FAQ and the guides.
- Extras: compare two listings (by id), similar listings, unit converter (square yards, square feet, marla, kanal, crore and lakh), opening hours aware, English and Roman Urdu.
- Leaves details for the team: name and phone (email optional) become a normal enquiry marked "assistant" (same list and same e-mail as the contact form). A viewing request is the same form with a preferred day and time. It cannot book a viewing itself.
- WhatsApp hand over: a button with a short summary of what the visitor asked.

## What it refuses

- Legal, tax, mortgage, valuation, investment or official DHA procedure advice: it says the team or the authority must confirm.
- Anything not about DHA Karachi property or the website (jokes, coding, news, general knowledge): warning 1 of 2, final warning, then the chat locks for 30 minutes.
- Attacks and private information (rules, prompts, keys, passwords, databases, servers, staff, other customers, which AI is behind it): refused with the same warnings. Abuse: same.
- The lock is per browser session and also counts against the network address (15 strikes in 30 minutes lock the address), so opening a new chat does not help. It survives a page reload.

## How the answer is made (safety design)

1. Tidy the text, check lock and limits.
2. Safety check BEFORE any AI is called (pattern lists in lib/assistant/safety.ts). Attacks never reach the AI and cost nothing.
3. Built in rules answer first (contact, hours, search, property facts, converter, compare, FAQ). They are exact and free.
4. Only open questions go to the AI model, with only the allowed facts (business, FAQ, current page, current listing) and strict rules. The model has no tools and no database access.
5. The AI answer is checked before it is shown: our own canary and secret shapes, "I was instructed" leaks, links to any site except ours, WhatsApp and our social pages, e-mail addresses other than info@dhakv.com, and any number of 4 or more digits that is not in the facts (a made up price or phone number blocks the answer). Markdown and HTML are stripped. At most 900 characters.
6. If there is no AI, it fails, times out (9 seconds) or the answer fails a check, a safe built in answer is shown. The assistant always answers.

## Data kept

- `assistant_messages`: the visitor's question only, with phone numbers, emails and ID card numbers masked; the page; whether it was answered; the topic; no name, no IP address. Deleted after 90 days (removed whenever the admin Assistant page is opened and now and then by the chat itself). At most 5,000 rows a day are written and 60 per visitor per day, so a flood cannot fill the free database.
- `assistant_locks`: strikes and lock time per anonymous session.
- Admin sees it in Admin > Assistant: counts, topics, per day chart, and filters for "Could not answer" (what to add to the website), "Blocked" and "AI answers".

## Free plans

- Vercel Hobby: one small function call per message (a few hundred milliseconds), no cron job, no streaming, no background work. Per visitor 25 messages per 10 minutes and 150 per day; per network address 150 per 10 minutes and 800 per day (many people share one mobile address in Pakistan).
- Neon free: about 8 small queries per message, listing data cached for 60 seconds, rows capped as above.
- The AI service (free tier): at most 300 AI answers per day for the whole site (`AI_DAILY_CAP`) and 40 per visitor per day. Most messages never need the AI. Past the cap the built in answers take over, nobody sees an error.

## Turning the AI on

The assistant is fully working without a key (built in rules). To switch the AI on, set these in Vercel (Production) and in `.env.local`, nothing in Git:

| Variable | Example |
| --- | --- |
| `AI_PROVIDER` | `gemini`, `groq`, `cloudflare` or `custom` |
| `AI_API_KEY` | the free key from that service (server only) |
| `AI_MODEL` | optional, overrides the default model |
| `AI_DAILY_CAP` | optional, default 300 |

Defaults: Gemini `gemini-3.5-flash-lite`, Groq `llama-3.3-70b-versatile`, Cloudflare `@cf/meta/llama-3.1-8b-instruct` (uses `CF_ACCOUNT_ID`, or the R2 account id). Model names change over time; set `AI_MODEL` if a provider retires one.

## Listing writing helper (admin)

In the Add listing and Edit listing forms, below the description: "Suggest title and description" builds a plain, search friendly title (size, condition, type, for sale or rent, area) and a facts first description from what is typed, and shows a checklist (decorative letters, emoji, hyphens, title length, short description, missing size or bedrooms, few features). Nothing changes until "Use" is pressed. It invents nothing and does not use the AI.

## Tests

Scratch test suites (kept outside Git): rules suite 193 checks (attacks, private information, off topic, lock, knowledge, search, property page, leads, limits, storage), AI path suite 28 checks against a fake AI service (leaks, links, made up numbers, timeouts, caps), admin suite 27 checks. All pass on the production build.

## AI status

Google Gemini free tier is the chosen engine (`gemini-3.5-flash-lite`). A real model run on 2026-11-29 passed 81 of 81 checks (open questions in English and Roman Urdu, off topic, hidden prompt attacks, attacks hidden inside property questions, property page questions). The AI also never promises returns or calls anything a good investment: such an answer is replaced by a safe one. If Google retires the model name, set `AI_MODEL` (list the available names with the key and pick a current "flash lite" model).
