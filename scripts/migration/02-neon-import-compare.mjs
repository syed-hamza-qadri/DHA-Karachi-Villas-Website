#!/usr/bin/env node
/**
 * PHASE 2 - Import the verified Supabase backup into Neon and compare every row.
 *
 *   node scripts/migration/02-neon-import-compare.mjs --backup "<backup folder>" [--compare-only]
 *
 * - Reads NEON_DATABASE_URL (direct, non-pooled) from .env.local. Never prints it.
 * - Reads only the backup folder (outside Git). Never connects to Supabase.
 * - Creates public.properties from schema-reconstructed.sql with ONE deliberate change (D-12):
 *   the stale nextval() default on "id" is removed. All other types are kept exactly (D-11: price stays text).
 * - Refuses to run if the table already exists (never drops or overwrites anything).
 * - Compare: row count, id set, and every column of every row; writes neon-compare-report.json next to the backup.
 * Exit code 0 only when there are zero mismatches.
 */
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import pg from "pg"

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..")
const args = process.argv.slice(2)
const opt = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined }
const compareOnly = args.includes("--compare-only")

try { process.loadEnvFile(path.join(ROOT, ".env.local")) } catch { /* handled below */ }
const url = process.env.NEON_DATABASE_URL
if (!url) { console.error("NEON_DATABASE_URL is not set in .env.local"); process.exit(1) }
const backup = opt("--backup")
if (!backup) { console.error('Pass --backup "<backup folder>"'); process.exit(1) }
const rel = path.relative(ROOT, path.resolve(backup))
if (!rel.startsWith("..") && !path.isAbsolute(rel)) { console.error("Backup must be outside the repository."); process.exit(1) }

const dataFile = path.join(backup, "data", "public.properties.jsonl")
const schemaFile = path.join(backup, "schema-reconstructed.sql")
const srcRows = fs.readFileSync(dataFile, "utf8").trim().split("\n").map((l) => JSON.parse(l))

const newClient = () => {
  const u = new URL(url)
  u.searchParams.set("sslmode", "verify-full")
  return new pg.Client({ connectionString: u.toString(), connectionTimeoutMillis: 30000 })
}
const scrub = (t) => String(t).replace(/npg_[A-Za-z0-9]+/g, "[redacted]")

async function importData() {
  let ddl = fs.readFileSync(schemaFile, "utf8")
  const before = ddl
  ddl = ddl.replace(/ DEFAULT nextval\('[^']*'::regclass\)/, "") // D-12
  if (ddl === before) console.log("note: no nextval default found on id (nothing to drop)")
  const c = newClient()
  await c.connect()
  try {
    const exists = (await c.query("select to_regclass('public.properties') as t")).rows[0].t
    if (exists) throw new Error("public.properties already exists in Neon; refusing to touch it. Use --compare-only.")
    await c.query("BEGIN")
    await c.query(ddl)
    const res = await c.query(
      "insert into public.properties select * from jsonb_populate_recordset(null::public.properties, $1::jsonb)",
      [JSON.stringify(srcRows)],
    )
    if (res.rowCount !== srcRows.length) throw new Error(`Inserted ${res.rowCount}, expected ${srcRows.length}; rolled back`)
    await c.query("COMMIT")
    console.log(`Imported ${res.rowCount} rows into Neon public.properties (committed).`)
  } catch (e) {
    await c.query("ROLLBACK").catch(() => {})
    throw e
  } finally {
    await c.end()
  }
}

// Timestamps: compare the exact instant and the microsecond digits (offset notation may differ).
const tsKey = (v) => {
  const m = String(v).match(/^(\d{4}-\d\d-\d\d)[ T](\d\d:\d\d:\d\d)(\.\d+)?([+-]\d\d(?::?\d\d)?|Z)?$/)
  if (!m) return String(v)
  const frac = (m[3] || ".").slice(1).padEnd(6, "0")
  const off = !m[4] || m[4] === "Z" ? "+00:00" : m[4].length === 3 ? `${m[4]}:00` : m[4].includes(":") ? m[4] : `${m[4].slice(0, 3)}:${m[4].slice(3)}`
  return `${new Date(`${m[1]}T${m[2]}${off}`).getTime()}.${frac}`
}
const norm = (col, v) => (v === null || v === undefined ? null : col === "created_at" ? tsKey(v) : JSON.stringify(v))

async function compare() {
  const c = newClient()
  await c.connect()
  let dst
  try {
    await c.query("SET TIME ZONE 'UTC'")
    dst = (await c.query("select row_to_json(t)::text as j from public.properties t order by id")).rows.map((r) => JSON.parse(r.j))
  } finally {
    await c.end()
  }
  const report = { comparedAt: new Date().toISOString(), sourceRows: srcRows.length, neonRows: dst.length, missingInNeon: [], extraInNeon: [], fieldMismatches: [], columnsCompared: 0 }
  const dMap = new Map(dst.map((r) => [r.id, r]))
  const sMap = new Map(srcRows.map((r) => [r.id, r]))
  const cols = Object.keys(srcRows[0])
  report.columnsCompared = cols.length
  for (const id of sMap.keys()) if (!dMap.has(id)) report.missingInNeon.push(id)
  for (const id of dMap.keys()) if (!sMap.has(id)) report.extraInNeon.push(id)
  const extraCols = Object.keys(dst[0] || {}).filter((k) => !cols.includes(k))
  for (const [id, s] of sMap) {
    const d = dMap.get(id)
    if (!d) continue
    for (const col of cols) {
      if (norm(col, s[col]) !== norm(col, d[col])) report.fieldMismatches.push({ id, column: col })
    }
  }
  report.neonOnlyColumns = extraCols
  report.pass = report.sourceRows === report.neonRows && !report.missingInNeon.length && !report.extraInNeon.length && !report.fieldMismatches.length
  fs.writeFileSync(path.join(backup, "neon-compare-report.json"), JSON.stringify(report, null, 2))
  console.log(`Compare: source ${report.sourceRows} rows, Neon ${report.neonRows} rows, ${cols.length} columns each`)
  console.log(`  missing in Neon: ${report.missingInNeon.length} | extra in Neon: ${report.extraInNeon.length} | field mismatches: ${report.fieldMismatches.length}`)
  console.log(report.pass ? "RESULT: PASS (zero mismatches)" : "RESULT: FAIL (see neon-compare-report.json)")
  return report.pass
}

;(async () => {
  if (!compareOnly) await importData()
  const ok = await compare()
  process.exit(ok ? 0 : 2)
})().catch((e) => { console.error("Aborted:", scrub(e.message)); process.exit(1) })
