"use client"

import { useEffect, useRef, useState } from "react"
import { PLACEHOLDER_IMAGE, responsiveImage } from "@/lib/media"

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
  const [failed, setFailed] = useState(false)
  const current = failed ? PLACEHOLDER_IMAGE : r.src
  const ready = done === current || failed

  useEffect(() => {
    const el = ref.current
    if (el && el.complete && el.naturalWidth > 0) { setDone(current); setEverReady(true) }
  }, [current])

  const hide = !ready && !everReady
  return (
    <>
      {!ready ? <span className="media-loader" aria-hidden="true" /> : null}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={ref}
        src={failed ? PLACEHOLDER_IMAGE : r.src}
        srcSet={!failed && "srcSet" in r ? r.srcSet : undefined}
        sizes={!failed && "sizes" in r ? r.sizes : undefined}
        alt={alt}
        width={width}
        height={height}
        className={`media-img${hide ? " is-pending" : ""}${className ? ` ${className}` : ""}`}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        fetchPriority={priority ? "high" : "auto"}
        onLoad={() => { setDone(current); setEverReady(true) }}
        onError={() => setFailed(true)}
      />
    </>
  )
}
