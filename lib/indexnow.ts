import { getSiteUrl } from "@/lib/site-url"

const INDEXNOW_ENDPOINTS = [
  "https://api.indexnow.org/indexnow",
  "https://www.bing.com/indexnow",
  "https://yandex.com/indexnow",
]

export interface IndexNowSubmission {
  urls: string[]
  reason?: "created" | "updated" | "deleted"
}

export interface IndexNowResult {
  ok: boolean
  error?: string
  message?: string
  urls?: string[]
  results?: Array<{
    endpoint: string
    status: number
    success: boolean
    statusText?: string
    error?: string
  }>
  reason?: string
}

/**
 * Notify IndexNow directly. Callers that already checked admin auth
 * (API routes, server jobs) should use this instead of POST /api/indexnow,
 * which itself requires an admin session cookie.
 */
export async function publishToIndexNow(
  urlsInput: string | string[],
  reason: "created" | "updated" | "deleted" = "updated",
): Promise<IndexNowResult> {
  const apiKey = process.env.INDEXNOW_API_KEY || ""
  const siteUrl = getSiteUrl()

  if (!apiKey) {
    console.error("[IndexNow] API key not configured")
    return { ok: false, error: "IndexNow API key not configured. Please set INDEXNOW_API_KEY environment variable." }
  }

  const urls = (Array.isArray(urlsInput) ? urlsInput : [urlsInput]).filter((url) => typeof url === "string" && url.length > 0)
  if (urls.length === 0) {
    return { ok: false, error: "URL or URLs array is required and must not be empty" }
  }

  const siteHostname = new URL(siteUrl).hostname.replace(/^www\./, "")
  const validUrls = urls.filter((url) => {
    try {
      return new URL(url).hostname.replace(/^www\./, "") === siteHostname
    } catch {
      return false
    }
  })

  if (validUrls.length === 0) {
    return { ok: false, error: "No valid URLs found for this domain" }
  }

  const absoluteUrls = validUrls.map((url) => {
    if (url.startsWith("http://") || url.startsWith("https://")) return url
    return `${siteUrl}${url.startsWith("/") ? url : `/${url}`}`
  })

  const results = []
  for (const endpoint of INDEXNOW_ENDPOINTS) {
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          host: new URL(siteUrl).hostname,
          key: apiKey,
          keyLocation: `${siteUrl}/${apiKey}.txt`,
          urlList: absoluteUrls,
        }),
      })
      results.push({
        endpoint,
        status: response.status,
        success: response.ok,
        statusText: response.statusText,
      })
    } catch (error) {
      results.push({
        endpoint,
        status: 0,
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      })
    }
  }

  const successfulSubmissions = results.filter((result) => result.success).length
  return {
    ok: successfulSubmissions > 0,
    message: `Submitted ${absoluteUrls.length} URLs to ${successfulSubmissions} search engines`,
    urls: absoluteUrls,
    results,
    reason,
  }
}

export async function submitToIndexNow(
  urls: string | string[],
  reason: "created" | "updated" | "deleted" = "updated",
): Promise<boolean> {
  const siteUrl = getSiteUrl()
  const list = (Array.isArray(urls) ? urls : [urls]).map((url) =>
    url.startsWith("http://") || url.startsWith("https://") ? url : `${siteUrl}${url.startsWith("/") ? url : `/${url}`}`,
  )
  const result = await publishToIndexNow(list, reason)
  if (!result.ok) {
    console.error("[IndexNow] Submission failed:", result.error || result.message)
    return false
  }
  console.log("[IndexNow] Submission successful:", result.message)
  return true
}

export async function submitDataUpdatePages(): Promise<void> {
  const pagesToUpdate = ["/", "/charts", "/salary-calculator", "/retirement-calculator", "/legacy-planner", "/ppp-calculator"]
  await submitToIndexNow(pagesToUpdate, "updated")
}

export async function submitCurrencyUpdate(currencyCode: string): Promise<void> {
  console.log(`[IndexNow] Submitting pages for ${currencyCode} data update...`)
  await submitToIndexNow(["/", "/charts"], "updated")
}

export async function submitFAQUpdate(): Promise<void> {
  await submitToIndexNow(["/about"], "updated")
}
