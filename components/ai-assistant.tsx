"use client"

import Link from "next/link"
import { BotMessageSquare, MessageCircle, RotateCcw, Send, X } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { areaHref, areas } from "@/lib/locations"
import { site, whatsappLink } from "@/lib/site"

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
    <a className="catalog-wa" href={whatsappLink("Hello DHA Karachi Villas, I would like to enquire about a property.")} target="_blank" rel="noopener noreferrer" aria-label="Chat with DHA Karachi Villas on WhatsApp">
      <svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true"><path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.22 3.08.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.69.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35zM12.04 2C6.52 2 2.05 6.47 2.05 11.99c0 1.76.46 3.48 1.34 4.99L2 22l5.14-1.35a9.95 9.95 0 0 0 4.9 1.25h.01c5.52 0 9.99-4.47 9.99-9.99C22.04 6.47 17.56 2 12.04 2zm0 18.15h-.01a8.3 8.3 0 0 1-4.23-1.16l-.3-.18-3.05.8.82-2.97-.2-.31a8.3 8.3 0 0 1-1.27-4.42c0-4.58 3.73-8.31 8.31-8.31 2.22 0 4.3.87 5.87 2.44a8.26 8.26 0 0 1 2.43 5.88c0 4.58-3.73 8.31-8.37 8.31z" /></svg>
    </a>
    <button className="catalog-ai-assistant" type="button" onClick={() => setOpen((value) => !value)} aria-label={open ? "Close DHA Assistant" : "Open DHA Assistant"} aria-expanded={open} data-label={open ? "Close assistant" : "Ask DHA Assistant"}>
      <span className="catalog-ai-orb" aria-hidden="true"><MessageCircle size={23} strokeWidth={1.9} /></span>
    </button>
  </aside>
}
