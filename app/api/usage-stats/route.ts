import { NextResponse } from "next/server"
import { getServiceClient } from "@/lib/supabase"

const WINDOW_MS = 10 * 60 * 1000
const POST_LIMIT = 30
const CURRENCIES = new Set(["USD", "GBP", "EUR", "CAD", "AUD", "CHF", "JPY", "NZD"])
const hits = new Map<string, number[]>()

function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")
  if (forwarded) {
    const parts = forwarded.split(",").map((part) => part.trim()).filter(Boolean)
    const last = parts[parts.length - 1]
    if (last) return last
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown"
}

function allowPost(ip: string): boolean {
  const now = Date.now()
  const stamps = (hits.get(ip) ?? []).filter((stamp) => now - stamp < WINDOW_MS)
  if (stamps.length >= POST_LIMIT) {
    hits.set(ip, stamps)
    return false
  }
  stamps.push(now)
  hits.set(ip, stamps)
  return true
}

export async function GET() {
  try {
    const supabase = getServiceClient()
    const { data, error } = await supabase
      .from("usage_statistics")
      .select("total_calculations, monthly_calculations, popular_currencies, last_updated")
      .eq("id", "main")
      .maybeSingle()
    if (error) throw error
    return NextResponse.json({
      totalCalculations: data?.total_calculations ?? 0,
      monthlyCalculations: data?.monthly_calculations ?? 0,
      popularCurrencies: data?.popular_currencies ?? {},
      activeUsers: 0,
      lastUpdated: data?.last_updated ?? null,
    })
  } catch (error) {
    console.error("usage_statistics read failed", error)
    return NextResponse.json({ error: "Usage statistics are unavailable" }, { status: 503 })
  }
}

export async function POST(request: Request) {
  if (!allowPost(clientIp(request))) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429, headers: { "retry-after": "60" } })
  }
  const declared = Number(request.headers.get("content-length") ?? "0")
  if (Number.isFinite(declared) && declared > 2048) {
    return NextResponse.json({ error: "Request body is too large" }, { status: 413 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
  }
  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Body must be an object" }, { status: 400 })
  }
  const record = body as Record<string, unknown>
  const keys = Object.keys(record)
  if (keys.some((key) => key !== "currency")) {
    return NextResponse.json({ error: "Only an optional currency field is accepted" }, { status: 400 })
  }
  let currency: string | null = null
  if (record.currency !== undefined) {
    if (typeof record.currency !== "string" || !CURRENCIES.has(record.currency.toUpperCase())) {
      return NextResponse.json({ error: "Unknown currency" }, { status: 400 })
    }
    currency = record.currency.toUpperCase()
  }

  try {
    const supabase = getServiceClient()
    const { data, error } = await supabase
      .from("usage_statistics")
      .select("total_calculations, monthly_calculations, popular_currencies")
      .eq("id", "main")
      .maybeSingle()
    if (error) throw error

    const popular =
      data?.popular_currencies && typeof data.popular_currencies === "object" && !Array.isArray(data.popular_currencies)
        ? { ...(data.popular_currencies as Record<string, number>) }
        : {}
    if (currency) {
      const previous = typeof popular[currency] === "number" ? popular[currency] : 0
      popular[currency] = previous + 1
    }

    const { error: writeError } = await supabase.from("usage_statistics").upsert({
      id: "main",
      total_calculations: (data?.total_calculations ?? 0) + 1,
      monthly_calculations: (data?.monthly_calculations ?? 0) + 1,
      popular_currencies: popular,
      last_updated: new Date().toISOString(),
    })
    if (writeError) throw writeError
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error("usage_statistics write failed", error)
    return NextResponse.json({ error: "Usage statistics could not be updated" }, { status: 503 })
  }
}
