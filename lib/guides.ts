export type Guide = {
  slug: string
  category: "Buyer guide" | "Owner guide" | "Market note" | "Viewing guide"
  title: string
  description: string
  introduction: string
  sections: Array<{ title: string; text: string }>
}

export const guides: Guide[] = [
  {
    slug: "shortlist-a-dha-karachi-property",
    category: "Buyer guide",
    title: "How to create a more useful DHA property shortlist",
    description: "A practical starting point for comparing DHA Karachi property options before arranging viewings.",
    introduction: "A good shortlist is not the longest one. It is a small set of properties that fit your location, purpose and practical requirements well enough to justify a conversation and viewing.",
    sections: [
      { title: "Begin with the everyday", text: "Start with the area, property type, intended use and the details that will affect daily life. This makes it easier to remove listings that look attractive but do not fit your actual requirement." },
      { title: "Read the listing details carefully", text: "Check the listed size, bedroom count, property type, location description and available images. If a key detail is unclear, note it for the team rather than assuming it." },
      { title: "Confirm before planning a viewing", text: "Availability and viewing arrangements can change. Ask DHA Karachi Villas to confirm the current position before finalising a visit." },
    ],
  },
  {
    slug: "prepare-your-property-for-listing",
    category: "Owner guide",
    title: "What to prepare before listing a DHA property",
    description: "The essential details that help an owner start a productive property listing conversation.",
    introduction: "You do not need to prepare everything before first contact. A few accurate basics make the first discussion clearer and help the team understand what you need.",
    sections: [
      { title: "Share accurate property basics", text: "Have the property type, DHA area, size, bedroom/bathroom count, sale or rental intention and a short condition summary ready." },
      { title: "Use clear, current visuals", text: "Current photographs and, where available, a short property video help explain the space. Remove personal documents and sensitive information before sharing any material." },
      { title: "Discuss the route to market", text: "The right next step depends on the property and the owner’s current priorities. Pricing, availability and service scope should be discussed directly rather than assumed from an online form." },
    ],
  },
  {
    slug: "what-to-check-at-a-property-viewing",
    category: "Viewing guide",
    title: "What to check at a DHA property viewing",
    description: "A simple viewing checklist for buyers and tenants considering a DHA Karachi property.",
    introduction: "A viewing is the moment to compare a property with your real requirements, not only with the listing photographs. A short checklist keeps the visit focused.",
    sections: [
      { title: "Look beyond the main rooms", text: "Consider access, natural light, storage, parking, condition and how each room will be used. Take notes so that different viewings can be compared later." },
      { title: "Ask practical questions", text: "Ask the team about the details relevant to your own search. Any official transfer, membership, legal or authority process should be verified with the relevant authority or qualified professional." },
      { title: "Take time before deciding", text: "A useful viewing gives you information. If the property is a fit, the team can explain the practical next step and help you arrange a follow up." },
    ],
  },
  {
    slug: "compare-property-details-not-only-price",
    category: "Market note",
    title: "Compare property details, not only the headline price",
    description: "A market note approach to comparing DHA Karachi listings without relying on one number alone.",
    introduction: "A headline price is only one part of a property decision. Comparing the full set of details makes a shortlist more useful and avoids treating different properties as if they were identical.",
    sections: [
      { title: "Compare like with like", text: "Compare properties with a similar purpose, type, location, size and condition. A large difference in one of these details can make a simple price comparison misleading." },
      { title: "Keep availability current", text: "Ask for an availability confirmation before investing time in a property. Online listing information is a useful starting point, not a substitute for a current conversation." },
      { title: "Use verified advice for formal decisions", text: "This note is general property guidance, not a valuation, legal opinion or investment recommendation. Seek appropriate professional or official advice for formal decisions." },
    ],
  },
]

export function getGuide(slug: string) {
  return guides.find((guide) => guide.slug === slug)
}
