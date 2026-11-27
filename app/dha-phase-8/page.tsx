import type { Metadata } from "next"
import { SeoLandingPage, seoLandingPages } from "@/components/seo-landing-page"

export const metadata: Metadata = { title: "Houses for Sale in DHA Phase 8", description: "Explore houses for sale in DHA Phase 8, Karachi. Discover villas, premium residences and selected plot opportunities with DHA Karachi Villas.", alternates: { canonical: "/dha-phase-8" } }

export default function DhaPhaseEightPage() { return <SeoLandingPage page={seoLandingPages.phase8} /> }
