import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import test from "node:test"
import { parseApiKey } from "./auth"

const key = "gic_mcp_test_key_value"
const hash = createHash("sha256").update(key).digest("hex")

test("missing authorization is anonymous", () => {
  assert.deepEqual(parseApiKey(null), { ok: true, tier: "anonymous" })
  assert.deepEqual(parseApiKey("   "), { ok: true, tier: "anonymous" })
})

test("a malformed authorization header is rejected", () => {
  const decision = parseApiKey("Token abc")
  assert.equal(decision.ok, false)
  if (!decision.ok) assert.equal(decision.status, 400)
})

test("a matching hash is an API key and an unknown key stays anonymous", () => {
  process.env.MCP_API_KEYS = hash
  const matched = parseApiKey(`Bearer ${key}`)
  assert.equal(matched.ok, true)
  if (matched.ok) assert.equal(matched.tier, "api_key")
  const unknown = parseApiKey("Bearer gic_mcp_some_other_key")
  assert.deepEqual(unknown, { ok: true, tier: "anonymous" })
  delete process.env.MCP_API_KEYS
})
