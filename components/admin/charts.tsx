"use client"

import type { ReactNode } from "react"

// Small dependency-free SVG charts in the brand palette.
export const palette = { navy: "#142b3a", soft: "#274457", coral: "#c83b4d", blush: "#f3c7cc", grey: "#667789", green: "#2f7d4f", amber: "#c77700", line: "#e3e9ee" }

export function Card({ title, subtitle, children, action }: { title: string; subtitle?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="rounded-2xl border border-[#e3e9ee] bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div><h2 className="text-base font-semibold text-[#142b3a]">{title}</h2>{subtitle ? <p className="mt-0.5 text-xs text-[#667789]">{subtitle}</p> : null}</div>
        {action}
      </div>
      {children}
    </section>
  )
}

export function Stat({ label, value, hint, tone = "navy", href }: { label: string; value: string | number; hint?: string; tone?: "navy" | "coral" | "green" | "amber"; href?: string }) {
  const color = palette[tone]
  const body = (
    <div className="rounded-2xl border border-[#e3e9ee] bg-white p-4 shadow-sm transition hover:shadow-md">
      <div className="text-xs font-medium uppercase tracking-wider text-[#667789]">{label}</div>
      <div className="mt-1 text-3xl font-semibold" style={{ color }}>{value}</div>
      {hint ? <div className="mt-1 text-xs text-[#667789]">{hint}</div> : null}
    </div>
  )
  return href ? <a href={href}>{body}</a> : body
}

export function LineChart({ data, color = palette.coral, height = 160, unit = "" }: { data: { label: string; value: number }[]; color?: string; height?: number; unit?: string }) {
  if (!data.length) return <Empty />
  const W = 600, H = height, pad = { l: 28, r: 10, t: 12, b: 22 }
  const max = Math.max(1, ...data.map((d) => d.value))
  const x = (i: number) => pad.l + (data.length === 1 ? (W - pad.l - pad.r) / 2 : (i * (W - pad.l - pad.r)) / (data.length - 1))
  const y = (v: number) => pad.t + (1 - v / max) * (H - pad.t - pad.b)
  const pts = data.map((d, i) => `${x(i)},${y(d.value)}`)
  const area = `M${x(0)},${H - pad.b} L${pts.join(" L")} L${x(data.length - 1)},${H - pad.b} Z`
  const ticks = [0, Math.round(max / 2), max]
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Line chart">
      {ticks.map((t) => <g key={t}><line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke={palette.line} /><text x={pad.l - 6} y={y(t) + 4} textAnchor="end" fontSize="10" fill={palette.grey}>{t}</text></g>)}
      <path d={area} fill={color} opacity={0.12} />
      <polyline points={pts.join(" ")} fill="none" stroke={color} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
      {data.map((d, i) => <circle key={i} cx={x(i)} cy={y(d.value)} r={3} fill={color}><title>{`${d.label}: ${d.value}${unit}`}</title></circle>)}
      <text x={pad.l} y={H - 5} fontSize="10" fill={palette.grey}>{data[0].label}</text>
      <text x={W - pad.r} y={H - 5} fontSize="10" fill={palette.grey} textAnchor="end">{data[data.length - 1].label}</text>
    </svg>
  )
}

export function Donut({ slices, centerValue, centerLabel }: { slices: { label: string; value: number; color: string }[]; centerValue: string | number; centerLabel: string }) {
  const total = slices.reduce((a, s) => a + s.value, 0)
  const R = 54, C = 2 * Math.PI * R
  let offset = 0
  return (
    <div className="flex flex-wrap items-center gap-5">
      <svg viewBox="0 0 140 140" className="h-36 w-36 shrink-0" role="img" aria-label="Donut chart">
        <circle cx="70" cy="70" r={R} fill="none" stroke={palette.line} strokeWidth="18" />
        {total > 0 ? slices.filter((s) => s.value > 0).map((s) => {
          const len = (s.value / total) * C
          const el = <circle key={s.label} cx="70" cy="70" r={R} fill="none" stroke={s.color} strokeWidth="18" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-offset} transform="rotate(-90 70 70)"><title>{`${s.label}: ${s.value}`}</title></circle>
          offset += len
          return el
        }) : null}
        <text x="70" y="68" textAnchor="middle" fontSize="24" fontWeight="600" fill={palette.navy}>{centerValue}</text>
        <text x="70" y="86" textAnchor="middle" fontSize="10" fill={palette.grey}>{centerLabel}</text>
      </svg>
      <ul className="space-y-1.5 text-sm">
        {slices.map((s) => <li key={s.label} className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} /><span className="text-[#142b3a]">{s.label}</span><span className="ml-auto pl-4 font-semibold text-[#142b3a]">{s.value}</span></li>)}
      </ul>
    </div>
  )
}

export function BarList({ items, color = palette.soft }: { items: { label: string; value: number }[]; color?: string }) {
  if (!items.length) return <Empty />
  const max = Math.max(1, ...items.map((i) => i.value))
  return (
    <ul className="space-y-2.5">
      {items.map((i) => (
        <li key={i.label} className="text-sm">
          <div className="mb-1 flex justify-between"><span className="truncate pr-3 text-[#142b3a]">{i.label}</span><span className="font-semibold text-[#142b3a]">{i.value}</span></div>
          <div className="h-2 rounded-full bg-[#eef2f5]"><div className="h-2 rounded-full" style={{ width: `${(i.value / max) * 100}%`, background: color }} /></div>
        </li>
      ))}
    </ul>
  )
}

export const Empty = ({ text = "Nothing to show yet." }: { text?: string }) => <p className="py-6 text-center text-sm text-[#667789]">{text}</p>

export const gradeLcp = (ms: number | null) => (ms == null ? { label: "No data", color: palette.grey } : ms <= 2500 ? { label: "Good", color: palette.green } : ms <= 4000 ? { label: "Needs work", color: palette.amber } : { label: "Slow", color: palette.coral })
