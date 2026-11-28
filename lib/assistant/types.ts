// Shapes shared by the assistant server code and the chat window (no server imports here).

export interface PropertyCard {
  id: string
  slug: string
  title: string
  priceText: string
  location: string
  status: string
  type: string
  beds: number | null
  baths: number | null
  size: string | null
  image: string | null
  url: string
  availability: string
}

export interface CompareTable {
  heads: string[]
  rows: { label: string; values: string[] }[]
}

export type AssistantAction =
  | { kind: "link"; label: string; href: string }
  | { kind: "whatsapp"; label: string; href: string }
  | { kind: "lead"; label: string; mode: "enquiry" | "viewing"; propertyId?: string }

export interface AssistantReply {
  reply: string
  cards?: PropertyCard[]
  compare?: CompareTable
  actions?: AssistantAction[]
  chips?: string[]
  tone?: "normal" | "warning" | "locked"
  lockUntil?: number
  lang?: "en" | "ur"
}

export interface ChatTurn {
  role: "user" | "assistant"
  text: string
}

export interface ChatRequest {
  message: string
  history: ChatTurn[]
  path: string
  session: string
}
