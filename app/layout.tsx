import type React from "react"
import { jsonLd } from "@/lib/json-ld"
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { SiteChrome } from "@/components/site-chrome"
import { PerfBeacon } from "@/components/perf-beacon"
import { Toaster } from "@/components/ui/toaster"
import { ThemeProvider } from "@/components/theme-provider"
import { site, socialLinks } from "@/lib/site"

const inter = Inter({ subsets: ["latin"], variable: "--font-sans", display: "swap" })

export const metadata: Metadata = {
  metadataBase: new URL("https://www.dhakv.com"),
  // Every page without its own canonical gets one for its own address (pages that set one keep theirs).
  alternates: { canonical: "./" },
  title: {
    default: "DHA Karachi Properties | DHA Karachi Villas",
    template: "%s | DHA Karachi Villas",
  },
  description:
    "DHA Karachi Villas helps buyers, sellers and tenants explore luxury houses, villas, residential plots and rental properties across DHA Karachi, including Phase 6 and Phase 8.",
  keywords: [
    "DHA Karachi real estate",
    "house for sale in DHA Karachi",
    "houses for sale in DHA Phase 6",
    "houses for sale in DHA Phase 8",
    "luxury houses for sale in DHA Karachi",
    "house for rent in DHA Karachi",
    "furnished house for rent DHA Karachi",
    "sell my house in DHA Karachi",
    "property valuation DHA Karachi",
    "DHA Karachi Villas",
    "premium properties DHA",
    "luxury apartments DHA",
    "DHA Karachi investment",
    "houses for sale DHA",
    "plots for sale DHA Karachi",
    "real estate DHA Karachi",
  ],
  authors: [{ name: "DHA Karachi Villas" }],
  openGraph: {
    title: "DHA Karachi Properties | DHA Karachi Villas",
    description:
      "Explore luxury houses, villas, residential plots and rental properties across DHA Karachi, including Phase 6 and Phase 8.",
    url: "/",
    siteName: "DHA Karachi Villas",
    type: "website",
    locale: "en_PK",
  },
  twitter: {
    card: "summary_large_image",
    title: "DHA Karachi Properties | DHA Karachi Villas",
    description:
      "Explore luxury houses, villas, residential plots and rental properties across DHA Karachi, including Phase 6 and Phase 8.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
}

const businessSchema = {
  "@context": "https://schema.org",
  "@type": "RealEstateAgent",
  "@id": `${site.url}/#agency`,
  name: site.name,
  url: site.url,
  logo: `${site.url}/icon.png`,
  image: `${site.url}/icon.png`,
  telephone: site.phoneTel,
  email: site.email,
  description: "Residential real estate assistance for luxury houses, villas, residential plots and rental properties in DHA Karachi and Clifton, with particular focus on DHA Phase 6 and DHA Phase 8.",
  address: { "@type": "PostalAddress", streetAddress: site.address.street, addressLocality: site.address.city, addressCountry: site.address.country },
  areaServed: ["DHA Karachi", "DHA Phase 6", "DHA Phase 8", "Clifton"],
  openingHoursSpecification: [{ "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], opens: "10:00", closes: "20:00" }],
  sameAs: socialLinks.filter((l) => l.id !== "whatsapp").map((l) => l.href),
}

const websiteSchema = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": `${site.url}/#website`,
  url: site.url,
  name: site.name,
  inLanguage: "en-PK",
  publisher: { "@id": `${site.url}/#agency` },
  potentialAction: { "@type": "SearchAction", target: { "@type": "EntryPoint", urlTemplate: `${site.url}/properties?search={search_term_string}` }, "query-input": "required name=search_term_string" },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en-PK" suppressHydrationWarning>
      <body className={inter.variable}>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd([businessSchema, websiteSchema]) }} />
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
          <SiteChrome>{children}</SiteChrome>
          <PerfBeacon />
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  )
}
