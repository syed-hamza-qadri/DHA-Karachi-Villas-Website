import { faqQuestions } from "@/lib/faq"
import { guides } from "@/lib/guides"
import { areas, topLevelAreas } from "@/lib/locations"
import { site } from "@/lib/site"
import { wordsOf } from "@/lib/assistant/text"

// Everything the assistant knows about the business itself. It is built from the same sources as the website pages
// (site settings, FAQ, guides, area list), so the assistant and the site can never disagree.

export const OFFICIAL_PHONE_DIGITS = site.phoneTel.replace(/\D/g, "") // 923111468222

export const businessFacts = (): string => [
  `${site.name} is a Karachi real estate agency focused on residential property in DHA Karachi (Phases 1 to 8 with extensions and zones) and Clifton. It helps people buy, sell and rent houses, villas, residential plots and apartments, and offers property management support. The main focus is DHA Phase 6 and DHA Phase 8.`,
  `Office: ${site.address.street}, ${site.address.city}, Pakistan. Hours: ${site.hours} (Pakistan time).`,
  `Phone and WhatsApp: ${site.phoneDisplay}. Email: ${site.email}. Contact page: ${site.url}/contact.`,
  `Facebook: ${site.social.facebook}  Instagram: ${site.social.instagram} (@dhakarachivillas)  WhatsApp: ${site.social.whatsapp}`,
  "Services: buying, renting, listing a property for sale or rent (page: /sell), and property management for owners (page: /property-management). Corporate accommodation enquiries are welcome once availability is confirmed.",
  "Every listing price is an asking price in Pakistani rupees. Availability, price and viewing arrangements are always confirmed by a team member before a viewing. The assistant cannot book a viewing itself; it can pass a viewing request to the team.",
  "The website does not give legal, tax, valuation, mortgage or official DHA transfer advice. Those must be confirmed with DHA or a qualified professional. The team can guide on the next practical step.",
  "Listings are written by the team. Each listing page shows price, size in square yards, bedrooms, bathrooms, location, features and photos. Listing ids look like MB3416.",
  `Areas covered: ${topLevelAreas().map((a) => a.name).join(", ")}. Sub areas include extensions, DHA Phase 8 Zones A to E and Sector E-8, Clifton Blocks 1 to 9, Bath Island and Civil Lines.`,
].join("\n")

export const faqFacts = (): string => faqQuestions.map(([q, a]) => `Q: ${q}\nA: ${a}`).join("\n")

export const guideFacts = (): string => guides.map((g) => `${g.title} (${site.url}/guides/${g.slug}): ${g.description}`).join("\n")

export interface PageInfo { title: string; summary: string; chips: string[] }

