#!/usr/bin/env node
/**
 * PHASE 1 - READ-ONLY Supabase audit + backup.
 *
 * Safety guarantees
 *  - The whole database session is `BEGIN READ ONLY` (Postgres itself rejects any write).
 *  - Storage is only read (HTTP GET). Nothing is deleted, moved or overwritten in Supabase.
 *  - Credentials are read from `.env.local` (git-ignored) and are never printed or written to disk.
 *  - Output goes OUTSIDE the repository (default: ~/Documents/DHA-Karachi-Villas-Backups/YYYY-MM-DD).
 *
 * Usage (from the repo root):
 *   node scripts/migration/01-supabase-backup.mjs --audit-only        # schema/policy/counts only, no data, no images
 *   node scripts/migration/01-supabase-backup.mjs                     # full audit + data export + image download
 *   node scripts/migration/01-supabase-backup.mjs --skip-download     # audit + data export, no image download
 *   node scripts/migration/01-supabase-backup.mjs --out "D:\\Backups\\dha"
 *   node scripts/migration/01-supabase-backup.mjs --verify "<backup folder>"   # re-hash a finished backup
 *
 * Required env (in .env.local):  SUPABASE_DB_URL
 * Optional env:                  NEXT_PUBLIC_SUPABASE_URL (storage host; auto-detected from image URLs if absent)
 *                                SUPABASE_SERVICE_ROLE_KEY (only needed if a bucket is PRIVATE; used for GET only)
 */
import crypto from "node:crypto"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { execSync } from "node:child_process"
import { Readable } from "node:stream"
import { pipeline } from "node:stream/promises"
import { fileURLToPath } from "node:url"
import pg from "pg"

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..")
const args = process.argv.slice(2)
const flag = (name) => args.includes(name)
const opt = (name) => {
  const i = args.indexOf(name)
  return i >= 0 ? args[i + 1] : undefined
}

// Supabase-managed schemas: we count rows in some of them but only EXPORT user schemas.
const MANAGED_SCHEMAS = new Set([
  "auth", "storage", "realtime", "vault", "pgsodium", "pgsodium_masks", "extensions", "graphql",
  "graphql_public", "net", "supabase_functions", "supabase_migrations", "cron", "pgbouncer",
  "_analytics", "_realtime", "pgtle", "information_schema", "pg_catalog", "pg_toast", "pgmq", "topology",
])
const COUNT_ONLY_SCHEMAS = new Set(["auth", "storage"])

const secrets = []
const scrub = (text) => secrets.reduce((t, s) => (s ? String(t).split(s).join("[redacted]") : t), String(text))
const log = (...m) => console.log(...m)
const sha256File = (file) =>
  new Promise((resolve, reject) => {
    const h = crypto.createHash("sha256")
    fs.createReadStream(file).on("data", (c) => h.update(c)).on("end", () => resolve(h.digest("hex"))).on("error", reject)
  })

function loadEnv() {
  for (const f of [".env.local", ".env"]) {
    const p = path.join(REPO_ROOT, f)
    if (fs.existsSync(p)) {
      try { process.loadEnvFile(p) } catch (e) { console.error(`Could not parse ${f}: ${e.message}`) }
    }
  }
  for (const k of ["SUPABASE_DB_URL", "SUPABASE_SERVICE_ROLE_KEY"]) if (process.env[k]) secrets.push(process.env[k])
  try {
    const u = new URL(process.env.SUPABASE_DB_URL || "")
    if (u.password) secrets.push(decodeURIComponent(u.password), u.password)
  } catch { /* ignore */ }
}

// ---------------------------------------------------------------- verify mode
async function verify(dir) {
  const file = path.join(dir, "checksums.json")
  if (!fs.existsSync(file)) throw new Error("checksums.json not found in that folder")
  const sums = JSON.parse(fs.readFileSync(file, "utf8"))
  let bad = 0
  let n = 0
  for (const [rel, info] of Object.entries(sums.files)) {
    n++
    const p = path.join(dir, rel)
    if (!fs.existsSync(p)) { bad++; log(`MISSING  ${rel}`); continue }
    const size = fs.statSync(p).size
    const hash = await sha256File(p)
    if (size !== info.size || hash !== info.sha256) { bad++; log(`MISMATCH ${rel}`) }
  }
  log(bad === 0 ? `OK: ${n} files verified.` : `FAILED: ${bad} of ${n} files differ.`)
  process.exit(bad === 0 ? 0 : 2)
}

