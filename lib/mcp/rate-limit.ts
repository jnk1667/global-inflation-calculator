import type { AccessTier } from "@/lib/mcp/auth"

export const BODY_LIMIT = 32 * 1024
export const WINDOW_MS = 10 * 60 * 1000
export const ANON_LIMIT = 120
export const KEY_LIMIT = 300

const buckets = new Map<string, number[]>()

export function resetRateLimits(): void {
  buckets.clear()
}

export function takeToken(bucket: string, limit: number, windowMs: number): boolean {
  const now = Date.now()
  const stamps = (buckets.get(bucket) ?? []).filter((stamp) => now - stamp < windowMs)
  if (stamps.length >= limit) {
    buckets.set(bucket, stamps)
    return false
  }
  stamps.push(now)
  buckets.set(bucket, stamps)
  if (buckets.size > 5000) {
    const oldest = buckets.keys().next().value
    if (oldest) buckets.delete(oldest)
  }
  return true
}

export function retryAfterSeconds(bucket: string, windowMs: number): number {
  const now = Date.now()
  const stamps = (buckets.get(bucket) ?? []).filter((stamp) => now - stamp < windowMs)
  if (stamps.length === 0) return Math.max(1, Math.ceil(windowMs / 1000))
  const oldest = Math.min(...stamps)
  return Math.max(1, Math.ceil((oldest + windowMs - now) / 1000))
}

export function enforceRateLimit(ip: string, tier: AccessTier, keyHash: string | null): Response | null {
  const bucket = tier === "api_key" && keyHash ? `key:${keyHash}` : `ip:${ip}`
  const limit = tier === "api_key" && keyHash ? KEY_LIMIT : ANON_LIMIT
  const allowed = takeToken(bucket, limit, WINDOW_MS)
  if (allowed) return null
  const retryAfter = retryAfterSeconds(bucket, WINDOW_MS)
  return jsonRpcResult(429, -32000, `MCP rate limit exceeded. Try again in ${retryAfter} seconds.`, null, {
    "retry-after": String(retryAfter),
  })
}

export async function readLimitedBody(
  request: Request,
): Promise<{ request: Request; bytes: number; raw: string } | Response> {
  if (request.method === "GET" || request.method === "DELETE" || request.method === "HEAD") {
    return { request, bytes: 0, raw: "" }
  }
  const declared = Number(request.headers.get("content-length") ?? "0")
  if (Number.isFinite(declared) && declared > BODY_LIMIT) {
    return jsonRpcResult(413, -32600, "MCP request body must be 32 KB or smaller.", null)
  }
  const rawBuffer = await request.arrayBuffer()
  if (rawBuffer.byteLength > BODY_LIMIT) {
    return jsonRpcResult(413, -32600, "MCP request body must be 32 KB or smaller.", null)
  }
  const raw = new TextDecoder().decode(rawBuffer)
  const rebuilt = new Request(request.url, {
    method: request.method,
    headers: request.headers,
    body: rawBuffer,
  })
  return { request: rebuilt, bytes: rawBuffer.byteLength, raw }
}

export function jsonRpcId(raw: string): string | number | null {
  if (!raw) return null
  try {
    const json = JSON.parse(raw) as { id?: unknown }
    const id = Array.isArray(json) ? (json[0] as { id?: unknown } | undefined)?.id : json.id
    if (typeof id === "string" || typeof id === "number") return id
    return null
  } catch {
    return null
  }
}

export function jsonRpcResult(
  status: number,
  code: number,
  message: string,
  id: string | number | null,
  extraHeaders?: Record<string, string>,
): Response {
  return Response.json(
    { jsonrpc: "2.0", id, error: { code, message } },
    {
      status,
      headers: { "cache-control": "no-store", ...extraHeaders },
    },
  )
}

export function peekToolCall(raw: string): { method?: string; tool?: string } {
  if (!raw) return {}
  try {
    const json = JSON.parse(raw) as { method?: unknown; params?: { name?: unknown } }
    return {
      method: typeof json.method === "string" ? json.method : undefined,
      tool: typeof json.params?.name === "string" ? json.params.name : undefined,
    }
  } catch {
    return {}
  }
}

export function clientIp(request: Request): string {
  const real = request.headers.get("x-real-ip")?.trim()
  if (real) return real
  const forwarded = request.headers.get("x-forwarded-for")
  if (forwarded) {
    const parts = forwarded
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean)
    const last = parts[parts.length - 1]
    if (last) return last
  }
  return "unknown"
}

/** A normal browser navigation, not an MCP Streamable HTTP client. */
export function isBrowserDocumentRequest(request: Request): boolean {
  if (request.method !== "GET" && request.method !== "HEAD") return false
  if (request.headers.get("mcp-session-id") || request.headers.get("mcp-protocol-version")) return false
  const accept = request.headers.get("accept") || ""
  if (accept.includes("text/event-stream")) return false
  return accept.includes("text/html")
}
