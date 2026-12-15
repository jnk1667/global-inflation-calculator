import assert from "node:assert/strict"
import test from "node:test"
import { isBrowserDocumentRequest, resetRateLimits, takeToken } from "./rate-limit"

test("the in-memory limiter stops the next call after the cap", () => {
  resetRateLimits()
  assert.equal(takeToken("test-ip", 2, 60_000), true)
  assert.equal(takeToken("test-ip", 2, 60_000), true)
  assert.equal(takeToken("test-ip", 2, 60_000), false)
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
