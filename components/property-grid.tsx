"use client"

import { useRef } from "react"
import { Pagination, paginate } from "@/components/pagination"
import { PropertyCard } from "@/components/property-card"
import { pageHref, useUrlPage } from "@/lib/use-url-page"
import type { Property } from "@/lib/property-types"

export const PUBLIC_PAGE_SIZE = 18

/** One page of property cards plus the pager. The pager scrolls back to the top of the grid on change. */
export function PropertyGrid({ properties, page, onPage, size = PUBLIC_PAGE_SIZE }: { properties: Property[]; page: number; onPage: (p: number) => void; size?: number }) {
  const top = useRef<HTMLDivElement>(null)
  const view = paginate(properties, page, size)
  const change = (p: number) => {
    onPage(p)
    requestAnimationFrame(() => top.current?.scrollIntoView({ behavior: "smooth", block: "start" }))
  }
  return (
    <>
      <div ref={top} className="scroll-mt-28" />
      <div className="catalog-property-grid">
        {view.slice.map((property, index) => <PropertyCard property={property} index={index} priority={view.page === 1 && index < 3} key={property.id} />)}
      </div>
      <Pagination page={view.page} pageCount={view.pageCount} total={view.total} size={size} label="listings" onChange={change} hrefFor={pageHref} />
    </>
  )
}

/** Self-contained version for pages that do not filter (area pages). */
export function PaginatedProperties({ properties }: { properties: Property[] }) {
  const [page, setPage] = useUrlPage()
  return <PropertyGrid properties={properties} page={page} onPage={setPage} />
}
