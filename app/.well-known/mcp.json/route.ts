import { NextResponse } from "next/server"
import { CANONICAL_SITE_URL } from "@/lib/site-url"

const card = {
  name: "Global Inflation Calculator",
  description:
    "Read-only inflation calculations for USD, GBP, EUR, CAD, AUD, CHF, JPY, and NZD. Each tool returns one computed answer from official CPI files. It does not return the raw series.",
  url: `${CANONICAL_SITE_URL}/mcp`,
  transport: "streamable-http",
  auth: "none",
  optionalApiKey: "Bearer token raises the in-memory rate limit only. Omit it for anonymous access.",
  docs: `${CANONICAL_SITE_URL}/llms.txt`,
}

export function GET() {
  return NextResponse.json(card, {
    headers: {
      "cache-control": "public, max-age=3600",
      "access-control-allow-origin": "*",
    },
  })
}
