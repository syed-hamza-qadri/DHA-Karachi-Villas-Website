import "server-only"
import sharp, { type Metadata } from "sharp"
import { query } from "@/lib/db"
import { IMAGE_WIDTHS, legacyOriginalKey, mediaBase } from "@/lib/media"
import { r2Delete, r2Put } from "@/lib/r2"
import { sha256 } from "@/lib/security"

const ALLOWED = new Set(["jpeg", "png", "webp"])
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024 // stays under the serverless request body limit

export class ImageError extends Error {}

/** Validates the bytes (not the filename), creates 480/960/1600 WebP variants and stores them in R2. Returns the DB reference. */
export async function storeUploadedImage(input: Buffer): Promise<{ ref: string; bytes: number }> {
  if (input.length > MAX_UPLOAD_BYTES) throw new ImageError("Image is larger than 4 MB. Please use a smaller photo.")
  let meta: Metadata
  try { meta = await sharp(input, { failOn: "error" }).metadata() } catch { throw new ImageError("This file is not a valid image.") }
  if (!meta.format || !ALLOWED.has(meta.format)) throw new ImageError("Only JPEG, PNG or WebP images are allowed.")
  if (!meta.width || !meta.height || meta.width < 300 || meta.height < 200) throw new ImageError("Image is too small (minimum 300 x 200).")
  if (meta.width > 12000 || meta.height > 12000) throw new ImageError("Image dimensions are too large.")

  const year = new Date().getUTCFullYear()
  const base = `uploads/${year}/${sha256(input.toString("base64")).slice(0, 20)}`
  let total = 0
  const stored: string[] = []
  try {
    for (const w of IMAGE_WIDTHS) {
      const { data, info } = await sharp(input).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: 78, effort: 4 }).toBuffer({ resolveWithObject: true })
      await r2Put(`${base}/${w}.webp`, data, "image/webp")
      stored.push(`${base}/${w}.webp`)
      await query(
        "insert into public.media (key, kind, bytes, width, height) values ($1, 'variant', $2, $3, $4) on conflict (key) do update set bytes = excluded.bytes, width = excluded.width, height = excluded.height",
        [`${base}/${w}.webp`, data.length, info.width, info.height],
      )
      total += data.length
    }
  } catch (e) {
    // All-or-nothing: never leave a half-uploaded image behind (it would silently use storage).
    await r2Delete(stored).catch(() => {})
    await query("delete from public.media where key = any($1::text[])", [stored]).catch(() => {})
    throw e
  }
  return { ref: `r2:${base}`, bytes: total }
}

/** Removes every R2 object and media row behind one stored image reference. Caller checks it is unreferenced. */
export async function deleteImageObjects(ref: string): Promise<number> {
  const base = mediaBase(ref)
  if (!base) return 0
  const keys = IMAGE_WIDTHS.map((w) => `${base}/${w}.webp`)
  const original = legacyOriginalKey(ref)
  if (original) keys.push(original)
  await r2Delete(keys)
  // The link preview picture made from this photo (if one was ever made) goes with it.
  await r2Delete([`${base.replace(/^(variants|uploads)\//, "shares/")}.jpg`]).catch(() => {})
  await query("delete from public.media where key = any($1::text[])", [keys])
  return keys.length
}
