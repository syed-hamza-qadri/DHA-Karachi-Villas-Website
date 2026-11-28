// Creates the protected developer account. Safe to run more than once.
// Usage: DEVELOPER_EMAIL=you@example.com node scripts/migration/07-developer-account.mjs [--dry-run]
// The developer account is always an active owner, cannot be removed or demoted (enforced by a database trigger,
// not just the screen), and is the only account that sees the Page speed tools.
// The address is passed in at run time and is never written into the source code.
import { createRequire } from "node:module"
import { fileURLToPath } from "node:url"
import path from "node:path"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..")
const require = createRequire(path.join(root, "package.json"))
const pg = require("pg")
process.loadEnvFile(path.join(root, ".env.local"))
const dry = process.argv.includes("--dry-run")

const email = (process.env.DEVELOPER_EMAIL || "").trim().toLowerCase()
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { console.error("Set DEVELOPER_EMAIL to a valid address."); process.exit(1) }

const url = new URL(process.env.NEON_DATABASE_URL)
url.searchParams.set("sslmode", "verify-full")
const db = new pg.Client({ connectionString: url.toString() })
await db.connect()
try {
  await db.query("begin")
  await db.query("alter table public.admin_users add column if not exists is_developer boolean not null default false")
  // Only one developer account can exist.
  await db.query("create unique index if not exists admin_users_one_developer on public.admin_users ((true)) where is_developer")
  await db.query(`create or replace function public.protect_developer() returns trigger language plpgsql as $$
    begin
      if tg_op = 'DELETE' then
        if old.is_developer then raise exception 'The developer account cannot be deleted'; end if;
        return old;
      end if;
      if old.is_developer and (new.is_developer is distinct from true or new.active is distinct from true or new.role is distinct from 'owner' or new.email is distinct from old.email) then
        raise exception 'The developer account is protected';
      end if;
      return new;
    end $$`)
  await db.query("drop trigger if exists protect_developer on public.admin_users")
  await db.query("create trigger protect_developer before update or delete on public.admin_users for each row execute function public.protect_developer()")

  const current = (await db.query("select email, is_developer from public.admin_users where is_developer")).rows[0]
  if (current && current.email !== email) throw new Error("A different developer account already exists. Remove it by hand first if you really want to replace it.")
  await db.query(
    `insert into public.admin_users (email, role, active, is_developer, created_by) values ($1, 'owner', true, true, 'system')
     on conflict (email) do update set role = 'owner', active = true, is_developer = true`,
    [email],
  )
  const total = (await db.query("select count(*)::int n from public.admin_users where active")).rows[0].n
  if (dry) { await db.query("rollback"); console.log("DRY RUN: nothing saved") }
  else { await db.query("commit"); console.log(`Done: developer account ready. Active team members: ${total}`) }
} catch (e) {
  await db.query("rollback").catch(() => {})
  console.error("Rolled back:", String(e.message).replace(/npg_[A-Za-z0-9]+/g, "[redacted]"))
  process.exitCode = 1
} finally {
  await db.end()
}
