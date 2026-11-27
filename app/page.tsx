import type { Metadata } from "next"
import { HomeRedesign } from "@/components/home-redesign"
import { listPublicProperties } from "@/lib/properties"

export const revalidate = 300

export const metadata: Metadata = {
  title: "Luxury Houses, Villas and Rentals in DHA Karachi",
  description: "Discover luxury houses, villas and residential properties for sale and rent in DHA Karachi. Expert property assistance in DHA Phase 6 and Phase 8.",
  alternates: { canonical: "/" },
}

export default async function HomePage() {
  const latest = await listPublicProperties({ limit: 6, slim: true }).catch(() => [])
  return <HomeRedesign initialProperties={latest} />
}
