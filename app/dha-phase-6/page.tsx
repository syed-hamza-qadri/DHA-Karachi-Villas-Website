import type { Metadata } from "next"
import { SeoLandingPage, seoLandingPages } from "@/components/seo-landing-page"

export const metadata: Metadata = { title: "Houses for Sale in DHA Phase 6", description: "Explore houses for sale in DHA Phase 6, Karachi. Compare villas, family homes and selected residential properties with DHA Karachi Villas.", alternates: { canonical: "/dha-phase-6" } }

export default function DhaPhaseSixPage() { return <SeoLandingPage page={seoLandingPages.phase6} /> }
