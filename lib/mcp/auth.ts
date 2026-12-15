import { createHash, timingSafeEqual } from "node:crypto"

export type AccessTier = "anonymous" | "api_key"

export type AuthDecision =
  | { ok: true; tier: "anonymous" }
  | { ok: true; tier: "api_key"; keyHash: string }
  | { ok: false; status: 400; message: string }

const KEY_PATTERN = /^[A-Za-z0-9_-]{16,200}$/

function configuredHashes(): Buffer[] {
  const raw = process.env.MCP_API_KEYS ?? ""
  const hashes: Buffer[] = []
  for (const part of raw.split(",")) {
    const hex = part.trim().toLowerCase()
    if (!hex) continue
    if (!/^[0-9a-f]{64}$/.test(hex)) {
      console.error("MCP API key config: ignoring a hash that is not 64 hex characters")
      continue
    }
    hashes.push(Buffer.from(hex, "hex"))
  }
  return hashes
}

/** Anonymous when the header is absent. A matching SHA-256 hash is an API key. An unknown key stays anonymous. */
export function parseApiKey(authorization: string | null): AuthDecision {
  if (authorization === null || authorization.trim() === "") {
    return { ok: true, tier: "anonymous" }
  }

  const match = /^Bearer (.+)$/.exec(authorization)
  if (!match) {
    return {
      ok: false,
      status: 400,
      message:
        "Authorization is malformed. Send Bearer <key>, or omit the header for anonymous access. An unknown key uses the anonymous limit.",
    }
  }

  const token = match[1]
  if (token !== token.trim() || !KEY_PATTERN.test(token)) {
    return {
      ok: false,
      status: 400,
      message:
        "API key is malformed. Use 16–200 characters from A–Z, a–z, 0–9, underscore, and hyphen, with no spaces.",
    }
  }

  const digest = createHash("sha256").update(token).digest()
  const hashes = configuredHashes()
  let matched = false
  for (const hash of hashes) {
    if (hash.length === digest.length && timingSafeEqual(digest, hash)) matched = true
  }

  return matched
    ? { ok: true, tier: "api_key", keyHash: digest.toString("hex") }
    : { ok: true, tier: "anonymous" }
}
