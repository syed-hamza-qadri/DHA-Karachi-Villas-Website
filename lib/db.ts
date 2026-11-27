import "server-only"
import { neon, type NeonQueryFunction } from "@neondatabase/serverless"

// Neon over HTTP: no connection pool to manage in serverless functions.
// Uses the POOLED URL (DATABASE_URL). Without it (local preview) data helpers return empty results.
let client: NeonQueryFunction<false, false> | null = null

export const hasDb = () => Boolean(process.env.DATABASE_URL)

export function db() {
  const url = process.env.DATABASE_URL
  if (!url) throw new Error("DATABASE_URL is not configured")
  return (client ??= neon(url))
}

export async function query<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T[]> {
  const rows = await db().query(text, params as never[])
  return rows as unknown as T[]
}
