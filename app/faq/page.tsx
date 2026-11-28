import type { Metadata } from "next"
import Link from "next/link"
import { ArrowUpRight, CircleHelp } from "lucide-react"
import { jsonLd } from "@/lib/json-ld"
import { faqQuestions as questions } from "@/lib/faq"

export const metadata: Metadata = {
  title: "Property Questions and Answers",
  description: "Answers to common DHA Karachi property search, viewing, listing and enquiry questions.",
}


const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: questions.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
}

export default function FaqPage() {
  return <main className="catalog-page">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(faqSchema) }} />
    <section className="catalog-page-hero catalog-faq-hero"><div className="catalog-shell"><p>HELPFUL ANSWERS</p><h1>Questions before the <em>next step.</em></h1><span>Practical answers about searching, viewing, renting and listing a DHA Karachi property.</span></div></section>
    <section className="catalog-section"><div className="catalog-shell catalog-faq-layout"><div><p className="catalog-kicker">FREQUENTLY ASKED QUESTIONS</p><h2>Clearer before you call.</h2><p>For official DHA transfer, membership and documentation procedures, always verify the latest information directly with DHA Karachi.</p><a className="catalog-text-link" href="https://www.dhakarachi.org/faqs/" target="_blank" rel="noreferrer">Visit DHA Karachi&apos;s official FAQs <ArrowUpRight size={16} /></a></div><div className="catalog-faq-list">{questions.map(([question, answer]) => <article key={question}><CircleHelp size={20} /><div><h3>{question}</h3><p>{answer}</p></div></article>)}</div></div></section>
    <section className="catalog-section"><div className="catalog-shell catalog-cta"><div><p>STILL NEED HELP?</p><h2>Speak directly with the team.</h2></div><Link href="/contact">Contact us <ArrowUpRight size={17} /></Link></div></section>
  </main>
}
