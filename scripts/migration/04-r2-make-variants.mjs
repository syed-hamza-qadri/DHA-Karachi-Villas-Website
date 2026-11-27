#!/usr/bin/env node
/**
 * PHASE 3b - Generate fast, small WebP variants of every migrated original and store them in R2.
 *
 *   node scripts/migration/04-r2-make-variants.mjs --backup "<backup folder>"
 *
 * - Source: the local, checksum-verified backup files (Supabase and the originals in R2 are not modified).
 * - Output keys: variants/<original name without extension>/<width>.webp   for widths 480, 960, 1600 (never enlarged).
 * - Idempotent: skips a variant already present in R2 (size recorded in r2-variants.json).
 * - Writes r2-variants.json (key -> bytes, width, height) used to fill the Neon `media` table for the storage meter.
 */
import crypto from "node:crypto"
import fs from "node:fs"
import path from "node:path"
import sharp from "sharp"
import { r2 } from "./r2-client.mjs"

const args = process.argv.slice(2)
const opt = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined }
const backup = opt("--backup")
if (!backup) { console.error('Pass --backup "<backup folder>"'); process.exit(1) }
const WIDTHS = [480, 960, 1600]
const bucket = r2()
const mapping = JSON.parse(fs.readFileSync(path.join(backup, "r2-mapping.json"), "utf8")) // "originals/<name>" -> {src,size,...}
const sums = JSON.parse(fs.readFileSync(path.join(backup, "storage-checksums.json"), "utf8"))
const outFile = path.join(backup, "r2-variants.json")
const variants = fs.existsSync(outFile) ? JSON.parse(fs.readFileSync(outFile, "utf8")) : {}
const failures = []

const jobs = Object.entries(mapping).map(([key, v]) => ({ key, local: path.join(backup, sums[v.src].local), base: `variants/${key.replace(/^originals\//, "").replace(/\.[^./]+$/, "")}` }))
let idx = 0, done = 0, made = 0, skipped = 0

async function one(j) {
  const input = fs.readFileSync(j.local)
  const meta = await sharp(input).rotate().metadata()
  for (const w of WIDTHS) {
    const key = `${j.base}/${w}.webp`
    if (variants[key]) {
      const h = await bucket.head(key)
      if (h && h.size === variants[key].bytes) { skipped++; continue }
    }
    const { data, info } = await sharp(input).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: 78, effort: 4 }).toBuffer({ resolveWithObject: true })
    const md5 = crypto.createHash("md5").update(data).digest("hex")
    const etag = await bucket.put(key, data, { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable" })
    if (etag !== md5) throw new Error(`etag mismatch for ${key}`)
    variants[key] = { bytes: data.length, width: info.width, height: info.height, srcWidth: meta.width, srcHeight: meta.height }
    made++
  }
}

await Promise.all(Array.from({ length: 4 }, async () => {
  while (idx < jobs.length) {
    const j = jobs[idx++]
    try { await one(j) } catch (e) { failures.push({ key: j.key, error: String(e.message).slice(0, 160) }) }
    if (++done % 50 === 0 || done === jobs.length) {
      console.log(`  ${done}/${jobs.length} originals (variants made ${made}, already present ${skipped}, failures ${failures.length})`)
      fs.writeFileSync(outFile, JSON.stringify(variants))
    }
  }
}))
fs.writeFileSync(outFile, JSON.stringify(variants))

const total = Object.values(variants).reduce((a, v) => a + v.bytes, 0)
const listed = (await bucket.list("variants/")).keys.length
const expected = jobs.length * WIDTHS.length
const report = { finishedAt: new Date().toISOString(), originals: jobs.length, widths: WIDTHS, variantsExpected: expected, variantsRecorded: Object.keys(variants).length, listedInR2: listed, totalVariantBytes: total, avgVariantKB: Math.round(total / Object.keys(variants).length / 1024), failures }
report.pass = failures.length === 0 && report.variantsRecorded === expected && listed === expected
fs.writeFileSync(path.join(backup, "r2-variants-report.json"), JSON.stringify(report, null, 2))
console.log(`\nVariants: expected ${expected}, recorded ${report.variantsRecorded}, listed in R2 ${listed}, total ${(total / 1048576).toFixed(0)} MB (avg ${report.avgVariantKB} KB), failures ${failures.length}`)
console.log(report.pass ? "RESULT: PASS" : "RESULT: FAIL (see r2-variants-report.json)")
process.exit(report.pass ? 0 : 2)
