import { responsiveImage } from "@/lib/media"

// Lightweight responsive <img>: srcSet from pre-generated WebP variants, native lazy loading,
// explicit dimensions (no layout shift) and an optional high-priority hint for the LCP image.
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
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={r.src}
      srcSet={"srcSet" in r ? r.srcSet : undefined}
      sizes={"sizes" in r ? r.sizes : undefined}
      alt={alt}
      width={width}
      height={height}
      className={className}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      fetchPriority={priority ? "high" : "auto"}
    />
  )
}