// ---------------------------------------------------------------- helpers
const q = (ident) => `"${String(ident).replace(/"/g, '""')}"`
const qt = (schema, name) => `${q(schema)}.${q(name)}`
const winSafe = (s) => s.replace(/[<>:"|?*\u0000-\u001f]/g, "_")

function parseStorageUrl(raw) {
  if (typeof raw !== "string" || !raw) return { kind: "empty" }
  if (raw.startsWith("/") || raw.startsWith("data:")) return { kind: "local", raw }
  let u
  try { u = new URL(raw) } catch { return { kind: "invalid", raw } }
  const m = u.pathname.match(/^\/storage\/v1\/object\/(?:public|sign|authenticated)\/([^/]+)\/(.+)$/)
  if (m) return { kind: "supabase", host: u.host, bucket: decodeURIComponent(m[1]), objectPath: decodeURIComponent(m[2]) }
  return { kind: "external", host: u.host, raw }
}

function csvCell(v) {
  const s = v === null || v === undefined ? "" : String(v)
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

let activeClient = null
async function section(report, name, fn) {
  // A SAVEPOINT keeps one failed query (e.g. no permission on a schema) from aborting the whole read-only transaction.
  try {
    if (activeClient) await activeClient.query("SAVEPOINT s")
    const out = await fn()
    if (activeClient) await activeClient.query("RELEASE SAVEPOINT s")
    return out
  } catch (e) {
    if (activeClient) await activeClient.query("ROLLBACK TO SAVEPOINT s").catch(() => {})
    const msg = scrub(e.message)
    report.warnings.push(`Section "${name}" failed: ${msg}`)
    log(`  ! ${name}: ${msg}`)
    return null
  }
}

// pg-compatible shim that sends each query through `supabase db query --remote=<ref> --read-only`.
// Authentication is the owner's own CLI login; no secret is read, printed or stored by this script.
function makeCliClient(ref) {
  const lit = (v) => (Array.isArray(v) ? `ARRAY[${v.map(lit).join(",")}]::text[]` : `'${String(v).replace(/'/g, "''")}'`)
  return {
    async end() {},
    async query(sql, params = []) {
      if (/^\s*(BEGIN|SAVEPOINT|RELEASE|ROLLBACK)/i.test(sql)) return { rows: [] } // every CLI call is its own read-only transaction
      const text = sql.replace(/\$(\d+)/g, (_, n) => lit(params[Number(n) - 1]))
      const tmp = path.join(os.tmpdir(), `dha-q-${process.pid}-${crypto.randomBytes(4).toString("hex")}.sql`)
      fs.writeFileSync(tmp, text)
      try {
        const out = execSync(`npx --yes supabase db query --remote=${ref} --read-only --output-format json --file "${tmp}"`, {
          encoding: "utf8", maxBuffer: 512 * 1024 * 1024, timeout: 180000, stdio: ["ignore", "pipe", "pipe"],
        })
        // The CLI prints a plain JSON array in a normal terminal and an object with `rows` when it detects an AI agent.
        const start = out.search(/^[[{]/m)
        if (start < 0) throw new Error("Unexpected CLI output (no JSON found)")
        const parsed = JSON.parse(out.slice(start))
        return { rows: Array.isArray(parsed) ? parsed : parsed.rows || [] }
      } catch (e) {
        // The CLI reports SQL/permission errors on stdout; surface a short, scrubbed excerpt.
        const body = String(e.stdout || "").replace(/\s+/g, " ").slice(0, 400)
        throw new Error(`CLI query failed: ${body || e.message.split("\n")[0]}`)
      } finally {
        fs.rmSync(tmp, { force: true })
      }
    },
  }
}
// name[] columns can arrive as a "{a,b}" string from some transports.
const asList = (v) => (Array.isArray(v) ? v : typeof v === "string" ? v.replace(/^\{|\}$/g, "").split(",").filter(Boolean) : [])

// ---------------------------------------------------------------- main
async function main() {
  loadEnv()
  const verifyDir = opt("--verify")
  if (verifyDir) return verify(path.resolve(verifyDir))

  const auditOnly = flag("--audit-only")
  const skipDownload = flag("--skip-download") || auditOnly
  const concurrency = Number(opt("--concurrency") || 6)

  // Transport: either the owner's logged-in Supabase CLI (`--via-cli <project-ref>`, no DB password needed)
  // or a direct connection string in .env.local (SUPABASE_DB_URL).
  const cliRef = opt("--via-cli")
  if (cliRef !== undefined && !/^[a-z0-9]{15,30}$/.test(cliRef)) {
    console.error("--via-cli needs a Supabase project ref (letters and digits), e.g. --via-cli abcdefghijklmnopqrst")
    process.exit(1)
  }
  const dbUrlRaw = process.env.SUPABASE_DB_URL
  if (!cliRef && !dbUrlRaw) {
    console.error(
      "No database access configured.\nEither run `npx supabase login` and use --via-cli <project-ref>, or add SUPABASE_DB_URL to .env.local yourself " +
        "(Supabase Dashboard > Connect > Session pooler string). Do not paste it into chat. See scripts/migration/README.md.",
    )
    process.exit(1)
  }

  const date = new Date().toISOString().slice(0, 10)
  const outDir = path.resolve(opt("--out") || path.join(os.homedir(), "Documents", "DHA-Karachi-Villas-Backups", date))
  const rel = path.relative(REPO_ROOT, outDir)
  if (!rel.startsWith("..") && !path.isAbsolute(rel)) {
    console.error("Refusing to write the backup inside the repository. Choose --out outside the repo.")
    process.exit(1)
  }
  fs.mkdirSync(outDir, { recursive: true })

  const report = { startedAt: new Date().toISOString(), warnings: [], findings: [], failures: [] }

  let client
  if (cliRef) {
    client = makeCliClient(cliRef)
    log(`Using logged-in Supabase CLI against project ${cliRef} (each query runs in its own READ ONLY transaction).`)
  } else {
    // Strip sslmode so pg does not apply verify-full against Supabase's private CA; TLS is still enforced.
    const dbUrl = new URL(dbUrlRaw)
    dbUrl.searchParams.delete("sslmode")
    client = new pg.Client({ connectionString: dbUrl.toString(), ssl: { rejectUnauthorized: false } })
    await client.connect()
    await client.query("BEGIN READ ONLY ISOLATION LEVEL REPEATABLE READ")
    log("Connected. Session is READ ONLY (repeatable-read snapshot).")
  }
  activeClient = client

  const audit = {}
  const one = async (sql, params) => (await client.query(sql, params)).rows

  // ---- identity / safety proof
  audit.session = (
    await one(`select current_setting('server_version') as server_version, current_user as db_user,
                      current_setting('transaction_read_only') as transaction_read_only, now() as snapshot_time`)
  )[0]
  // Direct connection: the transaction itself is READ ONLY. CLI route: Supabase runs the query as its
  // built-in `supabase_read_only_user` role, which has no write privileges. One of the two must hold.
  const readOnlyProven = audit.session.transaction_read_only === "on" || (cliRef && audit.session.db_user === "supabase_read_only_user")
  if (!readOnlyProven) throw new Error("Session is not provably read-only; aborting.")

  // ---- objects
  const tables = await section(report, "tables", () =>
    one(`select c.oid::int as oid, n.nspname as schema, c.relname as name, c.relkind,
                c.relrowsecurity as rls_enabled, c.relforcerowsecurity as rls_forced, c.reltuples::bigint as estimated_rows
         from pg_class c join pg_namespace n on n.oid = c.relnamespace
         where c.relkind in ('r','p','v','m') and n.nspname not in ('pg_catalog','information_schema','pg_toast')
         order by 2,3`),
  ) || []
  audit.tables = tables
  const userSchemas = [...new Set(tables.filter((t) => !MANAGED_SCHEMAS.has(t.schema)).map((t) => t.schema))]
  const exportTables = tables.filter((t) => !MANAGED_SCHEMAS.has(t.schema) && ["r", "p"].includes(t.relkind))

  // ---- exact row counts (same snapshot as the export)
  audit.rowCounts = {}
  for (const t of tables.filter((t) => ["r", "p"].includes(t.relkind) && (!MANAGED_SCHEMAS.has(t.schema) || COUNT_ONLY_SCHEMAS.has(t.schema)))) {
    const key = `${t.schema}.${t.name}`
    const r = await section(report, `count ${key}`, () => one(`select count(*)::bigint as n from ${qt(t.schema, t.name)}`))
    if (r) audit.rowCounts[key] = Number(r[0].n)
  }

  audit.columns = await section(report, "columns", () =>
    one(`select n.nspname as schema, c.relname as table, a.attnum, a.attname as column,
                format_type(a.atttypid, a.atttypmod) as type, a.attnotnull as not_null,
                pg_get_expr(d.adbin, d.adrelid) as default_expr, a.attidentity as identity, a.attgenerated as generated
         from pg_attribute a
         join pg_class c on c.oid = a.attrelid join pg_namespace n on n.oid = c.relnamespace
         left join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
         where c.relkind in ('r','p') and a.attnum > 0 and not a.attisdropped and n.nspname = any($1)
         order by 1,2,3`, [userSchemas]),
  ) || []
  audit.constraints = await section(report, "constraints", () =>
    one(`select n.nspname as schema, c.relname as table, k.conname as name, k.contype as type,
                pg_get_constraintdef(k.oid) as definition
         from pg_constraint k join pg_class c on c.oid = k.conrelid join pg_namespace n on n.oid = c.relnamespace
         where n.nspname = any($1) order by 1,2, array_position(array['p','u','c','x','f'], k.contype::text), 3`, [userSchemas]),
  ) || []
  audit.indexes = await section(report, "indexes", () =>
    one(`select schemaname as schema, tablename as table, indexname as name, indexdef as definition
         from pg_indexes where schemaname = any($1) order by 1,2,3`, [userSchemas]),
  ) || []
  audit.enums = await section(report, "enums", () =>
    one(`select n.nspname as schema, t.typname as name, array_agg(e.enumlabel order by e.enumsortorder) as labels
         from pg_type t join pg_enum e on e.enumtypid = t.oid join pg_namespace n on n.oid = t.typnamespace
         where n.nspname = any($1) group by 1,2`, [userSchemas]),
  ) || []
  audit.sequences = await section(report, "sequences", () =>
    one(`select schemaname as schema, sequencename as name, last_value from pg_sequences where schemaname = any($1)`, [userSchemas]),
  ) || []
  audit.triggers = await section(report, "triggers", () =>
    one(`select event_object_schema as schema, event_object_table as table, trigger_name as name,
                action_timing, event_manipulation, action_statement
         from information_schema.triggers where event_object_schema = any($1) order by 1,2,3`, [userSchemas]),
  ) || []
  audit.functions = await section(report, "functions", () =>
    one(`select n.nspname as schema, p.proname as name, pg_get_functiondef(p.oid) as definition
         from pg_proc p join pg_namespace n on n.oid = p.pronamespace
         where n.nspname = any($1) and p.prokind in ('f','p') order by 1,2`, [userSchemas]),
  ) || []
  audit.extensions = await section(report, "extensions", () => one(`select extname as name, extversion as version from pg_extension order by 1`)) || []
  audit.policies = await section(report, "policies", () =>
    one(`select schemaname as schema, tablename as table, policyname as name, permissive, roles, cmd, qual, with_check
         from pg_policies where schemaname in ('public','storage') order by 1,2,3`),
  ) || []
  audit.policies = audit.policies.map((p) => ({ ...p, roles: asList(p.roles) }))
  audit.grants = await section(report, "grants", () =>
    // pg_class.relacl is visible to every role (information_schema.role_table_grants hides other roles' grants).
    one(`select n.nspname as schema, c.relname as "table",
                case when a.grantee = 0 then 'public' else r.rolname end as grantee, a.privilege_type
         from pg_class c join pg_namespace n on n.oid = c.relnamespace
         cross join lateral aclexplode(coalesce(c.relacl, acldefault('r', c.relowner))) a
         left join pg_roles r on r.oid = a.grantee
         where c.relkind in ('r','p') and n.nspname = any($1)
           and (a.grantee = 0 or r.rolname in ('anon','authenticated'))
         order by 1,2,3,4`, [userSchemas]),
  ) || []
  audit.buckets = await section(report, "storage buckets", () =>
    one(`select id, name, public, file_size_limit, allowed_mime_types, created_at, updated_at from storage.buckets order by name`),
  ) || []
  audit.bucketStats = await section(report, "storage stats", () =>
    one(`select bucket_id, count(*)::int as objects,
                coalesce(sum((metadata->>'size')::bigint),0)::bigint as total_bytes,
                count(*) filter (where name like '%.emptyFolderPlaceholder')::int as folder_placeholders
         from storage.objects group by bucket_id order by 1`),
  ) || []

  // ---- policy findings (heuristic; for human review)
  const writeCmds = new Set(["ALL", "INSERT", "UPDATE", "DELETE"])
  for (const t of exportTables) {
    const anonWriteGrant = audit.grants.filter((g) => g.table === t.name && g.schema === t.schema && ["anon", "public"].includes(g.grantee) && ["INSERT", "UPDATE", "DELETE"].includes(g.privilege_type))
    const anonPolicies = audit.policies.filter((p) => p.table === t.name && p.schema === t.schema && writeCmds.has(p.cmd) && (p.roles || []).some((r) => ["anon", "public"].includes(r)))
    if (anonWriteGrant.length && (!t.rls_enabled || anonPolicies.length)) {
      report.findings.push(`HIGH: ${t.schema}.${t.name} appears writable by the public 'anon' role (RLS ${t.rls_enabled ? "enabled with permissive write policy" : "DISABLED"}). Anyone with the public anon key could modify it. Review before cutover; the new Neon design moves all writes behind authenticated server routes.`)
    }
  }
  for (const p of audit.policies.filter((p) => p.schema === "storage" && writeCmds.has(p.cmd) && (p.roles || []).some((r) => ["anon", "public"].includes(r)))) {
    report.findings.push(`HIGH: storage policy "${p.name}" (${p.cmd}) allows role(s) ${p.roles} to write to storage.objects. Public upload/delete is possible without the server routes.`)
  }

  // ---- DDL reconstruction (best effort; pg_dump is not installed on this machine)
  let ddl = "-- Reconstructed from the Postgres catalog (NOT a pg_dump). Review before use.\n-- Supabase-specific roles/policies are in supabase-policies-reference.sql.\n\n"
  for (const e of audit.enums) ddl += `CREATE TYPE ${qt(e.schema, e.name)} AS ENUM (${e.labels.map((l) => `'${l.replace(/'/g, "''")}'`).join(", ")});\n`
  for (const t of exportTables) {
    const cols = audit.columns.filter((c) => c.schema === t.schema && c.table === t.name)
    ddl += `\nCREATE TABLE ${qt(t.schema, t.name)} (\n` + cols.map((c) => {
      let line = `  ${q(c.column)} ${c.type}`
      if (c.identity === "a") line += " GENERATED ALWAYS AS IDENTITY"
      else if (c.identity === "d") line += " GENERATED BY DEFAULT AS IDENTITY"
      else if (c.generated === "s") line += ` GENERATED ALWAYS AS (${c.default_expr}) STORED`
      else if (c.default_expr) line += ` DEFAULT ${c.default_expr}`
      if (c.not_null) line += " NOT NULL"
      return line
    }).join(",\n") + "\n);\n"
    const constraintNames = new Set()
    for (const k of audit.constraints.filter((k) => k.schema === t.schema && k.table === t.name)) {
      constraintNames.add(k.name)
      if (k.type === "f") continue // foreign keys last
      ddl += `ALTER TABLE ${qt(t.schema, t.name)} ADD CONSTRAINT ${q(k.name)} ${k.definition};\n`
    }
    for (const i of audit.indexes.filter((i) => i.schema === t.schema && i.table === t.name && !constraintNames.has(i.name))) ddl += `${i.definition};\n`
  }
  for (const k of audit.constraints.filter((k) => k.type === "f")) ddl += `ALTER TABLE ${qt(k.schema, k.table)} ADD CONSTRAINT ${q(k.name)} ${k.definition};\n`
  for (const f of audit.functions) ddl += `\n${f.definition};\n`
  for (const t of audit.triggers) ddl += `-- trigger ${t.name} on ${t.schema}.${t.table}: ${t.action_timing} ${t.event_manipulation} ${t.action_statement}\n`
  let pol = "-- Supabase RLS/grant reference (documentation only; do NOT run on Neon).\n"
  for (const t of exportTables.filter((t) => t.rls_enabled)) pol += `ALTER TABLE ${qt(t.schema, t.name)} ENABLE ROW LEVEL SECURITY;\n`
  for (const p of audit.policies) pol += `-- ${p.schema}.${p.table} :: ${p.name} (${p.permissive}) FOR ${p.cmd} TO ${p.roles}\n--   USING (${p.qual}) WITH CHECK (${p.with_check})\n`
  for (const g of audit.grants) pol += `-- GRANT ${g.privilege_type} ON ${g.schema}.${g.table} TO ${g.grantee}\n`

  fs.writeFileSync(path.join(outDir, "schema-reconstructed.sql"), ddl)
  fs.writeFileSync(path.join(outDir, "supabase-policies-reference.sql"), pol)
  fs.writeFileSync(path.join(outDir, "audit.json"), JSON.stringify(audit, null, 2))
  log(`Audit done: ${exportTables.length} user table(s), ${audit.buckets.length} bucket(s).`)

  // ---- data export (user schemas only), JSON Lines, exact text from Postgres
  const exported = {}
  let propertiesRows = []
  if (!auditOnly) {
    fs.mkdirSync(path.join(outDir, "data"), { recursive: true })
    for (const t of exportTables) {
      const key = `${t.schema}.${t.name}`
      const pk = audit.constraints.find((k) => k.schema === t.schema && k.table === t.name && k.type === "p")
      const orderBy = pk ? `order by ${(pk.definition.match(/\((.*)\)/)?.[1] || "").trim() || "1"}` : ""
      const rows = (await one(`select row_to_json(x)::text as j from ${qt(t.schema, t.name)} x ${orderBy}`)).map((r) => r.j)
      const file = path.join(outDir, "data", `${t.schema}.${t.name}.jsonl`)
      fs.writeFileSync(file, rows.length ? rows.join("\n") + "\n" : "")
      const lines = rows.length
      exported[key] = { lines, expected: audit.rowCounts[key], match: lines === audit.rowCounts[key] }
      if (!exported[key].match) report.failures.push(`Row count mismatch for ${key}: exported ${lines}, counted ${audit.rowCounts[key]}`)
      if (key === "public.properties") propertiesRows = rows.map((r) => JSON.parse(r))
      log(`  exported ${key}: ${lines} rows`)
    }
  }
  // storage objects inventory (metadata only)
  const objects = await section(report, "storage objects", () =>
    one(`select id, bucket_id, name, created_at, updated_at, metadata from storage.objects order by bucket_id, name`),
  ) || []
  fs.writeFileSync(path.join(outDir, "storage-objects.jsonl"), objects.map((o) => JSON.stringify(o)).join("\n") + (objects.length ? "\n" : ""))
  activeClient = null
  await client.query("ROLLBACK")
  await client.end()
  log("Database session closed (read-only; nothing was changed).")

  // ---- images: manifest + download
  const imageManifest = []
  const bucketPublic = new Map(audit.buckets.map((b) => [b.name, b.public]))
  const objectMap = new Map(objects.map((o) => [`${o.bucket_id}/${o.name}`, o]))
  const referenced = new Set()
  const refClasses = { supabase: 0, external: 0, local: 0, empty: 0, invalid: 0 }
  let detectedHost = null
  const cols = new Set((audit.columns || []).filter((c) => c.schema === "public" && c.table === "properties").map((c) => c.column))

  for (const p of propertiesRows) {
    const refs = []
    if (cols.has("image")) refs.push({ field: "image", pos: 0, url: p.image })
    if (cols.has("images") && Array.isArray(p.images)) p.images.forEach((url, i) => refs.push({ field: "images", pos: i + 1, url }))
    if (cols.has("images") && Array.isArray(p.images) && p.image && !p.images.includes(p.image)) {
      report.warnings.push(`Property ${p.id}: "image" is not present in "images" array.`)
    }
    for (const r of refs) {
      const info = parseStorageUrl(r.url)
      refClasses[info.kind] = (refClasses[info.kind] || 0) + 1
      const row = { property_id: p.id, source_field: r.field, position: r.pos, url: r.url ?? "", class: info.kind, bucket: "", object_path: "", file_name: "", mime: "", size: "", sha256: "", status: info.kind }
      if (info.kind === "supabase") {
        detectedHost ||= info.host
        const o = objectMap.get(`${info.bucket}/${info.objectPath}`)
        row.bucket = info.bucket
        row.object_path = info.objectPath
        row.file_name = path.posix.basename(info.objectPath)
        if (o) {
          referenced.add(`${info.bucket}/${info.objectPath}`)
          row.mime = o.metadata?.mimetype || ""
          row.size = o.metadata?.size ?? ""
          row.status = "in_storage"
        } else {
          row.status = "MISSING_IN_STORAGE"
          report.failures.push(`Property ${p.id} references a Supabase object that does not exist: ${info.bucket}/${info.objectPath}`)
        }
      }
      imageManifest.push(row)
    }
  }

  const downloads = { attempted: 0, ok: 0, failed: 0, skipped: 0, bytes: 0 }
  const objectChecksums = {}
  if (!skipDownload && objects.length) {
    const baseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || (detectedHost ? `https://${detectedHost}` : "")).replace(/\/$/, "")
    if (!baseUrl) {
      report.failures.push("Cannot download images: set NEXT_PUBLIC_SUPABASE_URL in .env.local (storage host not detectable).")
    } else {
      const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
      const queue = objects.filter((o) => !o.name.endsWith("/") && !o.name.endsWith(".emptyFolderPlaceholder"))
      const usedLocal = new Map()
      const encodePath = (p) => p.split("/").map(encodeURIComponent).join("/")
      const work = async (o) => {
        const local = path.join(outDir, "storage", winSafe(o.bucket_id), ...o.name.split("/").map(winSafe))
        if (!path.resolve(local).startsWith(path.join(outDir, "storage") + path.sep)) throw new Error(`Unsafe object name: ${o.name}`)
        if (usedLocal.has(local.toLowerCase())) throw new Error(`Local filename collision: ${o.name}`)
        usedLocal.set(local.toLowerCase(), o.name)
        const expectedSize = o.metadata?.size != null ? Number(o.metadata.size) : null
        const key = `${o.bucket_id}/${o.name}`
        downloads.attempted++
        if (fs.existsSync(local) && expectedSize != null && fs.statSync(local).size === expectedSize) {
          objectChecksums[key] = { sha256: await sha256File(local), size: expectedSize, mime: o.metadata?.mimetype || "", local: path.relative(outDir, local) }
          downloads.skipped++
          return
        }
        const isPublic = bucketPublic.get(o.bucket_id)
        const url = isPublic
          ? `${baseUrl}/storage/v1/object/public/${encodeURIComponent(o.bucket_id)}/${encodePath(o.name)}`
          : `${baseUrl}/storage/v1/object/authenticated/${encodeURIComponent(o.bucket_id)}/${encodePath(o.name)}`
        const headers = !isPublic && serviceKey ? { Authorization: `Bearer ${serviceKey}`, apikey: serviceKey } : {}
        if (!isPublic && !serviceKey) throw new Error(`Bucket ${o.bucket_id} is private; set SUPABASE_SERVICE_ROLE_KEY in .env.local (read-only use)`)
        let lastErr
        for (let attempt = 1; attempt <= 3; attempt++) {
          try {
            const res = await fetch(url, { headers })
            if (!res.ok) throw new Error(`HTTP ${res.status}`)
            fs.mkdirSync(path.dirname(local), { recursive: true })
            const tmp = `${local}.part`
            const hash = crypto.createHash("sha256")
            let size = 0
            await pipeline(Readable.fromWeb(res.body), async function* (src) {
              for await (const c of src) { hash.update(c); size += c.length; yield c }
            }, fs.createWriteStream(tmp))
            if (expectedSize != null && size !== expectedSize) throw new Error(`size ${size} != expected ${expectedSize}`)
            fs.renameSync(tmp, local)
            objectChecksums[key] = { sha256: hash.digest("hex"), size, mime: o.metadata?.mimetype || res.headers.get("content-type") || "", local: path.relative(outDir, local) }
            downloads.ok++
            downloads.bytes += size
            return
          } catch (e) {
            lastErr = e
            await new Promise((r) => setTimeout(r, 500 * attempt))
          }
        }
        downloads.failed++
        report.failures.push(`Download failed for ${key}: ${scrub(lastErr?.message)}`)
      }
      let idx = 0
      let done = 0
      await Promise.all(Array.from({ length: Math.max(1, concurrency) }, async () => {
        while (idx < queue.length) {
          const o = queue[idx++]
          try { await work(o) } catch (e) { downloads.failed++; report.failures.push(`${o.bucket_id}/${o.name}: ${scrub(e.message)}`) }
          if (++done % 25 === 0 || done === queue.length) log(`  images: ${done}/${queue.length}`)
        }
      }))
    }
  }
  for (const row of imageManifest) {
    const c = objectChecksums[`${row.bucket}/${row.object_path}`]
    if (c) { row.sha256 = c.sha256; row.size = c.size; row.mime = row.mime || c.mime; row.status = "downloaded_verified" }
  }

  const orphanObjects = objects.filter((o) => !o.name.endsWith(".emptyFolderPlaceholder") && !referenced.has(`${o.bucket_id}/${o.name}`)).map((o) => `${o.bucket_id}/${o.name}`)
  const mHeader = ["property_id", "source_field", "position", "url", "class", "bucket", "object_path", "file_name", "mime", "size", "sha256", "status"]
  fs.writeFileSync(path.join(outDir, "image-manifest.csv"), [mHeader.join(","), ...imageManifest.map((r) => mHeader.map((h) => csvCell(r[h])).join(","))].join("\n") + "\n")
  fs.writeFileSync(path.join(outDir, "image-manifest.json"), JSON.stringify({ totalReferences: imageManifest.length, classes: refClasses, orphanObjects, rows: imageManifest }, null, 2))
  fs.writeFileSync(path.join(outDir, "storage-checksums.json"), JSON.stringify(objectChecksums, null, 2))

  // ---- report (no secrets, no connection details)
  const totalBytes = audit.bucketStats.reduce((s, b) => s + Number(b.total_bytes), 0)
  const uniqueProps = new Set(imageManifest.map((r) => r.property_id)).size
  let md = `# Supabase read-only audit & backup report\n\n- Run: ${new Date().toISOString()}\n- Mode: ${auditOnly ? "audit only" : skipDownload ? "audit + data export" : "full (audit + data + images)"}\n- Postgres: ${audit.session.server_version}; snapshot ${audit.session.snapshot_time}; session read-only = ${audit.session.transaction_read_only}\n- Output folder: ${outDir}\n\n`
  md += `## Row counts (exact, same snapshot)\n\n| Table | Rows | Exported | Match |\n|---|---:|---:|:--:|\n`
  for (const [k, n] of Object.entries(audit.rowCounts)) md += `| ${k} | ${n} | ${exported[k]?.lines ?? "—"} | ${exported[k] ? (exported[k].match ? "yes" : "NO") : "count only"} |\n`
  md += `\n## Storage\n\n| Bucket | Public | Objects | Bytes |\n|---|:--:|---:|---:|\n`
  for (const b of audit.buckets) { const s = audit.bucketStats.find((x) => x.bucket_id === b.name) || {}; md += `| ${b.name} | ${b.public} | ${s.objects ?? 0} | ${s.total_bytes ?? 0} |\n` }
  md += `\nTotal storage objects: ${objects.length}; total bytes (metadata): ${totalBytes}\n`
  if (!skipDownload) md += `\nDownloads: attempted ${downloads.attempted}, new ${downloads.ok}, already present ${downloads.skipped}, failed ${downloads.failed}, bytes ${downloads.bytes}\n`
  md += `\n## Image references\n\n- Total references from properties: ${imageManifest.length} across ${uniqueProps} properties\n- By class: ${JSON.stringify(refClasses)}\n- Orphan storage objects (not referenced by any property): ${orphanObjects.length}\n- Missing in storage: ${imageManifest.filter((r) => r.status === "MISSING_IN_STORAGE").length}\n`
  md += `\n## Schema summary\n\n- User tables: ${exportTables.map((t) => `${t.schema}.${t.name}${t.rls_enabled ? " (RLS on)" : " (RLS off)"}`).join(", ") || "none"}\n- Policies: ${audit.policies.length}; triggers: ${audit.triggers.length}; functions: ${audit.functions.length}; extensions: ${audit.extensions.map((e) => e.name).join(", ")}\n`
  md += `\n## Findings (review)\n\n${report.findings.map((f) => `- ${f}`).join("\n") || "- none"}\n\n## Failures (backup NOT validated while any exist)\n\n${report.failures.map((f) => `- ${f}`).join("\n") || "- none"}\n\n## Warnings\n\n${report.warnings.slice(0, 100).map((f) => `- ${f}`).join("\n") || "- none"}\n`
  fs.writeFileSync(path.join(outDir, "AUDIT_REPORT.md"), md)

  // ---- checksums of everything written
  const files = {}
  const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); e.isDirectory() ? walk(p) : e.name !== "checksums.json" && (files[path.relative(outDir, p).split(path.sep).join("/")] = p) } }
  walk(outDir)
  const sums = {}
  for (const [relp, abs] of Object.entries(files)) sums[relp] = { size: fs.statSync(abs).size, sha256: await sha256File(abs) }
  fs.writeFileSync(path.join(outDir, "checksums.json"), JSON.stringify({ createdAt: new Date().toISOString(), files: sums }, null, 2))

  log(`\nReport: ${path.join(outDir, "AUDIT_REPORT.md")}`)
  log(`Failures: ${report.failures.length}  Findings: ${report.findings.length}  Warnings: ${report.warnings.length}`)
  process.exit(report.failures.length ? 2 : 0)
}

main().catch((e) => {
  console.error("Backup aborted:", scrub(e.message))
  process.exit(1)
})
