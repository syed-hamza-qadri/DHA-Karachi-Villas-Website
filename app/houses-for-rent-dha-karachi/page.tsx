import type { Metadata } from "next"
import { SeoLandingPage, seoLandingPages } from "@/components/seo-landing-page"

export const metadata: Metadata = { title: "Houses for Rent in DHA Karachi", description: "Find houses for rent in DHA Karachi, including furnished homes, villas and corporate accommodation options in DHA Phase 6 and Phase 8.", alternates: { canonical: "/houses-for-rent-dha-karachi" } }

export default function HousesForRentPage() { return <SeoLandingPage page={seoLandingPages.rent} /> }
