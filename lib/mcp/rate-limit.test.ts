import assert from "node:assert/strict"
import test from "node:test"
import {
  ANON_LIMIT,
  KEY_LIMIT,
  WINDOW_MS,
  enforceRateLimit,
  isBrowserDocumentRequest,
  resetRateLimits,
  retryAfterSeconds,
  takeToken,
} from "./rate-limit"

test("the in-memory limiter stops the next call after the cap", () => {
  resetRateLimits()
  assert.equal(takeToken("test-ip", 2, 60_000), true)
  assert.equal(takeToken("test-ip", 2, 60_000), true)
  assert.equal(takeToken("test-ip", 2, 60_000), false)
  resetRateLimits()
})

test("anonymous callers get 120 requests per 10-minute window", () => {
  resetRateLimits()
  assert.equal(ANON_LIMIT, 120)
  assert.equal(KEY_LIMIT, 300)
  assert.equal(WINDOW_MS, 10 * 60 * 1000)
  for (let i = 0; i < ANON_LIMIT; i++) {
    assert.equal(enforceRateLimit("anon-ip", "anonymous", null), null)
  }
  const blocked = enforceRateLimit("anon-ip", "anonymous", null)
  assert.ok(blocked)
  assert.equal(blocked.status, 429)
  const retryAfter = Number(blocked.headers.get("retry-after"))
  assert.equal(retryAfter > 60, true)
  assert.equal(retryAfter <= 600, true)
  resetRateLimits()
})

test("retry-after reflects the remaining window rather than a fixed 60 seconds", () => {
  resetRateLimits()
  assert.equal(takeToken("retry-ip", 1, WINDOW_MS), true)
  assert.equal(takeToken("retry-ip", 1, WINDOW_MS), false)
  const remaining = retryAfterSeconds("retry-ip", WINDOW_MS)
  assert.equal(remaining > 60, true)
  assert.equal(remaining <= 600, true)
  resetRateLimits()
})

test("a browser document GET is not treated as an MCP session", () => {
  const browser = new Request("https://www.globalinflationcalculator.com/mcp", {
    headers: { accept: "text/html,application/xhtml+xml" },
  })
  const client = new Request("https://www.globalinflationcalculator.com/mcp", {
    headers: { accept: "application/json, text/event-stream" },
  })
  const session = new Request("https://www.globalinflationcalculator.com/mcp", {
    headers: { accept: "text/html", "mcp-session-id": "abc" },
  })
  assert.equal(isBrowserDocumentRequest(browser), true)
  assert.equal(isBrowserDocumentRequest(client), false)
  assert.equal(isBrowserDocumentRequest(session), false)
})
