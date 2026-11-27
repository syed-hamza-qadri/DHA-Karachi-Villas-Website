# Media speed: what is done and the one step that remains

Last updated: 2026-11-27. Owner: Claude. Reviewer: Codex.

## Where the time goes

| Situation | Time | Why |
| --- | --- | --- |
| Photo already in the visitor's browser | 0 ms | Cached for one year (immutable) |
| Photo already in the CDN (Vercel) | tens of ms | Edge cache HIT |
| Photo nobody has requested yet in that region | 0.4 to 2.6 s measured | CDN miss: edge function signs a request to R2 (Asia Pacific) and streams it back |
| Switching photos on a property page | 6 to 8 ms measured locally | Whole gallery is fetched and decoded in the background |

So the only slow case left is the first request for a never-seen photo. Two measures remove it.

## Done in code (no action needed)

1. **Gallery pre-decode** (components/property-detail.tsx): every photo is loaded in the background after the first one is shown, neighbours first.
2. **Edge gateway** (/media runs on the edge runtime): instant start, close to the visitor.
3. **Auto-warm on upload** (lib/warm-client.ts): when the admin uploads photos, the admin's browser requests the 480 and 960 px sizes once, which fills the CDN for that region (Pakistan).
4. **Warm script for the existing 70 listings** (scripts/warm-media-cache.mjs): run once after go-live.

```powershell
node scripts/warm-media-cache.mjs https://www.dhakv.com
```

## The remaining step: serve media from Cloudflare (what large sites do)

Cloudflare's own documentation says the free r2.dev address is for development and is rate limited, and that caching needs a custom domain. A Worker on workers.dev does not help either, because Cloudflare's cache is not active there. So the production-grade setup is:

`media.dhakv.com` (custom domain on the R2 bucket) -> Cloudflare CDN cache -> every photo is served from a Cloudflare data centre near the visitor, with no function in between and no request limit.

This needs dhakv.com to use Cloudflare DNS. Current state (checked 2026-11-27 with nslookup):

| Item | Value |
| --- | --- |
| Name servers | ns1.dns-parking.com, ns2.dns-parking.com (registrar DNS, not Cloudflare) |
| Mail receiving (MX) | receive-apne1.forge.rmta.net (Resend) |
| Website | www.dhakv.com points to Vercel |

### Steps (owner approves each; about 30 minutes; email must not be interrupted)

1. Cloudflare dashboard, Add a site, dhakv.com, Free plan. Cloudflare scans and imports existing DNS records.
2. **Compare the imported list with the current records at the registrar** before continuing. Every record must be present: the Vercel records for the website, the Resend MX, SPF (TXT) and DKIM records, and any others. Add any missing one by hand. Set the Vercel and Resend records to **DNS only** (grey cloud), not proxied.
3. At the registrar, replace the two name servers with the two Cloudflare gave. Wait until Cloudflare shows the site Active (usually under an hour).
4. R2 bucket dhakv-media, Settings, Custom Domains, add media.dhakv.com.
5. Cloudflare, Caching, Cache Rules: for hostname media.dhakv.com set "Eligible for cache", Edge TTL one year, Browser TTL one year. Turn on Smart Tiered Cache.
6. Vercel, project environment variable NEXT_PUBLIC_MEDIA_BASE_URL = https://media.dhakv.com (the site and the security policy already follow this value). Redeploy.
7. Check a property page: photos load from media.dhakv.com and the response header cf-cache-status shows HIT on the second request.
8. Keep the /media gateway as a fallback; do not enable the r2.dev public address.

Rollback: remove the environment variable and redeploy; the site goes back to /media. DNS can be moved back by restoring the two old name servers.

Risk to manage: step 2. A missing mail record would stop email sending or receiving. Nothing else in the site depends on this change.

## Not done, and why

- **AVIF copies of every photo** would cut bytes by about a quarter, but the delay users feel is the first-request wait, not file size (69 KB average). Do it after the CDN step if wanted.
- **Moving the CDN step into code** is not possible: it needs the owner's Cloudflare and registrar logins.
