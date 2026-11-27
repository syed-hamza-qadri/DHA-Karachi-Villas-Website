import type { Metadata } from "next"
import { SeoLandingPage, seoLandingPages } from "@/components/seo-landing-page"

export const metadata: Metadata = { title: "Luxury Houses and Villas in DHA Karachi", description: "Explore luxury houses and villas in DHA Karachi, including modern homes and premium family residences. Contact DHA Karachi Villas for current options.", alternates: { canonical: "/luxury-houses-dha-karachi" } }

export default function LuxuryHousesPage() { return <SeoLandingPage page={seoLandingPages.luxury} /> }
