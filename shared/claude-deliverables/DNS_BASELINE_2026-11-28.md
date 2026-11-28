# DNS baseline before moving dhakv.com to Cloudflare

Recorded 2026-11-28 with public lookups (8.8.8.8) before any change. Registrar: Hostinger (public RDAP). Domain expires 2027-07-14. Current name servers: ns1.dns-parking.com and ns2.dns-parking.com.

| Type | Name | Value | Purpose |
| --- | --- | --- | --- |
| A | dhakv.com | 216.198.79.1 | Website (Vercel) |
| CNAME | www | 2c0987669ceacdbb.vercel-dns-017.com | Website (Vercel) |
| MX | dhakv.com | 10 receive-apne1.forge.rmta.net | Receiving mail (Resend) |
| MX | send | 10 feedback-smtp.ap-northeast-1.amazonses.com | Sending mail bounces (Resend) |
| TXT | dhakv.com | google-site-verification=6pb2nB1zZTLRiKSHQn17neUaDHvlv0TwFwYnx04ry78 | Google verification |
| TXT | send | v=spf1 include:amazonses.com ~all | SPF (Resend) |
| TXT | resend._domainkey | p=MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQDAbMQKdwuOpxCjE5QswfrMWyFHwyWhLXynYls838wrWw8WgeGuoImaBsOA2x5CQcnXFoU4Zykpzu7b92wF5bKbQaO7rKyqZJGmZv9coKtrAo19zWPajAB5HFRh8Xn0YQLMy2qLrg/eEeSUUZObZTE7Cw4ZygIA+df56R9t3opfEwIDAQAB | DKIM (Resend) |
| TXT | _dmarc | v=DMARC1; p=none; | DMARC |
| TXT | _vercel (two records) | vc-domain-verify=... | Vercel domain verification |

Cloudflare's scan (2026-11-28) found 10 records: 1 A, 1 CNAME, 2 MX, 6 TXT. All nine rows above are present, plus the two _vercel records. Nothing from the baseline is missing.

Settings chosen in Cloudflare (Free plan, $0):
- The A and www records are **DNS only** (grey cloud), not proxied, because the site is hosted on Vercel and double proxying can cause certificate and redirect problems. Mail records are always DNS only.
- Bot Preference Sync is **off**, so Cloudflare does not add lines to robots.txt (the site keeps full control of it). AI search, training and agent access stay on "Allow".
- Cloudflare name servers assigned to the zone: bart.ns.cloudflare.com and gracie.ns.cloudflare.com.

Rollback: at Hostinger set the name servers back to ns1.dns-parking.com and ns2.dns-parking.com.
