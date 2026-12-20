import { readFileSync } from "node:fs"
import { join } from "node:path"
import { NextResponse } from "next/server"

export function GET() {
  const card = JSON.parse(readFileSync(join(process.cwd(), "public/.well-known/mcp.json"), "utf8")) as Record<string, unknown>
  return NextResponse.json(card, {
    headers: {
      "cache-control": "public, max-age=3600",
      "access-control-allow-origin": "*",
    },
  })
}
