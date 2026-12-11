import { createHmac, timingSafeEqual } from "node:crypto"

export const ADMIN_SESSION_COOKIE = "gic_admin"
const SESSION_TTL_SECONDS = 60 * 60 * 12

export function adminSessionSecret(): string | null {
  const secret = process.env.ADMIN_SESSION_SECRET
  return secret && secret.length > 0 ? secret : null
}

export function adminPassword(): string | null {
  const password = process.env.ADMIN_PASSWORD
  return password && password.length > 0 ? password : null
}

/** Length-independent comparison for the admin password. */
export function safeEqual(left: string, right: string): boolean {
  const leftBuffer = Buffer.from(left)
  const rightBuffer = Buffer.from(right)
  if (leftBuffer.length !== rightBuffer.length) {
    timingSafeEqual(leftBuffer, leftBuffer)
    return false
  }
  return timingSafeEqual(leftBuffer, rightBuffer)
}

export function createSessionToken(secret: string, ttlSeconds = SESSION_TTL_SECONDS): string {
  const payload = Buffer.from(
    JSON.stringify({ exp: Math.floor(Date.now() / 1000) + ttlSeconds }),
  ).toString("base64url")
  const signature = createHmac("sha256", secret).update(payload).digest("base64url")
  return `${payload}.${signature}`
}

export function isValidSessionToken(token: string, secret: string): boolean {
  const separator = token.indexOf(".")
  if (separator <= 0 || separator === token.length - 1) return false
  const payload = token.slice(0, separator)
  const signature = token.slice(separator + 1)
  const expected = createHmac("sha256", secret).update(payload).digest("base64url")
  const signatureBuffer = Buffer.from(signature)
  const expectedBuffer = Buffer.from(expected)
  if (signatureBuffer.length !== expectedBuffer.length) return false
  if (!timingSafeEqual(signatureBuffer, expectedBuffer)) return false

  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { exp?: unknown }
    return typeof data.exp === "number" && data.exp > Math.floor(Date.now() / 1000)
  } catch {
    return false
  }
}

export function readCookie(request: Request, name: string): string | null {
  const header = request.headers.get("cookie")
  if (!header) return null
  for (const part of header.split(";")) {
    const trimmed = part.trim()
    const separator = trimmed.indexOf("=")
    if (separator === -1) continue
    if (trimmed.slice(0, separator) === name) {
      return decodeURIComponent(trimmed.slice(separator + 1))
    }
  }
  return null
}

function cookieAttributes(maxAge: number): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : ""
  return `HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${secure}`
}

export function sessionSetCookie(token: string): string {
  return `${ADMIN_SESSION_COOKIE}=${encodeURIComponent(token)}; ${cookieAttributes(SESSION_TTL_SECONDS)}`
}

export function sessionClearCookie(): string {
  return `${ADMIN_SESSION_COOKIE}=; ${cookieAttributes(0)}`
}

export function hasValidAdminSession(request: Request): boolean {
  const secret = adminSessionSecret()
  if (!secret) return false
  const token = readCookie(request, ADMIN_SESSION_COOKIE)
  if (!token) return false
  return isValidSessionToken(token, secret)
}
