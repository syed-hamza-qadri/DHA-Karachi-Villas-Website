// Minimal Cloudflare R2 (S3 API) client for the migration scripts. No secrets in this file:
// credentials come from .env.local (R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET).
import path from "node:path"
import { fileURLToPath } from "node:url"
import { AwsClient } from "aws4fetch"

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..")

export function r2() {
  try { process.loadEnvFile(path.join(ROOT, ".env.local")) } catch { /* variables may come from the environment */ }
  const { R2_ACCOUNT_ID: acct, R2_ACCESS_KEY_ID: id, R2_SECRET_ACCESS_KEY: secret, R2_BUCKET: bucket } = process.env
  if (!acct || !id || !secret || !bucket) throw new Error("R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY and R2_BUCKET must be set in .env.local")
  const client = new AwsClient({ accessKeyId: id, secretAccessKey: secret, service: "s3", region: "auto" })
  const base = `https://${acct}.r2.cloudflarestorage.com/${bucket}`
  const url = (key) => `${base}/${key.split("/").map(encodeURIComponent).join("/")}`
  const call = (method, key, init = {}) => client.fetch(url(key), { method, ...init })
  return {
    bucket,
    async put(key, body, headers = {}) {
      const res = await call("PUT", key, { body, headers })
      if (!res.ok) throw new Error(`PUT ${key} -> ${res.status}`)
      return res.headers.get("etag")?.replace(/"/g, "") ?? null
    },
    async head(key) {
      const res = await call("HEAD", key)
      if (res.status === 404) return null
      if (!res.ok) throw new Error(`HEAD ${key} -> ${res.status}`)
      return { size: Number(res.headers.get("content-length")), etag: res.headers.get("etag")?.replace(/"/g, ""), type: res.headers.get("content-type") }
    },
    async get(key) {
      const res = await call("GET", key)
      if (!res.ok) throw new Error(`GET ${key} -> ${res.status}`)
      return Buffer.from(await res.arrayBuffer())
    },
    async del(key) {
      const res = await call("DELETE", key)
      if (!res.ok && res.status !== 404) throw new Error(`DELETE ${key} -> ${res.status}`)
    },
    // Lists every key under a prefix, following continuation tokens (1000 per page).
    async list(prefix = "") {
      const keys = []
      let token = null
      do {
        const q = `list-type=2&max-keys=1000&prefix=${encodeURIComponent(prefix)}${token ? `&continuation-token=${encodeURIComponent(token)}` : ""}`
        const res = await client.fetch(`${base}?${q}`)
        if (!res.ok) throw new Error(`LIST -> ${res.status}`)
        const xml = await res.text()
        keys.push(...[...xml.matchAll(/<Key>([^<]*)<\/Key>/g)].map((m) => m[1]))
        token = /<IsTruncated>true<\/IsTruncated>/.test(xml) ? (xml.match(/<NextContinuationToken>([^<]*)<\/NextContinuationToken>/) || [])[1] ?? null : null
      } while (token)
      return { keys }
    },
  }
}
