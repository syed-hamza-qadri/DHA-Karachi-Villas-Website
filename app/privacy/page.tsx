import type { Metadata } from "next"
import Link from "next/link"
import { ArrowUpRight } from "lucide-react"

export const metadata: Metadata = {
  title: "Privacy",
  description: "How DHA Karachi Villas handles information submitted through this website.",
}

export default function PrivacyPage() {
  return <main className="catalog-page">
    <section className="catalog-page-hero catalog-privacy-hero"><div className="catalog-shell"><p>PRIVACY</p><h1>Simple, respectful <em>use of your information.</em></h1><span>This page explains how enquiry details submitted through DHA Karachi Villas are used.</span></div></section>
    <section className="catalog-section"><div className="catalog-shell catalog-privacy-copy"><p className="catalog-kicker">PRIVACY NOTICE</p><h2>What we collect and why.</h2><div><article><h3>Information you choose to share</h3><p>When you send an enquiry, you may provide your name, phone number, email address, property interest and message. We use this information to respond to your enquiry and discuss relevant property services.</p></article><article><h3>How information is used</h3><p>Your details are used by DHA Karachi Villas to reply, arrange a follow-up where requested and improve the handling of genuine property enquiries. We do not ask for payment details, identity documents or other sensitive records through this public website.</p></article><article><h3>Who can access it</h3><p>Access is limited to authorised people handling enquiries and website operations. Information is not sold to third parties.</p></article><article><h3>Your choices</h3><p>You may ask us to update or remove the details you submitted by contacting the team. Some records may be retained where needed to handle an existing enquiry or meet a reasonable business record requirement.</p></article><article><h3>Updates to this notice</h3><p>This notice may be updated when website tools, enquiry handling or privacy practices change. The latest version will remain on this page.</p></article></div></div></section>
    <section className="catalog-section catalog-soft-section"><div className="catalog-shell catalog-cta catalog-cta-light"><div><p>QUESTIONS ABOUT PRIVACY?</p><h2>Talk to the team directly.</h2></div><Link href="/contact">Contact us <ArrowUpRight size={17} /></Link></div></section>
  </main>
}