/** What each page of the site is for, so the assistant can answer "what is this page?" and suggest the right next step. */
export function pageInfo(path: string): PageInfo {
  const p = path.replace(/\/+$/, "") || "/"
  if (p === "/") return { title: "Home", summary: "The home page: featured listings, ways to start (buy, rent, list), areas, guides and contact options.", chips: ["Find a property", "List my property", "Contact the team"] }
  if (p === "/properties") return { title: "All properties", summary: "The full property directory with search and filters (for sale or rent, type, area, price). 18 listings per page.", chips: ["Help me search", "Houses for rent", "Plots for sale"] }
  if (p.startsWith("/properties/")) return { title: "A property page", summary: "A single listing with photos, price, size, features and ways to contact the team.", chips: ["Price and size", "Key features", "Request a viewing", "Similar properties"] }
  if (p === "/areas" || p.startsWith("/areas/")) return { title: "Areas", summary: "Browse listings by DHA phase, extension, zone or Clifton block.", chips: ["Show listings here", "Other areas", "Contact the team"] }
  if (p === "/dha-phase-6" || p === "/dha-phase-8") return { title: p === "/dha-phase-6" ? "DHA Phase 6" : "DHA Phase 8", summary: "A guide page for this DHA phase with its current listings.", chips: ["Show listings here", "What to consider", "Contact the team"] }
  if (p === "/houses-for-sale-dha-karachi") return { title: "Houses for sale in DHA Karachi", summary: "Information and current listings for houses for sale in DHA Karachi.", chips: ["Show houses for sale", "Budget help", "Request a viewing"] }
  if (p === "/houses-for-rent-dha-karachi") return { title: "Houses for rent in DHA Karachi", summary: "Information and current listings for houses for rent in DHA Karachi.", chips: ["Show houses for rent", "Budget help", "Contact the team"] }
  if (p === "/luxury-houses-dha-karachi") return { title: "Luxury houses in DHA Karachi", summary: "Luxury houses and villas in DHA Karachi.", chips: ["Show luxury houses", "Contact the team"] }
  if (p === "/residential-plots-dha-karachi") return { title: "Residential plots in DHA Karachi", summary: "Residential plots in DHA Karachi.", chips: ["Show plots", "Contact the team"] }
  if (p === "/sell") return { title: "List a property", summary: "Owners share the basics of a property they want to sell or rent out; the team reviews it and agrees the route to market.", chips: ["How do I list?", "What details do you need?", "Contact the team"] }
  if (p === "/property-management") return { title: "Property management", summary: "Support for owners with enquiries, viewings, listing information and communication.", chips: ["What is included?", "Contact the team"] }
  if (p === "/services") return { title: "Services", summary: "The four services: buy, rent, list a property, property management.", chips: ["Buy", "Rent", "List my property"] }
  if (p === "/about") return { title: "About us", summary: "Who DHA Karachi Villas is, its focus on DHA Phase 6 and 8, and the Bukhari Commercial Lane 15 office.", chips: ["Where is the office?", "Contact the team"] }
  if (p === "/contact") return { title: "Contact", summary: "Phone, WhatsApp, email, office address, hours and the enquiry form.", chips: ["Office hours", "WhatsApp the team", "Where is the office?"] }
  if (p === "/faq") return { title: "FAQ", summary: "Answers about viewings, listings, rentals, enquiries and DHA procedures.", chips: ["How do I request a viewing?", "Do you give legal advice?"] }
  if (p === "/guides" || p.startsWith("/guides/")) return { title: "Guides", summary: "Short practical guides for buyers, tenants and owners.", chips: ["Viewing checklist", "How to shortlist"] }
  if (p === "/privacy") return { title: "Privacy notice", summary: "What personal details are collected and why.", chips: ["Contact the team"] }
  return { title: "This website", summary: "The DHA Karachi Villas website.", chips: ["Find a property", "Contact the team"] }
}

const STOP = new Set(["the", "a", "an", "is", "are", "do", "does", "you", "your", "i", "my", "me", "can", "how", "what", "to", "for", "of", "and", "or", "in", "on", "it", "this", "that", "with", "have", "has", "be", "we", "us", "please", "tell", "about", "there", "any", "want", "need", "kya", "hai", "ka", "ki", "ke", "se", "mein", "ko", "aur"])

/** Best matching FAQ entry for a question (simple word overlap), or null when nothing is close enough. */
export function matchFaq(question: string): { q: string; a: string } | null {
  const qw = new Set(wordsOf(question).filter((w) => w.length > 2 && !STOP.has(w)))
  if (!qw.size) return null
  let best: { q: string; a: string; score: number } | null = null
  for (const [q, a] of faqQuestions) {
    const fw = new Set(wordsOf(`${q} ${q} ${a}`).filter((w) => w.length > 2 && !STOP.has(w)))
    let hit = 0
    for (const w of qw) if (fw.has(w)) hit++
    const score = hit / Math.min(qw.size, 6)
    if (!best || score > best.score) best = { q, a, score }
  }
  return best && best.score >= 0.6 && best.score > 0 ? { q: best.q, a: best.a } : null
}

export const areaNames = () => areas.map((a) => a.name)
