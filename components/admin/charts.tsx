"use client"

import Link from "next/link"
import type { LucideIcon } from "lucide-react"
import { useEffect, useRef, useState, type ReactNode } from "react"

// Small dependency-free SVG charts and cards in the brand palette. Hover, tabs and count-up animations are built in.
export const palette = { navy: "#142b3a", soft: "#274457", coral: "#c83b4d", blush: "#f3c7cc", grey: "#667789", green: "#2f7d4f", amber: "#c77700", line: "#e8edf1" }
export const tint = { navy: "#e8eef3", coral: "#fdecee", green: "#e5f3eb", amber: "#fdf1dc" }
type Tone = "navy" | "coral" | "green" | "amber"

const reduced = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches

/** Counts up from 0 to the target the first time it appears. */
export function useCountUp(target: number, ms = 800) {
  const [v, setV] = useState(0)
  useEffect(() => {
    if (reduced() || !Number.isFinite(target)) { setV(target); return }
    let raf = 0
    const t0 = performance.now()
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / ms)
      setV(target * (1 - Math.pow(1 - p, 3)))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, ms])
  return v
}

export function Count({ value, decimals = 0, suffix = "" }: { value: number; decimals?: number; suffix?: string }) {
  const v = useCountUp(value)
  return <>{v.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}{suffix}</>
}

export function Card({ title, subtitle, children, action, className = "" }: { title?: string; subtitle?: string; children: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <section className={`adm-rise rounded-3xl border border-[#e8edf1] bg-white p-5 shadow-[0_1px_2px_rgba(20,43,58,.04),0_8px_24px_-12px_rgba(20,43,58,.12)] ${className}`}>
      {title || action ? (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
          <div className="min-w-0 shrink-0">{title ? <h2 className="text-[15px] font-semibold text-[#142b3a]">{title}</h2> : null}{subtitle ? <p className="mt-0.5 text-xs text-[#667789]">{subtitle}</p> : null}</div>
          {action ? <div className="shrink-0">{action}</div> : null}
        </div>
      ) : null}
      {children}
    </section>
  )
}

/** Pill-style switch between views inside one card (keeps the page short and uncluttered). */
export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="inline-flex rounded-full bg-[#f0f3f6] p-1" role="tablist">
      {tabs.map((t) => (
        <button key={t.id} type="button" role="tab" aria-selected={value === t.id} onClick={() => onChange(t.id)}
          className={`rounded-full px-3 py-1 text-xs font-semibold transition ${value === t.id ? "bg-white text-[#142b3a] shadow-sm" : "text-[#667789] hover:text-[#142b3a]"}`}>{t.label}</button>
      ))}
    </div>
  )
}

