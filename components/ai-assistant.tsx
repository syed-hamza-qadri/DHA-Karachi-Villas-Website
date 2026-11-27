"use client"

import Link from "next/link"
import { BotMessageSquare, MessageCircle, RotateCcw, Send, X } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { areaHref, areas } from "@/lib/locations"
import { site } from "@/lib/site"

type ChatMessage = {
  role: "assistant" | "visitor"
  text: string
  action?: { href: string; label: string }
  actions?: { href: string; label: string }[]
}

const openingMessage: ChatMessage = {
  role: "assistant",
  text: "Assalam o Alaikum. I can help you explore DHA Karachi properties, start a listing enquiry or connect you with the team. Current availability is always confirmed by a person.",
}

const quickReplies = ["Find a property", "List my property", "Request a viewing", "Property management", "Follow us"]

function responseFor(message: string): ChatMessage {
  const value = message.toLowerCase()

  if (/(insta|facebook|\bfb\b|social|follow|whatsapp|\bwa\b)/.test(value)) return {
    role: "assistant",
    text: "You can follow DHA Karachi Villas on Instagram and Facebook, or message the team directly on WhatsApp (" + site.phoneDisplay + ").",
    actions: [
      { href: site.social.instagram, label: "Instagram" },
      { href: site.social.facebook, label: "Facebook" },
      { href: site.social.whatsapp, label: "WhatsApp" },
    ],
  }

  const area = [...areas].sort((a, b) => b.name.length - a.name.length).find((a) => value.includes(a.name.toLowerCase().replace(/[()]/g, "").replace(/\s+/g, " ")))
  if (area) return {
    role: "assistant",
    text: "Here are the current listings in " + area.name + ". Availability and pricing are always confirmed by the team.",
    action: { href: areaHref(area.slug), label: "View " + area.name + " listings" },
  }

  if (value.includes("list") || value.includes("sell") || value.includes("rent out")) return {
    role: "assistant",
    text: "To start a listing conversation, share the DHA area, property type and whether you want to sell or rent it out. The team will review the essentials with you.",
    action: { href: "/sell", label: "Start a listing enquiry" },
  }

  if (value.includes("view") || value.includes("visit")) return {
    role: "assistant",
    text: "A viewing is arranged after current availability is confirmed. Send the property details and your preferred time, and the team can guide the next step.",
    action: { href: "/contact", label: "Contact the team" },
  }

  if (value.includes("manage") || value.includes("tenant") || value.includes("owner")) return {
    role: "assistant",
    text: "For owners, DHA Karachi Villas can help keep listing information, enquiries, viewings and communication organised around your property.",
    action: { href: "/property-management", label: "Explore property management" },
  }

  if (value.includes("buy") || value.includes("find") || value.includes("property") || value.includes("rent")) return {
    role: "assistant",
    text: "A useful search starts with your preferred DHA area, property type and whether you want to buy or rent. You can browse first, then the team confirms what is currently available.",
    action: { href: "/properties", label: "Browse properties" },
  }

  return {
    role: "assistant",
    text: "I can help with property search, rental needs, listing a property, viewings and property management. For a specific question, the team can confirm the right next step.",
    action: { href: "/contact", label: "Talk to the team" },
  }
}

export function AiAssistant() {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState("")
  const [messages, setMessages] = useState<ChatMessage[]>([openingMessage])
  const [isTyping, setIsTyping] = useState(false)
  const messagesRef = useRef<HTMLDivElement>(null)
  const responseTimerRef = useRef<number | null>(null)

  useEffect(() => {
    if (!open || !messagesRef.current) return
    const frame = window.requestAnimationFrame(() => {
      messagesRef.current?.scrollTo({ top: messagesRef.current.scrollHeight, behavior: "smooth" })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [messages, open])

  useEffect(() => () => {
    if (responseTimerRef.current) window.clearTimeout(responseTimerRef.current)
  }, [])

  function submit(message = draft) {
    const text = message.trim()
    if (!text || isTyping) return
    setMessages((current) => [...current, { role: "visitor", text }])
    setDraft("")
    setIsTyping(true)
    responseTimerRef.current = window.setTimeout(() => {
      setMessages((current) => [...current, responseFor(text)])
      setIsTyping(false)
      responseTimerRef.current = null
    }, 650)
  }

  function reset() {
    if (responseTimerRef.current) window.clearTimeout(responseTimerRef.current)
    responseTimerRef.current = null
    setIsTyping(false)
    setMessages([openingMessage])
    setDraft("")
  }

  return <aside className={`catalog-ai${open ? " is-open" : ""}`} aria-label="DHA Assistant">
    {open ? <div className="catalog-ai-panel" role="dialog" aria-modal="false" aria-labelledby="catalog-ai-title">
      <header className="catalog-ai-panel-header"><div className="catalog-ai-avatar"><BotMessageSquare size={19} /></div><div><strong id="catalog-ai-title">DHA Assistant</strong></div><button type="button" onClick={() => setOpen(false)} aria-label="Close DHA Assistant"><X size={18} /></button></header>
      <div className="catalog-ai-messages" ref={messagesRef} aria-live="polite">{messages.map((message, index) => <div className={`catalog-ai-message ${message.role}`} key={`${message.role}-${index}`}><p>{message.text}</p>{message.action ? <Link href={message.action.href} onClick={() => setOpen(false)}>{message.action.label}</Link> : null}{message.actions?.map((a) => <a key={a.href} href={a.href} target="_blank" rel="noopener noreferrer">{a.label}</a>)}</div>)}{isTyping ? <div className="catalog-ai-typing" role="status" aria-label="DHA Assistant is typing"><i /><i /><i /></div> : null}</div>
      <div className="catalog-ai-quick" aria-label="Quick questions">{quickReplies.map((reply) => <button type="button" key={reply} onClick={() => submit(reply)} disabled={isTyping}>{reply}</button>)}</div>
      <form className="catalog-ai-composer" onSubmit={(event) => { event.preventDefault(); submit() }}><input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder={isTyping ? "DHA Assistant is typing..." : "Type your question"} aria-label="Ask DHA Assistant" disabled={isTyping} /><button type="submit" aria-label="Send message" disabled={isTyping}><Send size={17} /></button></form>
      <button type="button" className="catalog-ai-reset" onClick={reset}><RotateCcw size={13} />Start over</button>
    </div> : null}
    <button className="catalog-ai-assistant" type="button" onClick={() => setOpen((value) => !value)} aria-label={open ? "Close DHA Assistant" : "Open DHA Assistant"} aria-expanded={open} data-label={open ? "Close assistant" : "Ask DHA Assistant"}>
      <span className="catalog-ai-orb" aria-hidden="true"><MessageCircle size={23} strokeWidth={1.9} /></span>
    </button>
  </aside>
}
