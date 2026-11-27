// Pre-loads every property photo into the CDN so the first real visitor gets it instantly.
// Usage (after a production deploy):  node scripts/warm-media-cache.mjs https://www.dhakv.com
// It reads the public property pages, finds every /media image URL and requests the sizes visitors actually use (480 and 960 px).
const base = (process.argv[2] || "").replace(/\/$/, "")
if (!/^https:\/\//.test(base)) { console.error("Give the site address, e.g. node scripts/warm-media-cache.mjs https://www.dhakv.com"); process.exit(1) }
const html = async (p) => (await fetch(base + p)).text()
const pages = ["/properties", ...new Set((await html("/sitemap.xml")).match(/\/properties\/[^<"]+/g) ?? [])]
const urls = new Set()
for (const p of pages) {
  const t = await html(p.startsWith("http") ? new URL(p).pathname : p).catch(() => "")
  for (const m of t.matchAll(/\/media\/(?:variants|uploads)\/[A-Za-z0-9._\-/%]+?\/(?:480|960|1600)\.webp/g)) {
    const root = m[0].replace(/\/(?:480|960|1600)\.webp$/, "")
    urls.add(`${root}/480.webp`); urls.add(`${root}/960.webp`)
  }
}
const list = [...urls]
console.log(`Warming ${list.length} images through ${base} ...`)
let done = 0, failed = 0
const worker = async () => { while (list.length) { const u = list.pop(); try { const r = await fetch(base + u); await r.arrayBuffer(); if (!r.ok) failed++ } catch { failed++ } if (++done % 100 === 0) console.log(`${done} done`) } }
await Promise.all(Array.from({ length: 8 }, worker))
console.log(`Finished. ${done} requested, ${failed} failed.`)
