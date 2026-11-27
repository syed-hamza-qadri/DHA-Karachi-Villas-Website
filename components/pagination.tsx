"use client"

import { ChevronLeft, ChevronRight } from "lucide-react"

/** Slice helper shared by every list: clamps the page and returns what to show. */
export function paginate<T>(items: T[], page: number, size: number) {
  const pageCount = Math.max(1, Math.ceil(items.length / size))
  const current = Math.min(Math.max(1, Math.floor(page) || 1), pageCount)
  const start = (current - 1) * size
  return { page: current, pageCount, slice: items.slice(start, start + size), total: items.length }
}

/** 1 … 4 5 6 … 12 style window that never grows beyond seven items. */
export function pageWindow(page: number, count: number): (number | "gap-a" | "gap-b")[] {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i + 1)
  const out: (number | "gap-a" | "gap-b")[] = [1]
  const from = Math.max(2, Math.min(page - 1, count - 4))
  const to = Math.min(count - 1, Math.max(page + 1, 5))
  if (from > 2) out.push("gap-a")
  for (let p = from; p <= to; p++) out.push(p)
  if (to < count - 1) out.push("gap-b")
  out.push(count)
  return out
}

interface Props {
  page: number
  pageCount: number
  total: number
  size: number
  onChange: (page: number) => void
  /** Noun for the summary line, e.g. "listings". */
  label?: string
  /** When given, buttons are real links (good for crawlers and "open in new tab"). */
  hrefFor?: (page: number) => string
  className?: string
  /** Narrow columns: previous, "Page x of y", next only. */
  compact?: boolean
}

export function Pagination({ page, pageCount, total, size, onChange, label = "items", hrefFor, className = "", compact = false }: Props) {
  if (pageCount <= 1) return null
  const from = (page - 1) * size + 1
  const to = Math.min(total, page * size)
  const base = "inline-flex h-10 min-w-10 items-center justify-center rounded-full px-3 text-sm font-semibold transition select-none"
  const idle = "border border-[#dfe6ec] bg-white text-[#142b3a] hover:-translate-y-0.5 hover:border-[#142b3a] hover:shadow-sm"
  const on = "bg-[#142b3a] text-white shadow-md"
  const off = "pointer-events-none opacity-40"

  const item = (p: number, content: React.ReactNode, cls: string, aria: string, current = false) => {
    const go = (e: React.MouseEvent) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
      e.preventDefault(); onChange(p)
    }
    return hrefFor
      ? <a href={hrefFor(p)} onClick={go} className={`${base} ${cls}`} aria-label={aria} aria-current={current ? "page" : undefined} rel={p === page + 1 ? "next" : p === page - 1 ? "prev" : undefined}>{content}</a>
      : <button type="button" onClick={() => onChange(p)} className={`${base} ${cls}`} aria-label={aria} aria-current={current ? "page" : undefined}>{content}</button>
  }

  return (
    <nav aria-label="Pagination" className={`${compact ? "p-3" : "mt-8"} flex flex-col items-center gap-3 ${className}`}>
      <div className="flex items-center gap-1.5">
        {item(Math.max(1, page - 1), <><ChevronLeft size={16} /><span className={`ml-1 hidden ${compact ? "" : "sm:inline"}`}>Previous</span></>, `${idle} ${page === 1 ? off : ""}`, "Previous page")}
        <span className={`px-3 text-sm font-semibold text-[#142b3a] ${compact ? "" : "sm:hidden"}`} aria-live="polite">Page {page} of {pageCount}</span>
        <div className={`hidden items-center gap-1.5 ${compact ? "" : "sm:flex"}`}>
          {pageWindow(page, pageCount).map((p) => typeof p === "number"
            ? <span key={p}>{item(p, p, p === page ? on : idle, `Page ${p}`, p === page)}</span>
            : <span key={p} className="px-1 text-[#9aa8b5]" aria-hidden="true">…</span>)}
        </div>
        {item(Math.min(pageCount, page + 1), <><span className={`mr-1 hidden ${compact ? "" : "sm:inline"}`}>Next</span><ChevronRight size={16} /></>, `${idle} ${page === pageCount ? off : ""}`, "Next page")}
      </div>
      <p className="text-xs text-[#667789]">Showing {from}–{to} of {total} {label}</p>
    </nav>
  )
}
