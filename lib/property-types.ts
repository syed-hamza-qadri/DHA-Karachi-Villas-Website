// Client-safe property types and formatting (no server imports).
export type Availability = "active" | "under_offer" | "sold" | "rented" | "hidden"
export const availabilityLabels: Record<Availability, string> = {
  active: "Available",
  under_offer: "Under offer",
  sold: "Sold",
  rented: "Rented",
  hidden: "Hidden (draft)",
}

export interface PropertyVideo {
  provider: string
  key: string
  poster: string | null
  status: string
}

// Frontend data contract: the original fields are unchanged; new fields are additive.
export interface Property {
  id: string
  /** Public address segment: /properties/<slug> */
  slug: string
  title: string
  price: number
  location: string
  image: string | null
  images: string[]
  type: string
  status: "For Sale" | "For Rent"
  category: "residential" | "commercial"
  description: string
  bedrooms?: number | null
  bathrooms?: number | null
  area?: string | null
  buildingSize?: string | null
  totalFloors?: number
  parkingSpaces?: number
  zoning?: string
  leaseTerm?: string
  features: string[]
  created_at: string
  availability: Availability
  areaSlug: string | null
  updatedAt: string
  video: PropertyVideo | null
}

export function formatPrice(price: number): string {
  return new Intl.NumberFormat("en-PK", { style: "decimal", minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(price)
}

export function priceWords(price: number): string {
  if (price >= 10_000_000) return `${(price / 10_000_000).toFixed(price % 10_000_000 === 0 ? 0 : 2).replace(/\.?0+$/, "")} Crore`
  if (price >= 100_000) return `${(price / 100_000).toFixed(price % 100_000 === 0 ? 0 : 2).replace(/\.?0+$/, "")} Lakh`
  return formatPrice(price)
}
