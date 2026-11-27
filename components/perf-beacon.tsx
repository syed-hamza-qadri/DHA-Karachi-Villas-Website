"use client"

import { useEffect } from "react"

// Sends ONE first-party page-speed sample per full page load (TTFB, FCP, LCP, load, CLS, device class).
// No cookies, no identifiers; the server stores only the normalised path and the numbers.
export function PerfBeacon() {
  useEffect(() => {
    if (location.pathname.startsWith("/admin")) return
    let lcp = 0
    let cls = 0
    let sent = false
    const observers: PerformanceObserver[] = []
    try {
      const o1 = new PerformanceObserver((list) => { const e = list.getEntries(); lcp = e[e.length - 1]?.startTime ?? lcp })
      o1.observe({ type: "largest-contentful-paint", buffered: true })
      const o2 = new PerformanceObserver((list) => { for (const e of list.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) if (!e.hadRecentInput) cls += e.value })
      o2.observe({ type: "layout-shift", buffered: true })
      observers.push(o1, o2)
    } catch { /* unsupported browser: send what we have */ }

    const send = () => {
      if (sent) return
      sent = true
      const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined
      const fcp = performance.getEntriesByName("first-contentful-paint")[0]?.startTime
      const body = JSON.stringify({
        path: location.pathname,
        ttfb: nav?.responseStart,
        fcp,
        lcp: lcp || undefined,
        load: nav && nav.loadEventEnd > 0 ? nav.loadEventEnd : undefined,
        cls,
        device: matchMedia("(max-width: 768px)").matches ? "mobile" : "desktop",
      })
      navigator.sendBeacon?.("/api/metrics", new Blob([body], { type: "text/plain" }))
    }
    const onHide = () => { if (document.visibilityState === "hidden") send() }
    document.addEventListener("visibilitychange", onHide)
    const timer = window.setTimeout(send, 8000)
    return () => { document.removeEventListener("visibilitychange", onHide); window.clearTimeout(timer); observers.forEach((o) => o.disconnect()) }
  }, [])
  return null
}
