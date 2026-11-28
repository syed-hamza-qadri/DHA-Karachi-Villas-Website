import type { Metadata } from "next"
import Link from "next/link"
import { ArrowLeft, ArrowUpRight } from "lucide-react"
import { getGuide, guides } from "@/lib/guides"
import { notFound } from "next/navigation"

export function generateStaticParams() {
  return guides.map((guide) => ({ slug: guide.slug }))
}

export async function generateMetadata({ params: paramsPromise }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const params = await paramsPromise
  const guide = getGuide(params.slug)
  return guide ? { title: guide.title.length + 21 <= 65 ? guide.title : { absolute: guide.title }, description: guide.description } : { title: "Guide not found" }
}

export default async function GuideArticlePage({ params: paramsPromise }: { params: Promise<{ slug: string }> }) {
  const params = await paramsPromise
  const guide = getGuide(params.slug)
  if (!guide) notFound()

  return <main className="catalog-page">
    <article className="catalog-guide-article"><div className="catalog-shell"><Link className="catalog-detail-back" href="/guides"><ArrowLeft size={15} />Back to guides</Link><p className="catalog-kicker">{guide.category}</p><h1>{guide.title}</h1><p className="catalog-guide-lead">{guide.introduction}</p><div className="catalog-guide-body">{guide.sections.map((section, index) => <section key={section.title}><span>0{index + 1}</span><h2>{section.title}</h2><p>{section.text}</p></section>)}</div><div className="catalog-guide-note"><strong>Need help with a specific property?</strong><span>Talk to DHA Karachi Villas to confirm current availability and discuss the practical next step.</span><Link href="/contact">Talk to the team <ArrowUpRight size={16} /></Link></div></div></article>
  </main>
}
