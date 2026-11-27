#!/usr/bin/env node
/**
 * PHASE 4a - Apply the additive application schema to Neon, backfill area_slug, seed admin users,
 * and record migrated media (originals + variants) for the storage meter.
 *
 *   node scripts/migration/05-neon-app-schema.mjs --backup "<backup folder>" [--skip-media]
 *
 * Reads NEON_DATABASE_URL (direct) and optional ADMIN_EMAILS (comma list, seeded as owners) from .env.local.
 * Idempotent. Never alters the verified import columns. Prints no secrets.
 */
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import pg from "pg"
import { detectArea } from "../../lib/locations.ts"

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..")
try { process.loadEnvFile(path.join(ROOT, ".env.local")) } catch { /* env may already be set */ }
const args = process.argv.slice(2)
const opt = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined }
const backup = opt("--backup")
const url = process.env.NEON_DATABASE_URL
if (!url) { console.error("NEON_DATABASE_URL missing"); process.exit(1) }
const u = new URL(url); u.searchParams.set("sslmode", "verify-full")
const c = new pg.Client({ connectionString: u.toString() })
await c.connect()
try {
  await c.query("BEGIN")
  await c.query(fs.readFileSync(path.join(ROOT, "scripts", "migration", "sql", "001_app_schema.sql"), "utf8"))

  // area_slug backfill from the free-text location (only where not yet set)
  const props = (await c.query("select id, location from public.properties where area_slug is null")).rows
  let mapped = 0
  const unmapped = []
  for (const p of props) {
    const slug = detectArea(p.location)
    if (slug) { await c.query("update public.properties set area_slug=$1 where id=$2", [slug, p.id]); mapped++ } else unmapped.push(p.location?.trim())
  }
  console.log(`area_slug: mapped ${mapped} of ${props.length}; unmapped ${unmapped.length}`, unmapped.length ? JSON.stringify([...new Set(unmapped)]) : "")

  // admin owners
  const emails = (process.env.ADMIN_EMAILS || "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean)
  for (const e of emails) await c.query("insert into public.admin_users(email, role) values ($1,'owner') on conflict (email) do nothing", [e])
  console.log(`admin_users seeded from ADMIN_EMAILS: ${emails.length}`)

  // media accounting
  if (backup && !args.includes("--skip-media")) {
    const map = JSON.parse(fs.readFileSync(path.join(backup, "r2-mapping.json"), "utf8"))
    const rows = Object.entries(map).map(([key, v]) => ({ key, kind: "original", bytes: v.size, width: null, height: null }))
    const vf = path.join(backup, "r2-variants.json")
    if (fs.existsSync(vf)) {
      for (const [key, v] of Object.entries(JSON.parse(fs.readFileSync(vf, "utf8")))) rows.push({ key, kind: "variant", bytes: v.bytes, width: v.width, height: v.height })
    }
    for (let i = 0; i < rows.length; i += 500) {
      await c.query(
        "insert into public.media(key,kind,bytes,width,height) select key,kind,bytes,width,height from jsonb_to_recordset($1::jsonb) as t(key text,kind text,bytes bigint,width int,height int) on conflict (key) do update set bytes=excluded.bytes, width=excluded.width, height=excluded.height",
        [JSON.stringify(rows.slice(i, i + 500))],
      )
    }
    const t = (await c.query("select kind, count(*)::int n, sum(bytes)::bigint b from public.media group by kind order by 1")).rows
    console.log("media rows:", JSON.stringify(t))
  }
  await c.query("COMMIT")
  console.log("Schema applied (committed).")
} catch (e) {
  await c.query("ROLLBACK").catch(() => {})
  console.error("Aborted and rolled back:", String(e.message).replace(/npg_[A-Za-z0-9]+/g, "[redacted]"))
  process.exitCode = 1
} finally {
  await c.end()
}
