import { type NextRequest, NextResponse } from "next/server"
import { requireAdminAuth } from "@/lib/admin-auth"
import { publishToIndexNow } from "@/lib/indexnow"

interface IndexNowRequest {
  url?: string | string[]
  urls?: string[]
  reason?: "created" | "updated" | "deleted"
}

export async function POST(request: NextRequest) {
  const authError = requireAdminAuth(request)
  if (authError) return authError

  try {
    const body = (await request.json()) as IndexNowRequest
    const { url, urls: urlsArray, reason = "updated" } = body
    const urls = url ? (Array.isArray(url) ? url : [url]) : urlsArray || []
    const result = await publishToIndexNow(urls, reason)

    if (!result.ok && result.error && !result.results) {
      const status = result.error.includes("not configured") ? 500 : 400
      return NextResponse.json({ error: result.error }, { status })
    }

    return NextResponse.json({
      message: result.message,
      urls: result.urls,
      results: result.results,
      reason: result.reason,
    })
  } catch (error) {
    console.error("[IndexNow] API Error:", error)
    return NextResponse.json(
      { error: "Internal server error", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 },
    )
  }
}