export function Spark({ data, color = palette.coral, height = 36 }: { data: number[]; color?: string; height?: number }) {
  if (data.length < 2) return null
  const W = 120, max = Math.max(1, ...data), min = Math.min(...data)
  const span = Math.max(1, max - min)
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * W},${height - 4 - ((v - min) / span) * (height - 8)}`).join(" ")
  return (
    <svg viewBox={`0 0 ${W} ${height}`} className="h-9 w-full" preserveAspectRatio="none" aria-hidden="true">
      <polyline points={pts} fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" pathLength={1} className="adm-draw" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

export function Stat({ label, value, hint, tone = "navy", href, icon: Icon, spark, decimals = 0, suffix = "" }: {
  label: string; value: string | number; hint?: string; tone?: Tone; href?: string
  icon?: LucideIcon; spark?: number[]; decimals?: number; suffix?: string
}) {
  const color = palette[tone]
  const body = (
    <div className="adm-rise group h-full rounded-3xl border border-[#e8edf1] bg-white p-4 shadow-[0_1px_2px_rgba(20,43,58,.04),0_8px_24px_-12px_rgba(20,43,58,.12)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_-10px_rgba(20,43,58,.22)]">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-[#667789]">{label}</span>
        {Icon ? <span className="grid h-8 w-8 place-items-center rounded-xl transition group-hover:scale-110" style={{ background: tint[tone], color }}><Icon size={16} strokeWidth={2.2} /></span> : null}
      </div>
      <div className="mt-2 text-[28px] font-bold leading-none tracking-tight" style={{ color: "#142b3a" }}>
        {typeof value === "number" ? <Count value={value} decimals={decimals} suffix={suffix} /> : value}
      </div>
      {spark ? <div className="mt-2"><Spark data={spark} color={color} /></div> : null}
      {hint ? <div className="mt-1.5 text-xs text-[#667789]">{hint}</div> : null}
    </div>
  )
  return href ? <Link href={href} className="block h-full">{body}</Link> : body
}

export function LineChart({ data, color = palette.coral, height = 190, unit = "" }: { data: { label: string; value: number }[]; color?: string; height?: number; unit?: string }) {
  const [hover, setHover] = useState<number | null>(null)
  const ref = useRef<SVGSVGElement>(null)
  const id = useRef(`g${Math.random().toString(36).slice(2, 8)}`).current
  if (!data.length) return <Empty />
  const W = 600, H = height, pad = { l: 30, r: 12, t: 14, b: 24 }
  const max = Math.max(1, ...data.map((d) => d.value))
  const x = (i: number) => pad.l + (data.length === 1 ? (W - pad.l - pad.r) / 2 : (i * (W - pad.l - pad.r)) / (data.length - 1))
  const y = (v: number) => pad.t + (1 - v / max) * (H - pad.t - pad.b)
  const pts = data.map((d, i) => `${x(i)},${y(d.value)}`)
  const area = `M${x(0)},${H - pad.b} L${pts.join(" L")} L${x(data.length - 1)},${H - pad.b} Z`
  const ticks = [0, Math.round(max / 2), max]
  const move = (e: React.PointerEvent) => {
    const r = ref.current?.getBoundingClientRect(); if (!r) return
    const px = ((e.clientX - r.left) / r.width) * W
    let best = 0, bd = Infinity
    data.forEach((_, i) => { const dd = Math.abs(x(i) - px); if (dd < bd) { bd = dd; best = i } })
    setHover(best)
  }
  const h = hover != null ? data[hover] : null
  return (
    <div className="relative">
      <svg ref={ref} viewBox={`0 0 ${W} ${H}`} className="w-full touch-pan-y" role="img" aria-label="Line chart" onPointerMove={move} onPointerDown={move} onPointerLeave={() => setHover(null)}>
        <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={color} stopOpacity=".28" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient></defs>
        {ticks.map((t) => <g key={t}><line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke={palette.line} strokeDasharray="3 4" /><text x={pad.l - 6} y={y(t) + 4} textAnchor="end" fontSize="10" fill={palette.grey}>{t}</text></g>)}
        <path d={area} fill={`url(#${id})`} className="adm-fade" />
        <polyline points={pts.join(" ")} fill="none" stroke={color} strokeWidth={2.75} strokeLinejoin="round" strokeLinecap="round" pathLength={1} className="adm-draw" />
        {hover != null ? <g><line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={H - pad.b} stroke={color} strokeOpacity=".35" /><circle cx={x(hover)} cy={y(data[hover].value)} r={5.5} fill="#fff" stroke={color} strokeWidth={3} /></g> : null}
        <text x={pad.l} y={H - 6} fontSize="10" fill={palette.grey}>{data[0].label}</text>
        <text x={W - pad.r} y={H - 6} fontSize="10" fill={palette.grey} textAnchor="end">{data[data.length - 1].label}</text>
      </svg>
      {h && hover != null ? (
        <div className="pointer-events-none absolute -translate-x-1/2 rounded-xl bg-[#142b3a] px-2.5 py-1.5 text-xs font-semibold text-white shadow-lg" style={{ left: `${(x(hover) / W) * 100}%`, top: 0 }}>
          {h.value.toLocaleString()}{unit}<span className="ml-1.5 font-normal text-white/70">{h.label}</span>
        </div>
      ) : null}
    </div>
  )
}

