// Readable, search-friendly property addresses (pure; safe on server and client).
//
// A listing keeps its internal id (for example "MB3416" or the legacy "ID # KI6552") for staff and records,
// but its public address is built from the title and the cleaned id:
//   /properties/325-yards-independent-house-for-sale-dha-phase-6-mb3416
// Old id-based addresses keep working: they redirect permanently to the new one.

export const slugify = (text: string) =>
  text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")

/** Id as people should read it: the legacy "ID # " prefix is dropped. */
export const displayId = (id: string) => id.replace(/^\s*id\s*#?\s*/i, "").trim() || id

/** Public address segment for a listing. The id is last so every address is unique and recognisable. */
export function makeSlug(title: string, id: string) {
  let head = slugify(title)
  if (head.length > 64) head = head.slice(0, 64).replace(/-[^-]*$/, "")
  const tail = slugify(displayId(id)) || "listing"
  return head ? `${head}-${tail}` : tail
}

/** Listings are often pasted from social media with decorative letters (bold or squared alphabets, full width digits).
 *  Search engines, screen readers and AI tools read those as symbols, so they are shown and indexed as plain text. */
export const plain = (text: string) => text.normalize("NFKC").replace(/(?<=[A-Za-z]{2})-(?=[A-Za-z]{2})/g, " ").replace(/[ 	]{2,}/g, " ")
