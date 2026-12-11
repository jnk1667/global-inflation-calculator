/**
 * Server-side admin authentication.
 *
 * The browser never receives ADMIN_PASSWORD or ADMIN_SESSION_SECRET.
 * Login compares the submitted password on the server and sets an httpOnly
 * HMAC-signed session cookie. Write routes call requireAdminAuth().
 */

import { NextResponse } from "next/server"
import { adminSessionSecret, hasValidAdminSession } from "@/lib/admin-session"

/**
 * Returns null when the request has a valid admin session cookie.
 * Returns a 401/500 response otherwise.
 */
export function requireAdminAuth(request: Request): NextResponse | null {
  if (!adminSessionSecret()) {
    console.error("[admin-auth] ADMIN_SESSION_SECRET environment variable is not set")
    return NextResponse.json({ error: "Server misconfiguration" }, { status: 500 })
  }

  if (!hasValidAdminSession(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  return null
}
