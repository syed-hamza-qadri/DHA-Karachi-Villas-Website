"use client"

import { useDeferredValue, useEffect, useMemo, useState } from "react"
import { Search } from "lucide-react"
import { PropertyGrid } from "@/components/property-grid"
import { useUrlPage } from "@/lib/use-url-page"
import { areaAndDescendants, areas, getArea } from "@/lib/locations"
import type { Property } from "@/lib/property-types"

export function AreaOptions() {
  return <>
    <optgroup label="DHA Karachi">
      {areas.filter((a) => a.group === "dha").map((a) => <option key={a.slug} value={a.slug}>{a.parent ? ` ${a.name}` : a.name}</option>)}
    </optgroup>
    <optgroup label="Clifton">
      {areas.filter((a) => a.group === "clifton").map((a) => <option key={a.slug} value={a.slug}>{a.parent ? ` ${a.name}` : a.name}</option>)}
    </optgroup>
  </>
}

// Properties are rendered on the server (fast first paint and crawlable). Filtering happens in the browser.
export function PropertyDirectory({ initialProperties }: { initialProperties: Property[] }) {
  const [query, setQuery] = useState("")
  const [status, setStatus] = useState("")
  const [area, setArea] = useState("")
  const [page, setPage] = useUrlPage()
  const deferredQuery = useDeferredValue(query)

  useEffect(() => {
    const p = new URLSearchParams(window.location.search)
    const requestedStatus = p.get("status")
    const requestedArea = p.get("area") || ""
    setStatus(requestedStatus === "for-sale" ? "For Sale" : requestedStatus === "for-rent" ? "For Rent" : "")
    if (getArea(requestedArea)) { setArea(requestedArea); setQuery(p.get("search") || "") }
    else setQuery(p.get("search") || requestedArea)
  }, [])

  const filtered = useMemo(() => {
    const inArea = area ? new Set(areaAndDescendants(area)) : null
    const q = deferredQuery.trim().toLowerCase()
    return initialProperties.filter((item) => {
      if (status && item.status !== status) return false
      if (inArea && !(item.areaSlug && inArea.has(item.areaSlug))) return false
      return !q || `${item.title} ${item.location} ${item.type}`.toLowerCase().includes(q)
    })
  }, [initialProperties, deferredQuery, status, area])
  // Any filter change starts again from the first page.
  const filter = <T,>(set: (v: T) => void) => (v: T) => { set(v); setPage(1) }

  return (
    <div className="catalog-page">
      <section className="catalog-page-hero">
        <div className="catalog-shell">
          <p>PROPERTY DIRECTORY</p>
          <h1>DHA Karachi <em>Properties.</em></h1>
          <span>Browse DHA Karachi homes, villas, plots and rental listings. Contact our team to confirm current availability.</span>
        </div>
      </section>

      <section className="catalog-section">
        <div className="catalog-shell">
          <div className="catalog-directory-filter">
            <label>
              <Search size={17} />
              <input value={query} onChange={(event) => filter(setQuery)(event.target.value)} placeholder="Search area or property" aria-label="Search properties" />
            </label>
            <select value={area} onChange={(event) => filter(setArea)(event.target.value)} aria-label="Area">
              <option value="">All areas</option>
              <AreaOptions />
            </select>
            <select value={status} onChange={(event) => filter(setStatus)(event.target.value)} aria-label="Buy or rent">
              <option value="">Buy or rent</option>
              <option>For Sale</option>
              <option>For Rent</option>
            </select>
            <button type="button" onClick={() => { setQuery(""); setStatus(""); setArea(""); setPage(1) }}>Clear filters</button>
          </div>

          <div className="catalog-results-title">
            <strong>{filtered.length} listings found</strong>
            <span>Availability is confirmed by the team.</span>
          </div>

          {filtered.length ? (
            <PropertyGrid properties={filtered} page={page} onPage={setPage} />
          ) : (
            <div className="catalog-empty">
              <Search size={22} />
              <strong>No listings match these filters.</strong>
              <span>Try clearing the filters, or call or WhatsApp the team for the latest options.</span>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
