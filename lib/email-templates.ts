// Ready-made message templates for the admin mailbox (client-safe). {{name}} and {{property}} are filled in the composer.
// Wording is deliberately factual: availability and price are always confirmed by a person.
export interface EmailTemplate { id: string; label: string; subject: string; body: string }

export const emailTemplates: EmailTemplate[] = [
  { id: "blank", label: "Blank message", subject: "", body: "" },
  {
    id: "thanks",
    label: "Thank you for your enquiry",
    subject: "Thank you for contacting DHA Karachi Villas",
    body: "Dear {{name}},\n\nThank you for your enquiry. We have received your message and one of our team will be in touch shortly.\n\nIf you would like a faster reply, you can also WhatsApp us on +92 311 1468 222.",
  },
  {
    id: "details",
    label: "Property details shared",
    subject: "Details for {{property}}",
    body: "Dear {{name}},\n\nAs discussed, here are the details of {{property}}. Please note that availability, price and viewing arrangements are confirmed by our team before you proceed.\n\nTell us a convenient day and time and we will arrange a viewing.",
  },
  {
    id: "viewing",
    label: "Viewing confirmation",
    subject: "Your viewing of {{property}}",
    body: "Dear {{name}},\n\nThis is to confirm your viewing of {{property}} on [date] at [time]. Our representative will meet you at the property.\n\nPlease let us know if you need to change the time.",
  },
  {
    id: "followup",
    label: "Follow up",
    subject: "Following up on your property search",
    body: "Dear {{name}},\n\nWe are following up on your recent enquiry. Are you still looking for a property in DHA Karachi? We would be glad to share current options that match your requirements.",
  },
  {
    id: "listing",
    label: "Listing your property",
    subject: "Listing your property with DHA Karachi Villas",
    body: "Dear {{name}},\n\nThank you for your interest in listing your property with us. To get started, please send the area, property type, size, whether you wish to sell or rent, and a few photographs. Our team will review the information and contact you.",
  },
]

export const getTemplate = (id: string) => emailTemplates.find((t) => t.id === id)
export const fillTemplate = (text: string, vars: { name?: string; property?: string }) =>
  text.replace(/\{\{name\}\}/g, vars.name?.trim() || "there").replace(/\{\{property\}\}/g, vars.property?.trim() || "the property")
