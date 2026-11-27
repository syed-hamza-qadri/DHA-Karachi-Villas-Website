"use client"

import { useCallback, useEffect, useState } from "react"

const readPage = () => {
  const n = parseInt(new URLSearchParams(window.location.search).get("page") || "1", 10)
  return Number.isFinite(n) && n > 0 ? n : 1
}

/**
 * Current page kept in the address bar (?page=2) without a server round trip.
 * The server always renders page 1 so the first paint is instant; the browser then switches to the requested page.
 * Back and forward buttons work, and the page can be shared as a link.
 */
export function useUrlPage(): [number, (page: number) => void] {
  const [page, setPageState] = useState(1)
  useEffect(() => {
    const sync = () => setPageState(readPage())
    sync()
    window.addEventListener("popstate", sync)
    return () => window.removeEventListener("popstate", sync)
  }, [])
  const setPage = useCallback((next: number) => {
    const url = new URL(window.location.href)
    if (next <= 1) url.searchParams.delete("page"); else url.searchParams.set("page", String(next))
    if (url.toString() !== window.location.href) window.history.pushState(null, "", url)
    setPageState(Math.max(1, next))
  }, [])
  return [page, setPage]
}

/** Crawlable link target. Same on server and browser so hydration matches; clicks are handled in the browser. */
export const pageHref = (page: number) => (page > 1 ? `?page=${page}` : "?")
