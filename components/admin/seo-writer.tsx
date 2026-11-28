"use client"

import { useState } from "react"
import { CheckCircle2, Sparkles, TriangleAlert } from "lucide-react"

interface Check { level: "good" | "fix"; text: string }
interface Suggestion { title: string; description: string; checks: Check[] }
export interface WriterValues {
  title: string
  description: string
  type: string
  otherType?: string
  status: string
  category: string
  location: string
  price: string
  area: string
  buildingSize: string
  bedrooms: string
  bathrooms: string
  features: string[]
}

// A helper inside the add and edit listing forms: suggests a search friendly title and description from the facts already typed,
// and lists what to improve. It never changes anything until the team presses "Use".
export function SeoWriter({ values, onApply }: { values: WriterValues; onApply: (field: "title" | "description", value: string) => void }) {
  const [state, setState] = useState<"idle" | "loading" | "error">("idle")
  const [s, setS] = useState<Suggestion | null>(null)

  async function run() {
    setState("loading")
    try {
      const res = await fetch("/api/admin/assistant/suggest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, type: values.type === "other" ? values.otherType || "property" : values.type, otherType: undefined }),
      })
      if (!res.ok) throw new Error("failed")
      setS((await res.json()) as Suggestion)
      setState("idle")
    } catch {
      setState("error")
    }
  }
  const fixes = s?.checks.filter((c) => c.level === "fix") ?? []

  return (
    <div className="mt-4 rounded-2xl border border-[#e3e9ee] bg-[#fafbfc] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-[#142b3a]">Search friendly writing helper</p>
          <p className="text-xs text-[#667789]">Fill in type, size, location, price, bedrooms and features first, then ask for a suggestion. Nothing changes until you press Use.</p>
        </div>
        <button type="button" onClick={run} disabled={state === "loading"} className="inline-flex items-center gap-2 rounded-full bg-[#142b3a] px-4 py-2 text-sm font-semibold text-white transition hover:-translate-y-0.5 disabled:opacity-60">
          <Sparkles size={15} />{state === "loading" ? "Thinking..." : s ? "Suggest again" : "Suggest title and description"}
        </button>
      </div>
      {state === "error" ? <p className="mt-3 text-sm text-red-600" role="alert">Could not get a suggestion. Please try again.</p> : null}
      {s ? (
        <div className="mt-4 space-y-4">
          <div className="rounded-xl border border-[#e3e9ee] bg-white p-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#667789]">Suggested title</p>
            <p className="mt-1 text-sm font-medium text-[#142b3a]">{s.title}</p>
            <button type="button" onClick={() => onApply("title", s.title)} className="mt-2 rounded-lg border border-[#d3dde5] px-3 py-1.5 text-xs font-semibold text-[#142b3a] hover:bg-[#f0f3f6]">Use this title</button>
          </div>
          <div className="rounded-xl border border-[#e3e9ee] bg-white p-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#667789]">Suggested description</p>
            <p className="mt-1 text-sm text-[#142b3a]">{s.description}</p>
            <p className="mt-1 text-xs text-[#667789]">Add your own selling points after this, in normal sentences.</p>
            <button type="button" onClick={() => onApply("description", s.description)} className="mt-2 rounded-lg border border-[#d3dde5] px-3 py-1.5 text-xs font-semibold text-[#142b3a] hover:bg-[#f0f3f6]">Use this description</button>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#667789]">{fixes.length ? `${fixes.length} thing${fixes.length === 1 ? "" : "s"} to improve` : "Looks good"}</p>
            <ul className="mt-2 space-y-1.5 text-sm">
              {s.checks.map((c, i) => (
                <li key={i} className={`flex items-start gap-2 ${c.level === "fix" ? "text-[#8a5500]" : "text-[#2f7d4f]"}`}>
                  {c.level === "fix" ? <TriangleAlert size={15} className="mt-0.5 shrink-0" /> : <CheckCircle2 size={15} className="mt-0.5 shrink-0" />}<span>{c.text}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}
    </div>
  )
}
