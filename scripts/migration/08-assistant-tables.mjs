// Creates the tables behind the website assistant. Safe to run more than once.
// Usage: node scripts/migration/08-assistant-tables.mjs [--dry-run]
// assistant_messages keeps only the visitor's question (phone numbers and emails are masked before saving), the page it was asked on,
// and whether it could be answered. Rows older than 90 days are deleted by the application.
// assistant_locks remembers strikes and the 30 minute chat lock per anonymous browser session.
import { createRequire } from "node:module"
import { fileURLToPath } from "node:url"
import path from "node:path"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..")
const require = createRequire(path.join(root, "package.json"))
const pg = require("pg")
process.loadEnvFile(path.join(root, ".env.local"))
const dry = process.argv.includes("--dry-run")

const url = new URL(process.env.NEON_DATABASE_URL)
url.searchParams.set("sslmode", "verify-full")
const db = new pg.Client({ connectionString: url.toString() })
await db.connect()
try {
  await db.query("begin")
  await db.query(`create table if not exists public.assistant_messages (
    id bigserial primary key,
    at timestamptz not null default now(),
    session_hash text not null,
    page text,
    question text not null,
    flag text,
    source text not null,
    answered boolean not null default true,
    intent text
  )`)
  await db.query("create index if not exists assistant_messages_at_idx on public.assistant_messages (at desc)")
  await db.query("create index if not exists assistant_messages_session_idx on public.assistant_messages (session_hash, at desc)")
  await db.query(`create table if not exists public.assistant_locks (
    session_hash text primary key,
    strikes integer not null default 0,
    locked_until timestamptz,
    last_strike_at timestamptz,
    updated_at timestamptz not null default now()
  )`)
  if (dry) { await db.query("rollback"); console.log("DRY RUN: nothing saved") }
  else { await db.query("commit"); console.log("Done: assistant_messages and assistant_locks are ready") }
} catch (e) {
  await db.query("rollback").catch(() => {})
  console.error("Rolled back:", String(e.message).replace(/npg_[A-Za-z0-9]+/g, "[redacted]"))
  process.exitCode = 1
} finally {
  await db.end()
}
