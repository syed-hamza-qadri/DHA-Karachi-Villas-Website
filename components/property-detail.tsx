"use client"

import Link from "next/link"
import { useEffect, useMemo, useRef, useState } from "react"
import { ArrowLeft, ArrowUpRight, Bath, BedDouble, Building2, CheckCircle2, ChevronLeft, ChevronRight, Facebook, Instagram, MapPin, Maximize2, MessageCircle, Phone, ShieldCheck } from "lucide-react"
import { MediaImage } from "@/components/media-image"
import { MEDIA_BASE, PLACEHOLDER_IMAGE, responsiveImage } from "@/lib/media"
import { availabilityLabels, formatPrice, type Property } from "@/lib/property-types"
import { displayId } from "@/lib/slug"
import { site, whatsappLink } from "@/lib/site"

// The property is fetched on the server (crawlable, fast). This component only handles the gallery interaction.
const GALLERY_SIZES = "(max-width: 1100px) 100vw, 760px"

// Fetches and decodes a photo the same way the gallery will display it, so switching to it is instant.
function warm(url: string, keep: HTMLImageElement[]) {
  const r = responsiveImage(url, GALLERY_SIZES)
  const img = new Image()
  if (r.srcSet) { img.sizes = r.sizes ?? ""; img.srcset = r.srcSet }
  img.decoding = "async"
  img.src = r.src
  keep.push(img) // keep a reference so the decoded bitmap is not discarded
  return img.decode ? img.decode().catch(() => {}) : Promise.resolve()
}

