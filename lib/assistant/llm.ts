import "server-only"
import { rateLimit } from "@/lib/security"

// One adapter for every free AI service that speaks the common "chat completions" format (Google Gemini, Groq, Cloudflare Workers AI).
// The key only ever comes from the server environment. Without a key the assistant runs on its built in rules and still answers.
//
//   AI_PROVIDER   gemini | groq | cloudflare | custom
//   AI_API_KEY    the provider's key (server only)
//   AI_MODEL      optional, overrides the provider's default model
//   AI_BASE_URL   optional, for "custom"
//   AI_DAILY_CAP  optional, number of AI replies per day for the whole site (default 300, keeps free quotas safe)
//   CF_ACCOUNT_ID needed for cloudflare (the R2 account id is used when this is not set)

const PRESETS: Record<string, { base: (env: NodeJS.ProcessEnv) => string; model: string }> = {
  gemini: { base: () => "https://generativelanguage.googleapis.com/v1beta/openai", model: "gemini-3.5-flash-lite" },
  groq: { base: () => "https://api.groq.com/openai/v1", model: "llama-3.3-70b-versatile" },
  cloudflare: { base: (env) => `https://api.cloudflare.com/client/v4/accounts/${env.CF_ACCOUNT_ID || env.R2_ACCOUNT_ID}/ai/v1`, model: "@cf/meta/llama-3.1-8b-instruct" },
}

export interface LlmConfig { base: string; key: string; model: string }

export function llmConfig(env: NodeJS.ProcessEnv = process.env): LlmConfig | null {
  const key = env.AI_API_KEY
  if (!key) return null
  const provider = (env.AI_PROVIDER || "gemini").toLowerCase()
  const preset = PRESETS[provider]
  const base = (provider === "custom" ? env.AI_BASE_URL : env.AI_BASE_URL || preset?.base(env))?.replace(/\/$/, "")
  const model = env.AI_MODEL || preset?.model
  return base && model ? { base, key, model } : null
}

export const aiEnabled = () => llmConfig() !== null

export interface LlmMessage { role: "system" | "user" | "assistant"; content: string }

/** One chat completion with a hard time limit. Returns null on any problem so the caller can fall back to the built in rules. */
export async function complete(messages: LlmMessage[], opts: { sessionHash: string; maxTokens?: number; timeoutMs?: number }): Promise<string | null> {
  const cfg = llmConfig()
  if (!cfg) return null
  const cap = Number(process.env.AI_DAILY_CAP) || 300
  // Free quota protection: a site wide daily cap and a per visitor cap. Past either one the built in rules answer instead.
  if (!(await rateLimit("assistant-ai-day", "all", cap, 86400).catch(() => false))) return null
  if (!(await rateLimit("assistant-ai-session", opts.sessionHash, 40, 86400).catch(() => false))) return null

  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), opts.timeoutMs ?? 9000)
  try {
    const res = await fetch(`${cfg.base}/chat/completions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${cfg.key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: cfg.model, messages, max_tokens: opts.maxTokens ?? 380, temperature: 0.3 }),
      signal: ctl.signal,
    })
    if (!res.ok) return null
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] }
    const text = data.choices?.[0]?.message?.content
    return typeof text === "string" ? text : null
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}
