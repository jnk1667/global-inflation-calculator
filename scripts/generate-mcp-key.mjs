import { createHash, randomBytes } from "node:crypto"

const key = `gic_mcp_${randomBytes(24).toString("base64url")}`
const hash = createHash("sha256").update(key).digest("hex")

console.log("MCP API key (give this to the caller once; do not commit it):")
console.log(key)
console.log("SHA-256 hash (add this to MCP_API_KEYS):")
console.log(hash)
