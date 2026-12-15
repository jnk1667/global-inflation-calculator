import { createHash } from "node:crypto"

type Fields = {
  status: number
  durationMs: number
  bytesIn: number
  tier: "anonymous" | "api_key" | "rejected"
  tool?: string
  method?: string
  rateLimited?: boolean
}

function ipHash(ip: string): string {
  const salt = process.env.MCP_LOG_SALT || "gic-mcp"
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 16)
}

export function logMcp(fields: Fields, ip: string): void {
  console.log(
    JSON.stringify({
      msg: "mcp",
      status: fields.status,
      durationMs: fields.durationMs,
      bytesIn: fields.bytesIn,
      tier: fields.tier,
      tool: fields.tool ?? null,
      method: fields.method ?? null,
      rateLimited: fields.rateLimited ?? false,
      ipHash: ipHash(ip),
    }),
  )
}
