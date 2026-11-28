"use client"

import { useEffect, useRef, useState } from "react"
import { MEDIA_BASE, PLACEHOLDER_IMAGE, responsiveImage } from "@/lib/media"

// When photos come from a separate media domain, a visitor whose network cannot reach it yet is served the same photo
// through this site's own /media gateway instead of seeing a broken picture.
const external = MEDIA_BASE !== "/media"
const viaGateway = (url: string) => (external ? url.split(MEDIA_BASE).join("/media") : url)

// Responsive <img> from the pre-generated WebP sizes with a calm loading experience:
// a small spinner turns while the photo downloads, the photo stays hidden (no alt text, no half-drawn picture)
// and then appears in one go with a short fade and de-blur. Photos that are already cached show at once.
// Without JavaScript the photo is simply shown (see the scripting media query in globals.css).
export function MediaImage({ src, alt, sizes = "(max-width: 768px) 100vw, 33vw", priority = false, className, width = 960, height = 720 }: {
  src: string
  alt: string
  sizes?: string
  priority?: boolean
  className?: string
  width?: number
  height?: number
}) {
  const r = responsiveImage(src, sizes)
  const ref = useRef<HTMLImageElement>(null)
  const [done, setDone] = useState<string | null>(null) // the address that has finished loading
  const [everReady, setEverReady] = useState(false) // after the first photo, switching photos never flashes empty
  const [stage, setStage] = useState<0 | 1 | 2>(0) // 0 normal, 1 own gateway, 2 placeholder
  const failed = stage === 2
  const current = stage === 2 ? PLACEHOLDER_IMAGE : stage === 1 ? viaGateway(r.src) : r.src
  const ready = done === current || failed

  const onFail = () => setStage((s) => (s === 0 && external ? 1 : 2))

  // The photo may have finished (or failed) before this component started listening, so look at its state once on arrival.
  useEffect(() => {
    const el = ref.current
    if (!el || !el.currentSrc) return
    if (el.complete && el.naturalWidth > 0) { setDone(current); setEverReady(true) }
    else if (el.complete && el.naturalWidth === 0) onFail()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current])

  const hide = !ready && !everReady
  return (
    <>
      {!ready ? <span className="media-loader" aria-hidden="true" /> : null}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={ref}
        src={current}
        srcSet={!failed && "srcSet" in r && r.srcSet ? (stage === 1 ? viaGateway(r.srcSet) : r.srcSet) : undefined}
        sizes={!failed && "sizes" in r ? r.sizes : undefined}
        alt={alt}
        width={width}
        height={height}
        className={`media-img${hide ? " is-pending" : ""}${className ? ` ${className}` : ""}`}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        fetchPriority={priority ? "high" : "auto"}
        onLoad={() => { setDone(current); setEverReady(true) }}
        onError={onFail}
      />
    </>
  )
}
