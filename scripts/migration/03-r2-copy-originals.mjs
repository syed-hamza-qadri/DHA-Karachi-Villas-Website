#!/usr/bin/env node
/**
 * PHASE 3a - Copy the verified Supabase image backup to Cloudflare R2, byte for byte.
 *
 *   node scripts/migration/03-r2-copy-originals.mjs --backup "<backup folder>"            # copy + verify
 *   node scripts/migration/03-r2-copy-originals.mjs --backup "<backup folder>" --verify   # re-check R2 only
 *
 * - Source: the LOCAL backup folder (storage/ + storage-checksums.json + image-manifest.json). Supabase is not contacted.
 * - Target keys: originals/<object name as it was in Supabase>   (1:1 with the source, easy to verify; D-28).
 * - Per object: skip if R2 already has the same size and MD5; otherwise PUT, then HEAD to confirm size and
 *   that R2's ETag equals the local MD5 (for single-part uploads R2's ETag is the MD5 of the content).
 * - Nothing is ever deleted. Re-running is safe.
 * - Writes r2-copy-report.json and r2-mapping.json next to the backup (no secrets).
 * Exit code 0 only when every object is verified.
 */
import crypto from "node:crypto"
import fs from "node:fs"
import path from "node:path"
import { r2 } from "./r2-client.mjs"

const args = process.argv.slice(2)
const opt = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined }
const verifyOnly = args.includes("--verify")
const backup = opt("--backup")
if (!backup) { console.error('Pass --backup "<backup folder>"'); process.exit(1) }
const concurrency = Number(opt("--concurrency") || 8)

const sums = JSON.parse(fs.readFileSync(path.join(backup, "storage-checksums.json"), "utf8")) // "bucket/name" -> {sha256,size,mime,local}
const manifest = JSON.parse(fs.readFileSync(path.join(backup, "image-manifest.json"), "utf8"))
const referenced = new Set(manifest.rows.filter((r) => r.bucket).map((r) => `${r.bucket}/${r.object_path}`))
const md5File = (p) => crypto.createHash("md5").update(fs.readFileSync(p)).digest("hex")

const bucket = r2()
const entries = Object.entries(sums).map(([k, v]) => {
  const slash = k.indexOf("/")
  const name = k.slice(slash + 1)
  return { src: k, name, key: `originals/${name}`, local: path.join(backup, v.local), size: v.size, sha256: v.sha256, mime: v.mime || "application/octet-stream", referenced: referenced.has(k) }
})

const report = { startedAt: new Date().toISOString(), mode: verifyOnly ? "verify" : "copy", expected: entries.length, uploaded: 0, alreadyVerified: 0, failed: [], bytesUploaded: 0, verified: 0 }
const objects = {}

async function oneObject(e) {
  const md5 = md5File(e.local)
  const localSize = fs.statSync(e.local).size
  if (localSize !== e.size) throw new Error(`local size ${localSize} != manifest ${e.size}`)
  objects[e.key] = { src: e.src, size: e.size, md5, sha256: e.sha256, mime: e.mime, referenced: e.referenced }
  let head = await bucket.head(e.key)
  if (head && head.size === e.size && head.etag === md5) { report.alreadyVerified++; report.verified++; return }
  if (verifyOnly) throw new Error(head ? `mismatch (size ${head.size}, etag ${head.etag})` : "missing in R2")
  const body = fs.readFileSync(e.local)
  for (let attempt = 1; ; attempt++) {
    try {
      await bucket.put(e.key, body, {
        "Content-Type": e.mime,
        "Cache-Control": "public, max-age=31536000, immutable",
        "x-amz-meta-sha256": e.sha256,
      })
      head = await bucket.head(e.key)
      if (!head || head.size !== e.size || head.etag !== md5) throw new Error("post-upload check failed")
      report.uploaded++
      report.bytesUploaded += e.size
      report.verified++
      return
    } catch (err) {
      if (attempt >= 3) throw err
      await new Promise((r) => setTimeout(r, 800 * attempt))
    }
  }
}

let idx = 0
let done = 0
await Promise.all(Array.from({ length: concurrency }, async () => {
  while (idx < entries.length) {
    const e = entries[idx++]
    try { await oneObject(e) } catch (err) { report.failed.push({ key: e.key, error: String(err.message).slice(0, 160) }) }
    if (++done % 50 === 0 || done === entries.length) console.log(`  ${done}/${entries.length} (uploaded ${report.uploaded}, already ok ${report.alreadyVerified}, failed ${report.failed.length})`)
  }
}))

// independent listing check: R2 must hold exactly the expected originals
const listed = new Set((await bucket.list("originals/")).keys)
const expectedKeys = new Set(entries.map((e) => e.key))
report.listedInR2 = listed.size
report.listMissing = [...expectedKeys].filter((k) => !listed.has(k)).length
report.listUnexpected = [...listed].filter((k) => !expectedKeys.has(k)).length
report.finishedAt = new Date().toISOString()
report.totalBytesExpected = entries.reduce((a, e) => a + e.size, 0)
report.pass = report.failed.length === 0 && report.verified === report.expected && report.listMissing === 0 && report.listUnexpected === 0 && report.listedInR2 === report.expected
fs.writeFileSync(path.join(backup, "r2-copy-report.json"), JSON.stringify(report, null, 2))
fs.writeFileSync(path.join(backup, "r2-mapping.json"), JSON.stringify(objects, null, 2))
console.log(`\nExpected ${report.expected} objects (${report.totalBytesExpected} bytes). Verified ${report.verified}. Uploaded now ${report.uploaded} (${report.bytesUploaded} bytes), already correct ${report.alreadyVerified}, failed ${report.failed.length}.`)
if (report.failed.length) console.log("First failures:", report.failed.slice(0, 5))
console.log(report.pass ? "RESULT: PASS" : "RESULT: FAIL (see r2-copy-report.json)")
process.exit(report.pass ? 0 : 2)