export function Donut({ slices, centerValue, centerLabel }: { slices: { label: string; value: number; color: string }[]; centerValue: string | number; centerLabel: string }) {
  const [hover, setHover] = useState<string | null>(null)
  const total = slices.reduce((a, s) => a + s.value, 0)
  const R = 54, C = 2 * Math.PI * R
  let offset = 0
  const active = slices.find((s) => s.label === hover)
  return (
    <div className="flex flex-wrap items-center gap-5">
      <svg viewBox="0 0 140 140" className="h-40 w-40 shrink-0" role="img" aria-label="Donut chart">
        <circle cx="70" cy="70" r={R} fill="none" stroke={palette.line} strokeWidth="16" />
        {total > 0 ? slices.filter((s) => s.value > 0).map((s) => {
          const len = (s.value / total) * C
          const dim = hover && hover !== s.label
          const el = <circle key={s.label} cx="70" cy="70" r={R} fill="none" stroke={s.color} strokeWidth={hover === s.label ? 21 : 16} strokeDasharray={`${Math.max(0, len - 2)} ${C - Math.max(0, len - 2)}`} strokeDashoffset={-offset} transform="rotate(-90 70 70)" strokeLinecap="butt" opacity={dim ? 0.3 : 1} style={{ transition: "stroke-width .2s, opacity .2s", cursor: "pointer" }} onPointerEnter={() => setHover(s.label)} onPointerLeave={() => setHover(null)} />
          offset += len
          return el
        }) : null}
        <text x="70" y="68" textAnchor="middle" fontSize="26" fontWeight="700" fill={palette.navy}>{active ? active.value : centerValue}</text>
        <text x="70" y="86" textAnchor="middle" fontSize="10" fill={palette.grey}>{active ? active.label : centerLabel}</text>
      </svg>
      <ul className="min-w-[10rem] flex-1 space-y-1 text-sm">
        {slices.map((s) => (
          <li key={s.label} onPointerEnter={() => setHover(s.label)} onPointerLeave={() => setHover(null)} className={`flex cursor-default items-center gap-2 rounded-lg px-2 py-1 transition ${hover === s.label ? "bg-[#f0f3f6]" : ""}`}>
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} /><span className="text-[#142b3a]">{s.label}</span>
            <span className="ml-auto pl-4 font-semibold text-[#142b3a]">{s.value}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function BarList({ items, color = palette.soft }: { items: { label: string; value: number }[]; color?: string }) {
  const [on, setOn] = useState(false)
  useEffect(() => { const t = window.setTimeout(() => setOn(true), 60); return () => window.clearTimeout(t) }, [])
  if (!items.length) return <Empty />
  const max = Math.max(1, ...items.map((i) => i.value))
  return (
    <ul className="space-y-3">
      {items.map((i) => (
        <li key={i.label} className="text-sm">
          <div className="mb-1 flex justify-between"><span className="truncate pr-3 text-[#142b3a]">{i.label}</span><span className="font-semibold text-[#142b3a]">{i.value}</span></div>
          <div className="h-2 rounded-full bg-[#eef2f5]"><div className="h-2 rounded-full transition-[width] duration-700 ease-out" style={{ width: on ? `${(i.value / max) * 100}%` : "0%", background: color }} /></div>
        </li>
      ))}
    </ul>
  )
}

export const Empty = ({ text = "Nothing to show yet." }: { text?: string }) => <p className="py-6 text-center text-sm text-[#667789]">{text}</p>

export const gradeLcp = (ms: number | null) => (ms == null ? { label: "No data", color: palette.grey } : ms <= 2500 ? { label: "Good", color: palette.green } : ms <= 4000 ? { label: "Needs work", color: palette.amber } : { label: "Slow", color: palette.coral })
