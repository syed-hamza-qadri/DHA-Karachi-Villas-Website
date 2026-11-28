import { ImageResponse } from "next/og"

// Default share card for every page that has no photo of its own (links pasted in WhatsApp, Facebook, LinkedIn, X).
export const alt = "DHA Karachi Villas: luxury houses, villas, plots and rentals in DHA Karachi"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "70px 80px", color: "#fff", background: "linear-gradient(120deg, #142b3a 0%, #274457 62%, #78303d 100%)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 28, letterSpacing: 6, color: "#f3c7cc" }}>
          <div style={{ width: 54, height: 6, background: "#c83b4d" }} />
          DHA KARACHI
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 108, fontWeight: 700, lineHeight: 1.02 }}>DHA Karachi Villas</div>
          <div style={{ marginTop: 28, fontSize: 40, color: "#d6e1e8", lineHeight: 1.3 }}>Luxury houses, villas, residential plots and rentals in DHA Karachi</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 30, color: "#f3c7cc" }}>
          <div>dhakv.com</div>
          <div>Phase 6  ·  Phase 8  ·  Clifton</div>
        </div>
      </div>
    ),
    size,
  )
}
