// Single source of truth for business details and public links. No secrets here.
export const site = {
  name: "DHA Karachi Villas",
  url: "https://www.dhakv.com",
  phoneDisplay: "+92 311 1468 222",
  phoneTel: "+923111468222",
  whatsappNumber: "923111468222",
  email: "info@dhakv.com",
  address: { street: "Bukhari Commercial Lane 15, DHA Phase 6", city: "Karachi", country: "PK" },
  mapUrl: "https://www.google.com/maps/search/?api=1&query=Bukhari+Commercial+Lane+15+DHA+Phase+6+Karachi",
  hours: "Monday to Saturday, 10:00 AM to 8:00 PM",
  social: {
    facebook: "https://www.facebook.com/share/1JZDKKPknP/",
    instagram: "https://www.instagram.com/dhakarachivillas",
    whatsapp: "https://wa.me/923111468222",
  },
} as const

export const whatsappLink = (text?: string) => (text ? `${site.social.whatsapp}?text=${encodeURIComponent(text)}` : site.social.whatsapp)

// Used by structured data (sameAs) and the footer/contact/chatbot.
export const socialLinks = [
  { id: "facebook", label: "Facebook", href: site.social.facebook },
  { id: "instagram", label: "Instagram", href: site.social.instagram },
  { id: "whatsapp", label: "WhatsApp", href: site.social.whatsapp },
] as const
