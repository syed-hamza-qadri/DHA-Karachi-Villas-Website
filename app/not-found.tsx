import type { Metadata } from "next"
import Link from "next/link"
import { ArrowUpRight, Compass } from "lucide-react"
import { whatsappLink } from "@/lib/site"

export const metadata: Metadata = { title: "Page not found", robots: { index: false, follow: false } }

// Branded 404 (the framework default is a plain black screen). Still returns HTTP 404.
export default function NotFound() {
  return <main className="catalog-page">
    <section className="catalog-page-hero"><div className="catalog-shell">
      <p>ERROR 404</p>
      <h1>This page could <em>not be found.</em></h1>
      <span>The link may be old, or the property may no longer be listed. Browse current properties or ask the team.</span>
    </div></section>
    <section className="catalog-section"><div className="catalog-shell">
      <div className="catalog-empty">
        <Compass size={24} />
        <strong>Let us help you find the right page.</strong>
        <span>Start from the property directory, the areas list, or message the team directly.</span>
        <div style={{ display: "flex", flexWrap: "wrap", gap: ".75rem", justifyContent: "center", marginTop: "1rem" }}>
          <Link href="/properties" className="catalog-dark-button" style={{ color: "#fff" }}>Browse properties <ArrowUpRight size={16} /></Link>
          <Link href="/areas" className="catalog-dark-button" style={{ color: "#fff" }}>Explore areas <ArrowUpRight size={16} /></Link>
          <a href={whatsappLink("Hi, I could not find a page on your website.")} target="_blank" rel="noopener noreferrer" className="catalog-dark-button" style={{ color: "#fff" }}>WhatsApp the team <ArrowUpRight size={16} /></a>
        </div>
      </div>
    </div></section>
  </main>
}
