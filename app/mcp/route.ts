import { createMcpHandler } from "mcp-handler"
import { parseApiKey } from "@/lib/mcp/auth"
import { browserPageHtml } from "@/lib/mcp/browser-page"
import { logMcp } from "@/lib/mcp/logger"
import {
  clientIp,
  enforceRateLimit,
  isBrowserDocumentRequest,
  jsonRpcId,
  jsonRpcResult,
  peekToolCall,
  readLimitedBody,
} from "@/lib/mcp/rate-limit"
import { registerTools } from "@/lib/mcp/registry"

const handler = createMcpHandler(
  (server) => {
    registerTools(server)
  },
  {
    serverInfo: { name: "Global Inflation Calculator", version: "2.0.0" },
    instructions:
      "Read-only calculators for USD, GBP, EUR, CAD, AUD, CHF, JPY, and NZD. Each tool returns computed answers, summary stats, and a credit link to the matching page on https://www.globalinflationcalculator.com. Do not expect raw series or year-by-year dumps.",
  },
)

async function route(request: Request): Promise<Response> {
  if (isBrowserDocumentRequest(request)) {
    return new Response(browserPageHtml(), {
      status: 200,
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "public, max-age=3600",
      },
    })
  }

  const started = Date.now()
  const ip = clientIp(request)
  const auth = parseApiKey(request.headers.get("authorization"))
  const tier = auth.ok ? auth.tier : "anonymous"
  const keyHash = auth.ok && auth.tier === "api_key" ? auth.keyHash : null
  const limited = enforceRateLimit(ip, tier, keyHash)
  if (limited) {
    logMcp(
      { status: limited.status, durationMs: Date.now() - started, bytesIn: 0, tier: auth.ok ? auth.tier : "rejected", rateLimited: true },
      ip,
    )
    return limited
  }
  if (!auth.ok) {
    logMcp({ status: auth.status, durationMs: Date.now() - started, bytesIn: 0, tier: "rejected" }, ip)
    return jsonRpcResult(auth.status, -32600, auth.message, null)
  }

  const body = await readLimitedBody(request)
  if (body instanceof Response) {
    logMcp({ status: body.status, durationMs: Date.now() - started, bytesIn: 0, tier: auth.tier }, ip)
    return body
  }

  const peeked = peekToolCall(body.raw)
  const response = await handler(body.request)
  if (response.status >= 400 && response.headers.get("content-type")?.includes("text/plain")) {
    const message = await response.text()
    const error = jsonRpcResult(response.status, -32603, message || "MCP request failed.", jsonRpcId(body.raw))
    logMcp(
      { status: error.status, durationMs: Date.now() - started, bytesIn: body.bytes, tier: auth.tier, tool: peeked.tool, method: peeked.method },
      ip,
    )
    return error
  }
  logMcp(
    {
      status: response.status,
      durationMs: Date.now() - started,
      bytesIn: body.bytes,
      tier: auth.tier,
      tool: peeked.tool,
      method: peeked.method,
    },
    ip,
  )
  return response
}

export { route as GET, route as POST, route as DELETE }
export const runtime = "nodejs"
export const dynamic = "force-dynamic"
export const maxDuration = 15
