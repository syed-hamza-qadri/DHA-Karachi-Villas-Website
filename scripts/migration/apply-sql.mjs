#!/usr/bin/env node
/**
 * Applies one additive SQL file from scripts/migration/sql to Neon (direct URL) in a single transaction.
 *   node scripts/migration/apply-sql.mjs 002_dashboard.sql
 * Reads NEON_DATABASE_URL from .env.local. Files must be idempotent (IF NOT EXISTS). Prints no secrets.
 */
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import pg from "pg"

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..")
try { process.loadEnvFile(path.join(ROOT, ".env.local")) } catch { /* env may already be set */ }
const name = process.argv[2]
if (!name || !/^[0-9A-Za-z_]+\.sql$/.test(name)) { console.error("Usage: node scripts/migration/apply-sql.mjs <file.sql>"); process.exit(1) }
const sql = fs.readFileSync(path.join(ROOT, "scripts", "migration", "sql", name), "utf8")
const u = new URL(process.env.NEON_DATABASE_URL); u.searchParams.set("sslmode", "verify-full")
const c = new pg.Client({ connectionString: u.toString() })
await c.connect()
try {
  await c.query("BEGIN")
  await c.query(sql)
  await c.query("COMMIT")
  const t = (await c.query("select table_name from information_schema.tables where table_schema='public' order by 1")).rows.map((r) => r.table_name)
  console.log(`Applied ${name}. Tables now: ${t.join(", ")}`)
} catch (e) {
  await c.query("ROLLBACK").catch(() => {})
  console.error("Rolled back:", String(e.message).replace(/npg_[A-Za-z0-9]+/g, "[redacted]"))
  process.exitCode = 1
} finally {
  await c.end()
}
