import { NextResponse } from "next/server"
import {
  adminPassword,
  adminSessionSecret,
  createSessionToken,
  safeEqual,
  sessionSetCookie,
} from "@/lib/admin-session"

const WINDOW_MS = 15 * 60 * 1000
const MAX_FAILURES = 8
const failures = new Map<string, { count: number; resetAt: number }>()

function clientKey(request: Request): string {
  // Prefer the platform-provided client IP. On Vercel, x-real-ip is trusted and
  // the rightmost x-forwarded-for hop is the connecting client; the leftmost
  // entry is attacker-controlled and must not key the rate limiter.
  const real = request.headers.get("x-real-ip")?.trim()
  if (real) return real
  const forwarded = request.headers.get("x-forwarded-for")
  if (forwarded) {
    const parts = forwarded.split(",").map((part) => part.trim()).filter(Boolean)
    const last = parts[parts.length - 1]
    if (last) return last
  }
  return "unknown"
}

function isRateLimited(key: string): boolean {
  const entry = failures.get(key)
  if (!entry) return false
  if (entry.resetAt < Date.now()) {
    failures.delete(key)
    return false
  }
  return entry.count >= MAX_FAILURES
}

function recordFailure(key: string) {
  const now = Date.now()
  const entry = failures.get(key)
  if (!entry || entry.resetAt < now) {
    failures.set(key, { count: 1, resetAt: now + WINDOW_MS })
    return
  }
  entry.count += 1
}

export async function POST(request: Request) {
  const password = adminPassword()
  const secret = adminSessionSecret()
  if (!password || !secret) {
    console.error("[admin-login] ADMIN_PASSWORD or ADMIN_SESSION_SECRET is not set")
    return NextResponse.json({ error: "Server misconfiguration" }, { status: 500 })
  }

  const key = clientKey(request)
  if (isRateLimited(key)) {
    return NextResponse.json({ error: "Too many attempts. Try again later." }, { status: 429 })
  }

  let submitted = ""
  try {
    const body = (await request.json()) as { password?: unknown }
    submitted = typeof body.password === "string" ? body.password : ""
  } catch {
    submitted = ""
  }

  if (!submitted || !safeEqual(submitted, password)) {
    recordFailure(key)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  failures.delete(key)
  const response = NextResponse.json({ success: true })
  response.headers.set("Set-Cookie", sessionSetCookie(createSessionToken(secret)))
  return response
}