export function PropertyDetail({ property }: { property: Property }) {
  const [selectedImage, setSelectedImage] = useState(0)
  const [playVideo, setPlayVideo] = useState(false)

  const images = useMemo(
    () => Array.from(new Set([...property.images, property.image].filter((image): image is string => typeof image === "string" && image.length > 0))),
    [property],
  )
  const image = images[selectedImage] || PLACEHOLDER_IMAGE
  const warmed = useRef<HTMLImageElement[]>([])
  const touchX = useRef<number | null>(null)

  // After the first photo is on screen, quietly load the rest (neighbours first, two at a time). Skipped on Data Saver.
  useEffect(() => {
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
    if (images.length < 2 || saveData) return
    let stop = false
    const order = images.map((_, i) => i).filter((i) => i !== 0).sort((a, b) => Math.min(a, images.length - a) - Math.min(b, images.length - b))
    const run = async () => {
      const queue = [...order]
      const worker = async () => { while (!stop && queue.length) { const i = queue.shift()!; await warm(images[i], warmed.current) } }
      await Promise.all([worker(), worker()])
    }
    const t = window.setTimeout(() => { void run() }, 400)
    return () => { stop = true; window.clearTimeout(t) }
  }, [images])
  const area = property.area || property.buildingSize
  const whatsappUrl = whatsappLink(`Hi, I am interested in ${property.title} (Property ID: ${displayId(property.id)}). Please share more details.`)
  const previousImage = () => setSelectedImage((current) => (current - 1 + images.length) % images.length)
  const nextImage = () => setSelectedImage((current) => (current + 1) % images.length)
  const unavailable = property.availability === "sold" || property.availability === "rented"

  return <main className="catalog-page catalog-detail-page">
    <section className="catalog-section catalog-detail-section">
      <div className="catalog-shell catalog-detail-grid">
        <article className="catalog-detail-content">
          <nav aria-label="Breadcrumb"><Link href="/properties" className="catalog-detail-back"><ArrowLeft size={17} />All properties</Link></nav>
          <p className="catalog-detail-eyebrow">{property.status} · {property.type}{property.availability !== "active" ? ` · ${availabilityLabels[property.availability]}` : ""}</p>
          <h1>{property.title}</h1>
          {unavailable ? <p className="catalog-detail-note"><ShieldCheck size={18} />This property is no longer available. Please browse similar listings or contact the team.</p> : null}

          <div className="catalog-detail-gallery" tabIndex={0} aria-label="Photo gallery. Use the left and right arrow keys to change photo."
            onKeyDown={(e) => { if (images.length > 1 && e.key === "ArrowLeft") { e.preventDefault(); previousImage() } else if (images.length > 1 && e.key === "ArrowRight") { e.preventDefault(); nextImage() } }}
            onTouchStart={(e) => { touchX.current = e.touches[0].clientX }}
            onTouchEnd={(e) => { const x0 = touchX.current; touchX.current = null; if (x0 == null || images.length < 2) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 45) { if (dx < 0) nextImage(); else previousImage() } }}>
            <MediaImage src={image} alt={`${property.title}, ${property.location}`} className="catalog-detail-image" sizes={GALLERY_SIZES} priority width={1600} height={1100} />
            {images.length > 1 ? <>
              <button type="button" className="catalog-gallery-arrow is-left" onClick={previousImage} aria-label="Previous property image"><ChevronLeft size={21} /></button>
              <button type="button" className="catalog-gallery-arrow is-right" onClick={nextImage} aria-label="Next property image"><ChevronRight size={21} /></button>
              <div className="catalog-gallery-count">{selectedImage + 1} / {images.length}</div>
            </> : null}
          </div>

          {images.length > 1 ? <div className="catalog-detail-thumbnails">{images.map((thumbnail, index) => <button type="button" className={index === selectedImage ? "is-active" : ""} onClick={() => setSelectedImage(index)} key={`${thumbnail}-${index}`} aria-label={`View image ${index + 1}`}><MediaImage src={thumbnail} alt="" sizes="120px" width={240} height={180} /></button>)}</div> : null}

          {property.video ? <div className="catalog-detail-gallery" style={{ marginTop: "1rem" }}>
            {playVideo
              ? <video controls autoPlay playsInline preload="metadata" poster={property.video.poster ?? undefined} style={{ display: "block", width: "100%", background: "#000" }} src={`${MEDIA_BASE}/${property.video.key}`} />
              : <button type="button" onClick={() => setPlayVideo(true)} aria-label="Play property video" style={{ display: "block", width: "100%", position: "relative", padding: 0, border: 0, background: "#142b3a", cursor: "pointer" }}>
                  {property.video.poster ? <MediaImage src={property.video.poster} alt={`Video tour of ${property.title}`} className="catalog-detail-image" sizes="(max-width: 1100px) 100vw, 760px" width={1600} height={1100} /> : <span style={{ display: "block", aspectRatio: "16 / 9" }} />}
                  <span style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", color: "#fff", fontWeight: 600, fontSize: "1.05rem", textShadow: "0 1px 8px rgb(0 0 0 / .5)" }}>&#9654; Watch video tour</span>
                </button>}
          </div> : null}

          <div className="catalog-detail-facts">
            <div><small>Property type</small><strong><Building2 size={16} />{property.type}</strong></div>
            <div><small>Location</small><strong><MapPin size={16} />{property.location}</strong></div>
            <div><small>Purpose</small><strong><CheckCircle2 size={16} />{property.status}</strong></div>
            {property.category === "residential" && property.bedrooms ? <div><small>Bedrooms</small><strong><BedDouble size={16} />{property.bedrooms} bed</strong></div> : null}
            {property.category === "residential" && property.bathrooms ? <div><small>Bathrooms</small><strong><Bath size={16} />{property.bathrooms} bath</strong></div> : null}
            {area ? <div><small>{property.category === "commercial" ? "Building size" : "Area"}</small><strong><Maximize2 size={16} />{area}</strong></div> : null}
          </div>

          <section className="catalog-detail-copy">
            <p className="catalog-kicker">ABOUT THIS PROPERTY</p>
            <h2>Details that matter.</h2>
            <p style={{ whiteSpace: "pre-line" }}>{property.description}</p>
            <p className="catalog-detail-note"><ShieldCheck size={18} />Availability, specifications and viewing arrangements are confirmed by the DHA Karachi Villas team before you proceed.</p>
          </section>

          {property.features.length ? <section className="catalog-detail-copy catalog-detail-features"><p className="catalog-kicker">FEATURES & AMENITIES</p><div>{property.features.map((feature) => <span key={feature}><CheckCircle2 size={15} />{feature}</span>)}</div></section> : null}
        </article>

        <aside className="catalog-detail-summary">
          <p>LISTING SUMMARY</p>
          <div className="catalog-detail-price">PKR {formatPrice(property.price)}</div>
          <div className="catalog-detail-location"><MapPin size={17} />{property.location}</div>
          <div className="catalog-detail-status"><ShieldCheck size={16} />Current availability to be confirmed</div>
          <hr />
          <h2>Request a follow-up.</h2>
          <span>A DHA Karachi Villas representative will confirm current status before arranging a viewing.</span>
          <a href={whatsappUrl} target="_blank" rel="noreferrer" className="catalog-detail-whatsapp"><MessageCircle size={18} />WhatsApp the team</a>
          <a href={`tel:${site.phoneTel}`} className="catalog-detail-call"><Phone size={17} />Call {site.phoneDisplay}</a>
          <Link href={`/contact?property=${encodeURIComponent(displayId(property.id))}`} className="catalog-detail-contact">Send an enquiry <ArrowUpRight size={16} /></Link>
          <div style={{ display: "flex", justifyContent: "center", gap: ".9rem", marginTop: "1rem" }}>
            <a href={site.social.facebook} target="_blank" rel="noopener noreferrer" aria-label="DHA Karachi Villas on Facebook"><Facebook size={18} /></a>
            <a href={site.social.instagram} target="_blank" rel="noopener noreferrer" aria-label="DHA Karachi Villas on Instagram"><Instagram size={18} /></a>
          </div>
        </aside>
      </div>
    </section>
  </main>
}
