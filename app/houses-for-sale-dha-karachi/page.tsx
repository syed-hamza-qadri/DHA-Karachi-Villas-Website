import type { Metadata } from "next"
import { SeoLandingPage, seoLandingPages } from "@/components/seo-landing-page"

export const metadata: Metadata = { title: "Houses for Sale in DHA Karachi", description: "Explore houses for sale in DHA Karachi, including luxury villas, family homes and selected residential properties. Contact DHA Karachi Villas for current availability.", alternates: { canonical: "/houses-for-sale-dha-karachi" } }

export default function HousesForSalePage() { return <SeoLandingPage page={seoLandingPages.sale} /> }
