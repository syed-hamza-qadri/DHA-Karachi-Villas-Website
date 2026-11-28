import type { MetadataRoute } from "next"

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "DHA Karachi Villas",
    short_name: "DHA Villas",
    description: "Luxury houses, villas, residential plots and rentals in DHA Karachi.",
    start_url: "/",
    display: "browser",
    background_color: "#f4f6f8",
    theme_color: "#142b3a",
    lang: "en-PK",
    icons: [{ src: "/icon.png", sizes: "any", type: "image/png" }],
  }
}
