import type { Metadata } from "next"
import { SeoLandingPage, seoLandingPages } from "@/components/seo-landing-page"

export const metadata: Metadata = { title: "Residential Plots in DHA Karachi", description: "Explore selected residential plots in DHA Karachi and speak with DHA Karachi Villas about location, size and current availability.", alternates: { canonical: "/residential-plots-dha-karachi" } }

export default function ResidentialPlotsPage() { return <SeoLandingPage page={seoLandingPages.plots} /> }
