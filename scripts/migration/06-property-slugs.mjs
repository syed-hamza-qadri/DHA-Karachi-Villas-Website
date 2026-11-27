// Adds readable public addresses (slugs) to every listing. Safe to run more than once; existing slugs are never changed.
// Usage: node scripts/migration/06-property-slugs.mjs [--dry-run]
// Needs NEON_DATABASE_URL (direct connection) in .env.local. Old code keeps working: the new column is optional.
import { createRequire } from "node:module"
import { fileURLToPath } from "node:url"
import path from "node:path"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..")
const require = createRequire(path.join(root, "package.json"))
const pg = require("pg")
process.loadEnvFile(path.join(root, ".env.local"))
const dry = process.argv.includes("--dry-run")

const slugify = (t) => t.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
const displayId = (id) => id.replace(/^\s*id\s*#?\s*/i, "").trim() || id
function makeSlug(title, id) {
  let head = slugify(title)
  if (head.length > 64) head = head.slice(0, 64).replace(/-[^-]*$/, "")
  const tail = slugify(displayId(id)) || "listing"
  return head ? `${head}-${tail}` : tail
}

const url = new URL(process.env.NEON_DATABASE_URL)
url.searchParams.set("sslmode", "verify-full")
const db = new pg.Client({ connectionString: url.toString() })
await db.connect()
try {
  await db.query("begin")
  await db.query("alter table public.properties add column if not exists slug text")
  const rows = (await db.query("select id, title, slug from public.properties order by created_at")).rows
  const taken = new Set(rows.filter((r) => r.slug).map((r) => r.slug))
  let changed = 0
  for (const r of rows) {
    if (r.slug) continue
    let slug = makeSlug(r.title, r.id), n = 2
    while (taken.has(slug)) slug = `${makeSlug(r.title, r.id)}-${n++}`
    taken.add(slug)
    await db.query("update public.properties set slug = $2 where id = $1", [r.id, slug])
    changed++
    console.log(`${r.id}  ->  ${slug}`)
  }
  await db.query("create unique index if not exists properties_slug_key on public.properties (slug)")
  if (dry) { await db.query("rollback"); console.log(`DRY RUN: ${changed} slugs would be written; nothing saved`) }
  else { await db.query("commit"); console.log(`Done: ${changed} slugs written, ${rows.length - changed} already had one`) }
} catch (e) {
  await db.query("rollback").catch(() => {})
  console.error("Rolled back:", String(e.message).replace(/npg_[A-Za-z0-9]+/g, "[redacted]"))
  process.exitCode = 1
} finally {
  await db.end()
}
