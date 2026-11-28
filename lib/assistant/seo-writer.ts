import { formatPrice, priceWords } from "@/lib/property-types"

// Helps the team write listing titles and descriptions that search engines and AI assistants understand.
// Rule based on purpose: it only rearranges the facts the team typed (size, bedrooms, price, features), it invents nothing.

export interface WriterInput {
  title?: string
  description?: string
  type?: string
  status?: string
  category?: string
  location?: string
  price?: number | string | null
  area?: string | null
  buildingSize?: string | null
  bedrooms?: number | string | null
  bathrooms?: number | string | null
  features?: string[]
}
export interface Check { level: "good" | "fix"; text: string }
export interface Suggestion { title: string; description: string; checks: Check[] }

const DECORATIVE = /[\u{1D400}-\u{1D7FF}\u{FF00}-\u{FFEF}\u{1F100}-\u{1F1FF}\u{24B6}-\u{24E9}\u{2460}-\u{2473}]/u
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{2B06}\u{2705}\u{274C}]/u
const plain = (s: string) => s.normalize("NFKC").replace(EMOJI, " ").replace(/\s+/g, " ").trim()
const noHyphen = (s: string) => s.replace(/(?<=\S)\s*[-–—]\s*(?=\S)/g, " ").replace(/\s+/g, " ").trim()
const titleCase = (s: string) => s.replace(/\b([a-z])([a-z]*)\b/gi, (_, a: string, b: string) => (b.length <= 1 && /^(a|an|of|in|at|to|for)$/i.test(a + b) ? (a + b).toLowerCase() : a.toUpperCase() + b.toLowerCase()))
const num = (v: unknown) => { const n = Number(String(v ?? "").replace(/[^0-9.]/g, "")); return Number.isFinite(n) && n > 0 ? n : null }

export function writeListing(input: WriterInput): Suggestion {
  const type = plain(String(input.type || "property")).toLowerCase()
  const typeWord = titleCase(type === "other" ? "property" : type)
  const rent = /rent/i.test(String(input.status))
  const yards = num(String(input.area ?? "").match(/\d[\d,.]*/)?.[0])
  const beds = num(input.bedrooms)
  const baths = num(input.bathrooms)
  const price = num(input.price)
  const location = noHyphen(plain(String(input.location || ""))).replace(/,?\s*karachi\s*$/i, "")
  const features = (input.features || []).map((f) => noHyphen(plain(f))).filter(Boolean)
  const hay = plain(`${input.title ?? ""} ${input.description ?? ""} ${features.join(" ")}`).toLowerCase()
  const condition = /brand\s*new/.test(hay) ? "Brand New" : /renovated/.test(hay) ? "Renovated" : /fully furnished|furnished/.test(hay) ? "Furnished" : /luxur/.test(hay) ? "Luxury" : ""

  // title: size, condition, type, purpose, place (plain words, about 60 to 70 characters)
  const parts = [yards ? `${yards} Yards` : "", condition, typeWord, rent ? "for Rent" : "for Sale", location]
  let title = parts.filter(Boolean).join(" ").replace(/\s+/g, " ").trim()
  if (title.length > 70) title = title.slice(0, 70).replace(/\s+\S*$/, "")

  // description: facts first, then features, then the next step
  const lines: string[] = []
  lines.push(`${typeWord} ${rent ? "for rent" : "for sale"}${location ? ` in ${location}` : ""}, Karachi.`)
  const facts: string[] = []
  if (yards) facts.push(`${yards} Sq. Yards plot`)
  if (input.buildingSize) facts.push(`${noHyphen(plain(String(input.buildingSize)))} covered area`)
  if (beds) facts.push(`${beds} bedroom${beds === 1 ? "" : "s"}`)
  if (baths) facts.push(`${baths} bathroom${baths === 1 ? "" : "s"}`)
  if (facts.length) lines.push(`${facts.join(", ")}.`)
  if (price) lines.push(`Asking price PKR ${formatPrice(price)} (${priceWords(price)})${rent ? " per month" : ""}.`)
  if (features.length) lines.push(`Features include ${features.slice(0, 12).join(", ")}.`)
  lines.push("Contact DHA Karachi Villas to arrange a viewing. Availability is confirmed by the team.")
  const description = lines.join(" ")

  // checks on what is typed now
  const t = String(input.title ?? ""), d = String(input.description ?? "")
  const checks: Check[] = []
  const check = (bad: boolean, fix: string, good: string) => checks.push({ level: bad ? "fix" : "good", text: bad ? fix : good })
  if (t) {
    check(DECORATIVE.test(t) || DECORATIVE.test(d), "Decorative or bold lookalike letters are used. Write normal letters, search engines and screen readers cannot read the fancy ones.", "Plain letters are used.")
    check(EMOJI.test(t), "The title has an emoji. Keep the title to words and numbers.", "No emoji in the title.")
    check(t.length < 25 || t.length > 75, `The title is ${t.length} characters. Aim for 40 to 70 (size, type, for sale or rent, area).`, "Title length is good.")
    check(!/\bfor (sale|rent)\b/i.test(t), "Say \"for Sale\" or \"for Rent\" in the title.", "The title says whether it is for sale or rent.")
    check(!/\d+\s*(sq\.?\s*)?(yards?|yds|sq|marla|kanal)/i.test(t) && type !== "apartment", "Put the size in the title (for example 500 Yards).", "The size is in the title.")
    check(/\w\s*[-–—]\s*\w/.test(t + " " + d), "Hyphens are used between words. Use a space instead.", "No hyphens between words.")
  }
  if (d) {
    check(d.replace(/\s+/g, " ").length < 150, "The description is short. Add size, bedrooms, bathrooms, location and the main features (150 words or more is ideal).", "The description has enough detail.")
    check(!/\bbed/i.test(d) && !!beds, "The description does not mention bedrooms. Add the number of bedrooms and bathrooms.", "Bedrooms are mentioned.")
    const caps = (d.match(/\b[A-Z]{4,}\b/g) || []).length
    check(caps > 6, "Many words are in capital letters. Use normal sentence case.", "Capital letters are used normally.")
  }
  check(features.length < 3, "Add at least 3 features (for example basement, lawn, parking).", "Several features are listed.")
  check(!yards && type !== "apartment", "The plot area is empty. Fill it in so size shows on the website and in search results.", "Plot area is filled in.")
  if (type !== "plot") check(!beds, "Bedrooms are empty. Fill them in.", "Bedrooms are filled in.")
  return { title, description, checks }
}
