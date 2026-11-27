import "server-only"
import { AwsClient } from "aws4fetch"

// Cloudflare R2 over the S3 API (server only; credentials come from the environment).
let aws: AwsClient | null = null
export const r2Configured = () => Boolean(process.env.R2_ACCOUNT_ID && process.env.R2_ACCESS_KEY_ID && process.env.R2_SECRET_ACCESS_KEY && process.env.R2_BUCKET)

function client() {
  if (!r2Configured()) throw new Error("R2 is not configured")
  return (aws ??= new AwsClient({ accessKeyId: process.env.R2_ACCESS_KEY_ID!, secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!, service: "s3", region: "auto" }))
}
const base = () => `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${process.env.R2_BUCKET}`
const urlFor = (key: string) => `${base()}/${key.split("/").map(encodeURIComponent).join("/")}`

export async function r2Put(key: string, body: Uint8Array | Buffer, contentType: string, cacheControl = "public, max-age=31536000, immutable") {
  // Exact-size copy plus an explicit Content-Length: R2 rejects chunked uploads (HTTP 411), which the
  // patched fetch in the production server can otherwise produce for pooled Buffers.
  const bytes = new Uint8Array(body)
  const res = await client().fetch(urlFor(key), {
    method: "PUT",
    body: bytes,
    headers: { "Content-Type": contentType, "Cache-Control": cacheControl, "Content-Length": String(bytes.byteLength) },
  })
  if (!res.ok) throw new Error(`R2 PUT failed (${res.status})`)
}

/** GET with optional Range pass-through (used for video). Returns the raw upstream response. */
export function r2Get(key: string, range?: string | null) {
  return client().fetch(urlFor(key), { method: "GET", headers: range ? { Range: range } : {} })
}

export async function r2Delete(keys: string[]) {
  await Promise.all(keys.map(async (k) => {
    const res = await client().fetch(urlFor(k), { method: "DELETE" })
    if (!res.ok && res.status !== 404) throw new Error(`R2 DELETE failed (${res.status})`)
  }))
}
