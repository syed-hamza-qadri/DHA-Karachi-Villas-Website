#!/usr/bin/env node
/**
 * Saves a secret you just COPIED (clipboard) into .env.local without ever printing it.
 *
 *   node scripts/migration/save-secret-from-clipboard.mjs NEON_DATABASE_URL
 *
 * - Reads the Windows clipboard, validates the shape, writes/replaces one line in .env.local (git-ignored).
 * - Prints only a safe summary (never the value) and then clears the clipboard.
 * - Only the variable names listed below are accepted.
 */
import { execFileSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..")
const ALLOWED = new Set([
  "NEON_DATABASE_URL", "R2_ACCOUNT_ID", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY", "R2_BUCKET", "R2_PUBLIC_BASE_URL", "RESEND_API_KEY",
])
const name = process.argv[2]
if (!name || !ALLOWED.has(name)) {
  console.error(`Usage: node scripts/migration/save-secret-from-clipboard.mjs <NAME>\nAllowed: ${[...ALLOWED].join(", ")}`)
  process.exit(1)
}

const readClipboard = () =>
  execFileSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", "Get-Clipboard -Raw"], { encoding: "utf8" }).trim()
const clearClipboard = () => {
  try { execFileSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", "Set-Clipboard -Value ' '"]) } catch { /* ignore */ }
}

const value = readClipboard()
if (!value) {
  console.error("Clipboard is empty. Copy the value first, then run this again.")
  process.exit(1)
}
if (/[\r\n]/.test(value)) {
  console.error("Clipboard has more than one line; copy only the single value.")
  process.exit(1)
}

let summary = `${value.length} characters`
if (name === "NEON_DATABASE_URL") {
  let u
  try { u = new URL(value) } catch { console.error("That is not a valid connection URL."); process.exit(1) }
  const problems = []
  if (!/^postgres(ql)?:$/.test(u.protocol)) problems.push("must start with postgresql://")
  if (!/\.neon\.tech$/.test(u.hostname)) problems.push("host should end with .neon.tech")
  if (!u.password) problems.push("no password found in the URL")
  if (/-pooler\./.test(u.hostname)) problems.push("this is the POOLED host; turn Connection pooling off in Neon and copy again")
  if (u.searchParams.get("sslmode") !== "require") problems.push("sslmode=require is missing")
  if (problems.length) {
    console.error("Not saved:\n - " + problems.join("\n - "))
    process.exit(1)
  }
  summary = `neon host OK, direct (not pooled), sslmode=require, password present, database "${u.pathname.slice(1)}"`
}

// Shape checks so the wrong value (for example the token value instead of the S3 key) is never saved.
const SHAPES = {
  R2_ACCOUNT_ID: [/^[a-f0-9]{32}$/i, "32 hex characters"],
  R2_ACCESS_KEY_ID: [/^[a-f0-9]{32}$/i, "32 hex characters (the 'Access Key ID', not the token value)"],
  R2_SECRET_ACCESS_KEY: [/^[a-f0-9]{64}$/i, "64 hex characters (the 'Secret Access Key', not the token value)"],
}
if (SHAPES[name] && !SHAPES[name][0].test(value)) {
  console.error(`Not saved: ${name} should be ${SHAPES[name][1]}; the clipboard holds ${value.length} characters. Copy the right field and try again.`)
  process.exit(1)
}
if (SHAPES[name]) summary = `${value.length} hex characters, shape OK`

const file = path.join(ROOT, ".env.local")
const existing = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : ""
const lines = existing.split(/\r?\n/).filter((l, i, a) => !(l === "" && i === a.length - 1))
const idx = lines.findIndex((l) => l.startsWith(`${name}=`))
if (idx >= 0) lines[idx] = `${name}=${value}`
else lines.push(`${name}=${value}`)
fs.writeFileSync(file, lines.join("\n") + "\n")
clearClipboard()
console.log(`Saved ${name} to .env.local (${idx >= 0 ? "replaced existing" : "added"}): ${summary}. Clipboard cleared.`)
