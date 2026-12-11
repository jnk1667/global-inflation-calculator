import { NextResponse } from "next/server"
import { sessionClearCookie } from "@/lib/admin-session"

export async function POST() {
  const response = NextResponse.json({ success: true })
  response.headers.set("Set-Cookie", sessionClearCookie())
  return response
}
