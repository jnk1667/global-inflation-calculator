import { ImageResponse } from "next/og"
import { coverageEnd, coverageStart } from "@/lib/data-coverage"

export const ogSize = { width: 1200, height: 630 }
export const ogContentType = "image/png"
export const ogAlt = `Global Inflation Calculator — purchasing power from ${coverageStart} to ${coverageEnd}`

export function renderOgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#0f172a",
          color: "white",
          padding: "72px",
        }}
      >
        <div style={{ display: "flex", fontSize: 28, letterSpacing: 3, textTransform: "uppercase" }}>
          Official government CPI data
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 72, fontWeight: 700, lineHeight: 1.05 }}>
            Global Inflation Calculator
          </div>
          <div style={{ display: "flex", fontSize: 34, marginTop: 24 }}>
            {`Purchasing power across 8 currencies, ${coverageStart} to ${coverageEnd}`}
          </div>
        </div>
        <div style={{ display: "flex", fontSize: 26 }}>www.globalinflationcalculator.com</div>
      </div>
    ),
    { ...ogSize },
  )
}
