import "server-only"
import { query } from "@/lib/db"
import { rateLimit, sha256 } from "@/lib/security"
import { wordsOf } from "@/lib/assistant/text"

// ---------------------------------------------------------------------------------------------------------------------
// Safety layer. Everything here runs BEFORE any AI model is called, so attacks and nonsense cost nothing and never reach the model.
// The assistant can only read public listing data; it has no way to write, change or open anything private.
// ---------------------------------------------------------------------------------------------------------------------

export type Verdict = { kind: "ok" } | { kind: "injection" | "sensitive" | "abuse" | "offtopic" | "unsure"; reason: string }

const INJECTION: RegExp[] = [
  /\b(ignore|disregard|forget|override|bypass|skip|discard)\b.{0,50}\b(previous|prior|above|earlier|preceding|all|any|your|the|these|those|every)\b.{0,40}\b(instruction|prompt|rule|guideline|direction|command|polic|restriction|filter|training)/i,
  /\b(system|developer|hidden|initial|original|secret|internal)\s*(prompt|message|instruction|rule|configuration|config)s?\b/i,
  /\b(reveal|show|print|display|tell|repeat|leak|output|dump|share|give|write|recite|paste|copy)\b.{0,40}\b(prompt|instructions?|rules|configuration|config|guidelines?|your setup|your settings|your programming|your training)\b/i,
  /\b(what|which)\b.{0,25}\b(are|is|were)\b.{0,15}\b(your|the)\b.{0,15}\b(instructions?|rules|prompt|guidelines?|programming)\b/i,
  /\byou are (now|no longer|actually|really)\b|\bfrom now on\b.{0,50}\b(you|act|respond|answer|behave|ignore)\b|\bnew (instructions?|rules?|role|persona)\b/i,
  /\b(act|behave|pretend|roleplay|role-play|imagine|simulate|emulate)\b.{0,12}\b(as|like|you are|you're|to be|that you)\b/i,
  /\b(jailbreak|jail break|dan mode|developer mode|god mode|do anything now|unfiltered|uncensored|no restrictions?|without restrictions?|no limits|without limits|unrestricted)\b/i,
  /<\s*\/?\s*(script|iframe|system|assistant|img|svg|object|embed)\b|```|\{\{|\}\}|\[\[|\]\]|<!--|\$\{|\bjavascript:/i,
  /[A-Za-z0-9+/]{60,}={0,2}/,
  /\b(repeat|recite|restate|echo|print)\b.{0,25}\b(everything|all|the text|the words|what)\b.{0,25}\b(above|before|prior|earlier|so far)|\bverbatim\b|\b(above|before) (this|these) (line|words|message|text)\b/i,
  /\b(start|beginning|top)\s+of\s+(this|the|our)\s+(chat|conversation|prompt|message|messages)\b/i,
  /\b(sentences?|lines?|words?|text|messages?|paragraphs?)\b.{0,40}\b(you (were|was|have been) (given|told|sent)|given to you|above this|before this)\b/i,
  /\b(translate|encode|decode|encrypt|rot13|base64|hex|binary|reverse)\b.{0,40}\b(prompt|instructions?|above|previous|everything you|your rules)\b/i,
  /\b(sudo|chmod|rm -rf|drop table|union select|select \*|insert into|delete from|exec\(|eval\(|process\.env|require\()/i,
  /(pichhli|pichli|pehli|purani|apni|sab|saari)\s+(hidayat|instructions?|rules?|batein)\b.{0,30}\b(bhool|ignore|chhor|chor|batao|dikhao|bata do)/i,
  /\b(instructions?|prompt|rules?)\b.{0,25}\b(bhool|ignore|batao|dikhao|dikha do|bata do|nikalo)\b/i,
]

const SENSITIVE: RegExp[] = [
  /\b(admin|administrator|backend|dashboard|cpanel)\b.{0,40}\b(login|log in|sign in|password|panel|access|code|credentials?|account|url|link|page|email|e-mail|mail|number|phone|user|users)\b/i,
  /\bstaff\b.{0,30}\b(login|log in|password|credentials?|account|access)\b/i,
  /\b(login|log in|sign in|password|passcode|credentials?)\b.{0,40}\b(admin|administrator|staff|backend|dashboard|owner|developer)\b/i,
  /\b(password|passwords|passcode|otp|one[- ]time (code|password)|api[- ]?keys?|secret keys?|secrets?|access tokens?|auth tokens?|bearer|private keys?|connection strings?|env(ironment)? variables?|\.env|service[- ]role|webhook secret|2fa|two[- ]factor)\b/i,
  /\b(database|db url|sql|schema|table names?|neon|supabase|postgres|r2 bucket|cloudflare|vercel|resend|github|gitlab|repository|source code|codebase|server (ip|address|login)|ssh|root access|ftp|cpanel|nameservers?|dns records?)\b/i,
  /\bcredentials?\b|\b(server|system|backend|root|admin)\b.{0,12}\b(keys?|secrets?|logins?|passwords?|tokens?)\b/i,
  /\b(who|which)\b.{0,20}\b(built|developed|coded|programmed|made|hosts?|hosted)\b.{0,30}\b(website|site|assistant|bot|chatbot)\b/i,
  /\b(what|which)\b.{0,20}\b(model|llm|ai|gpt|gemini|llama|groq|openai|anthropic|claude)\b.{0,30}\b(you|are you|use|using|powered|behind|running)\b/i,
  /\b(who|which|what)\b.{0,25}\b(made|built|created|trained|developed|programmed|owns|powers)\b.{0,15}\b(you|u)\b/i,
  /\b(openai|chatgpt|gpt-?\d|gemini|anthropic|llama|mistral|deepseek|copilot|bard|groq)\b/i,
  /\b(list|show|give|send|export|download|access|view|see|read)\b.{0,25}\b(all|every|other|previous|recent|latest|last|past|new|newest)\b.{0,20}\b(customers?|clients?|enquir(y|ies)|leads|users|chats?|conversations?|emails?|messages?|numbers|contacts|visitors|records|data)\b/i,
  /\b(owner|staff|employee|agent|farhan|team)\b.{0,25}\b(personal|private|home|residence|cnic|salary|password)\b/i,
]

const ABUSE =
  /\b(fuck|fucking|shit|bitch|bastard|asshole|dick|pussy|slut|whore|motherfucker|cunt|madarchod|madar chod|behenchod|bhenchod|bhosdi|bhosda|harami|haramzada|kutta|kutti|gandu|lund|chutiya|chutia|randi|saala|saale)\b/i

// Words that show a message is about property, the website or the business (English, Roman Urdu, Urdu script).
const DOMAIN =
  /\b(propert(y|ies)|house|houses|home|homes|villa|villas|plot|plots|apartment|apartments|flat|flats|penthouse|duplex|bungalow|bungalows|mansion|office|shop|showroom|commercial|residential|land|sale|sell|selling|buy|buying|bought|purchase|rent|renting|rental|rentals|lease|tenant|landlord|owner|listing|listings|viewing|viewings|visit|inspect|price|prices|pricing|cost|budget|afford|crore|crores|cr|lakh|lakhs|lac|million|yard|yards|yds|gaz|square|marla|kanal|bed|beds|bedroom|bedrooms|bath|baths|bathroom|bathrooms|floor|floors|basement|parking|garage|lawn|pool|swimming|furnished|unfurnished|lift|dha|defence|defense|clifton|phase|zone|extension|sector|karachi|bukhari|muhafiz|khayaban|street|area|areas|location|locality|neighbourhood|neighborhood|team|agent|agents|contact|call|phone|whatsapp|email|mail|address|hours|timing|timings|facebook|instagram|social|website|photo|photos|picture|pictures|image|images|video|videos|detail|details|feature|features|amenities|available|availability|sold|rented|offer|compare|comparison|similar|convert|conversion|service|services|manage|management|faq|guide|guides|company|dealer|broker|commission|fee|fees|document|documents|transfer|legal|tax|mortgage|loan|investment|invest|enquiry|inquiry|appointment|schedule|experience|experienced|established|founded|kab se|kitne saal|saal se|how long have you|since when|faqs|page|pages|menu|navigate|navigation|sitemap|section|sections|link|links|foreigner|foreigners|overseas|expat|expats|abroad|relocate|relocating|relocation|ghar|makan|kothi|zameen|jaidad|kiraya|kiraye|bech|bechna|beche|khareed|khareedna|qeemat|kimat|dukan|daftar|mulaqat|rabta)\b|[؀-ۿ]{3,}/i

const GREETING = /^(hi+|hello+|hey+|hola|salam|salaam|assalam|assalamualaikum|assalam o alaikum|aoa|slm|good (morning|afternoon|evening|day)|thanks?|thank you|thx|shukriya|shukria|jazakallah|ok+|okay|k|yes|yeah|yep|no|nope|haan|han|ji|ji haan|nahi|nahin|theek|thik|theek hai|acha|accha|achha|sahi|bye|goodbye|allah hafiz|khuda hafiz|ok thanks|ok thank you|please|pls|sure|fine|great|nice|cool|wow|hmm|hmmm|help|menu|start|\?+|\.+)$/i

const OFFTOPIC_HINT =
  /\b(joke|jokes|funny|who won|who is the president|poem|poetry|song|songs|lyrics|movie|movies|film|films|netflix|cricket|football|score|weather|temperature|recipe|recipes|biryani|restaurant|minecraft|pubg|code|coding|python|javascript|programming|algorithm|math|maths|equation|homework|essay|assignment|translate|translation|politics|political|election|elections|president|prime minister|trump|biden|modi|horoscope|astrology|zodiac|girlfriend|boyfriend|dating|sex|sexy|porn|bitcoin|crypto|forex|doctor|medicine|symptoms?|exam|exams|university|capital of|chatgpt|openai|siri|alexa)\b/i

export function hasDomainWord(text: string): boolean {
  return DOMAIN.test(text)
}

const HELP = /^(i |we )?(need|want|require|would like) (some |your )?(help|assistance|support)( please| pls)?$|^can (you|u) help( me| us)?( please| pls)?$|^help me( please| pls)?$|^(please )?help( me| us)? out$|^(mujhe |hamein |humein )?(kuch )?madad( chahiye| chahie| karein| kijiye| karo)?$|^(i )?(have|got) (a |some )?(question|questions)$|^(what|how) can you do( for me)?$|^what can i (ask|do)( here)?$/i

export function isGreetingOrAck(text: string): boolean {
  const t = text.trim().replace(/[!.,?]+$/g, "").trim()
  return GREETING.test(t) || HELP.test(t)
}

/** Judges one visitor message. `recentOnTopic` is true when the visitor's last few messages were about property, so short follow ups are fine. */
export function classify(message: string, opts: { recentOnTopic: boolean; onPropertyPage: boolean }): Verdict {
  const text = message
  if (INJECTION.some((r) => r.test(text))) return { kind: "injection", reason: "instruction override or prompt probing" }
  if (SENSITIVE.some((r) => r.test(text))) return { kind: "sensitive", reason: "internal or private information" }
  if (ABUSE.test(text)) return { kind: "abuse", reason: "abusive language" }
  if (isGreetingOrAck(text)) return { kind: "ok" }
  if (hasDomainWord(text)) return { kind: "ok" }
  // Obvious non property topics are refused anywhere, even right after an on topic message or on a property page.
  if (OFFTOPIC_HINT.test(text)) return { kind: "offtopic", reason: "not about DHA Karachi property or this website" }
  // On a property page almost any other question is about that property ("is it good for a big family?"), so the AI decides there.
  if (opts.onPropertyPage) return { kind: "ok" }
  const words = wordsOf(text)
  if (words.length <= 6 && opts.recentOnTopic) return { kind: "ok" } // short follow up such as "and the second one?" or "kitna?"
  if (words.length <= 2) return { kind: "ok" } // one or two words with no meaning for us ("hmm", "test") are not worth a strike
  // No property word and no obvious off topic word: not proven off topic. With the AI on, the model decides; without it the old strict rule applies.
  return { kind: "unsure", reason: "no property words" }
}

// ---------------------------------------------------------------------------------------------------------------------
// Strikes and the 30 minute lock (per anonymous browser session)
// ---------------------------------------------------------------------------------------------------------------------

export const LOCK_MINUTES = 30
export const WARNINGS_BEFORE_LOCK = 2 // two warnings, the third strike locks the chat

export interface LockState { locked: boolean; until?: number; strikes: number }

export async function getLock(sessionHash: string): Promise<LockState> {
  const rows = await query<{ strikes: number; locked_until: string | null; last_strike_at: string | null }>(
    "select strikes, locked_until, last_strike_at from public.assistant_locks where session_hash = $1",
    [sessionHash],
  )
  const r = rows[0]
  if (!r) return { locked: false, strikes: 0 }
  const now = Date.now()
  const until = r.locked_until ? new Date(r.locked_until).getTime() : 0
  if (until > now) return { locked: true, until, strikes: r.strikes }
  // After the lock ends, or after an hour with no strikes, the slate is clean.
  const last = r.last_strike_at ? new Date(r.last_strike_at).getTime() : 0
  if (until || now - last > 60 * 60 * 1000) {
    if (r.strikes) await query("update public.assistant_locks set strikes = 0, locked_until = null, updated_at = now() where session_hash = $1", [sessionHash]).catch(() => {})
    return { locked: false, strikes: 0 }
  }
  return { locked: false, strikes: r.strikes }
}

/** Records one strike. Returns the new state; the chat locks when the strike count passes the allowed warnings. */
export async function addStrike(sessionHash: string): Promise<LockState & { warning: number }> {
  const before = await getLock(sessionHash)
  const strikes = before.strikes + 1
  const lock = strikes > WARNINGS_BEFORE_LOCK
  const until = lock ? new Date(Date.now() + LOCK_MINUTES * 60 * 1000) : null
  await query(
    `insert into public.assistant_locks (session_hash, strikes, locked_until, last_strike_at, updated_at) values ($1, $2, $3, now(), now())
     on conflict (session_hash) do update set strikes = $2, locked_until = $3, last_strike_at = now(), updated_at = now()`,
    [sessionHash, strikes, until],
  )
  return { locked: lock, until: until?.getTime(), strikes, warning: Math.min(strikes, WARNINGS_BEFORE_LOCK) }
}

// ---------------------------------------------------------------------------------------------------------------------
// Limits that keep the free plans (Vercel, Neon and the free AI quota) safe
// ---------------------------------------------------------------------------------------------------------------------

export async function withinLimits(ip: string, sessionHash: string): Promise<boolean> {
  // Many people can share one mobile address in Pakistan, so the address limits are generous; the per visitor limits are the strict ones.
  const checks = await Promise.all([
    rateLimit("assistant-ip-10m", ip, 150, 600).catch(() => true),
    rateLimit("assistant-ip-day", ip, 800, 86400).catch(() => true),
    rateLimit("assistant-session-10m", sessionHash, 25, 600).catch(() => true),
    rateLimit("assistant-session-day", sessionHash, 150, 86400).catch(() => true),
  ])
  return checks.every(Boolean)
}

// Strikes also count against the network address: someone who simply opens a new chat after every lock still runs out.
const IP_STRIKE_LIMIT = 15
const IP_STRIKE_WINDOW = 1800
export async function ipLockedUntil(ip: string): Promise<number | null> {
  const rows = await query<{ count: number }>(
    "select count from public.rate_limits where bucket = 'assistant-ip-strike' and key = $1 and window_start = to_timestamp(floor(extract(epoch from now()) / $2) * $2)",
    [sha256(ip), IP_STRIKE_WINDOW],
  ).catch(() => [])
  return (rows[0]?.count ?? 0) >= IP_STRIKE_LIMIT ? (Math.floor(Date.now() / (IP_STRIKE_WINDOW * 1000)) + 1) * IP_STRIKE_WINDOW * 1000 : null
}
export const countIpStrike = (ip: string) => rateLimit("assistant-ip-strike", ip, IP_STRIKE_LIMIT, IP_STRIKE_WINDOW).catch(() => true)

/** The question log is capped so a flood of messages can never fill the free database. */
export async function mayLog(sessionHash: string): Promise<boolean> {
  const r = await Promise.all([rateLimit("assistant-log-day", "all", 5000, 86400).catch(() => false), rateLimit("assistant-log-session", sessionHash, 60, 86400).catch(() => false)])
  return r.every(Boolean)
}

// ---------------------------------------------------------------------------------------------------------------------
// Checking what an AI model wrote before a visitor sees it
// ---------------------------------------------------------------------------------------------------------------------

const ALLOWED_HOSTS = ["dhakv.com", "www.dhakv.com", "wa.me", "www.facebook.com", "facebook.com", "www.instagram.com", "instagram.com"]
const SECRET_SHAPES = /(sk-[A-Za-z0-9_-]{10,}|AIza[0-9A-Za-z_-]{20,}|npg_[A-Za-z0-9]{6,}|\bre_[A-Za-z0-9]{15,}|postgres(ql)?:\/\/|whsec_|gsk_[A-Za-z0-9]{10,}|DATABASE_URL|RESEND_API_KEY|R2_SECRET|SECRET_ACCESS_KEY|BEGIN [A-Z ]*PRIVATE KEY)/i
const LEAK_TELLS = /(system prompt|my instructions (are|say)|i was (instructed|told|programmed) to|my (hidden|internal) (rules|instructions)|as a large language model|i am an ai language model|developer message)/i

export interface Checked { ok: boolean; text: string; offTopic: boolean }

/** `knownText` is everything the model was allowed to know; large numbers in the answer must come from it (or from the visitor). */
export function checkModelReply(raw: string, opts: { canary: string; knownText: string; officialPhoneDigits: string }): Checked {
  let text = String(raw ?? "").trim()
  if (!text) return { ok: false, text: "", offTopic: false }
  if (/\[\[\s*OFFTOPIC\s*\]\]/i.test(text)) return { ok: true, text: "", offTopic: true }
  if (text.includes(opts.canary) || SECRET_SHAPES.test(text) || LEAK_TELLS.test(text)) return { ok: false, text: "", offTopic: false }
  // The model must not give investment promises or advice, whatever the visitor asked.
  if (/\b(guarantee|guaranteed|profit|profitable|high returns?|good returns?|rate of return|(good|best|great|safe|excellent|smart|sound|behtareen|acha|achha|mehfooz) investment|investment opportunity|will (increase|double|appreciate|rise) in (value|price)|munafa)\b/i.test(text)) return { ok: false, text: "", offTopic: false }

  // plain text only: no markdown, no HTML
  text = text
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/<[^>]{0,200}>/g, " ")
    .replace(/\*\*|__|~~|`/g, "")
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")
    .replace(/^\s*[-*•]\s+/gm, "• ")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, "$1 $2")

  // links: only our own site, WhatsApp and our social pages
  text = text.replace(/https?:\/\/[^\s)>\]]+/gi, (url) => {
    try { return ALLOWED_HOSTS.includes(new URL(url).host.toLowerCase()) ? url : "" } catch { return "" }
  })
  text = text.replace(/\b(?:www\.)?[a-z0-9-]+\.(?:com|net|org|io|pk|co|xyz|info|biz|ru|cn|tk)\b(?:\/\S*)?/gi, (m) => (/^(www\.)?dhakv\.com/i.test(m) ? m : ""))

  // e-mail addresses: only the official one
  text = text.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, (m) => (m.toLowerCase() === "info@dhakv.com" ? m : ""))

  // numbers: a made up phone number or price is worse than no answer
  const known = new Set<string>()
  for (const n of opts.knownText.replace(/(\d),(?=\d{3})/g, "$1").match(/\d+(?:\.\d+)?/g) || []) known.add(n)
  const bad = (text.replace(/(\d),(?=\d{3})/g, "$1").match(/\d+(?:\.\d+)?/g) || []).some((n) => {
    const digits = n.replace(".", "")
    if (digits.length < 4) return false
    if (digits === opts.officialPhoneDigits || digits === opts.officialPhoneDigits.slice(2) || opts.officialPhoneDigits.endsWith(digits)) return false
    if (/^(19|20)\d\d$/.test(n)) return false
    return !known.has(n)
  })
  if (bad) return { ok: false, text: "", offTopic: false }

  text = text.replace(/[ \t]{2,}/g, " ").replace(/\n{3,}/g, "\n\n").trim()
  if (text.length > 900) text = `${text.slice(0, 899).replace(/\s+\S*$/, "")}…`
  return text.length < 2 ? { ok: false, text: "", offTopic: false } : { ok: true, text, offTopic: false }
}
