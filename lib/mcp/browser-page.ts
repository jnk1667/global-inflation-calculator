import { CANONICAL_SITE_URL } from "@/lib/site-url"
import { MCP_TOOLS } from "@/lib/mcp/tool-list"

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
}

export function browserPageHtml(): string {
  const endpoint = `${CANONICAL_SITE_URL}/mcp`
  const tools = MCP_TOOLS.map(
    (item) => `<li><strong>${escapeHtml(item.name)}</strong> — ${escapeHtml(item.description)}</li>`,
  ).join("\n")
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>MCP server — Global Inflation Calculator</title>
  <style>
    body { font-family: Georgia, "Times New Roman", serif; line-height: 1.5; max-width: 40rem; margin: 2rem auto; padding: 0 1rem; color: #1a1a1a; background: #fff; }
    h1 { font-size: 1.5rem; }
    code { font-family: ui-monospace, monospace; font-size: 0.95em; }
  </style>
</head>
<body>
  <h1>Global Inflation Calculator MCP server</h1>
  <p>This URL is a public, read-only Model Context Protocol endpoint. It answers calculator questions from the same static files the website uses. Each tool returns a computed answer and a credit link to the matching page. It does not return raw price series, and it does not read the site database.</p>
  <h2>How to connect</h2>
  <ul>
    <li>URL: <a href="${endpoint}"><code>${endpoint}</code></a></li>
    <li>Transport: Streamable HTTP, stateless. Send JSON-RPC with <code>POST</code>.</li>
    <li>Access: anonymous, 120 requests per 10 minutes. An optional <code>Authorization: Bearer</code> key raises the in-memory rate limit to 300 requests per 10 minutes. Keys are checked as SHA-256 hashes.</li>
    <li>Docs: <a href="${CANONICAL_SITE_URL}/llms.txt">${CANONICAL_SITE_URL}/llms.txt</a></li>
  </ul>
  <h2>Tools</h2>
  <ul>
    ${tools}
  </ul>
  <h2>Terms and attribution</h2>
  <p>Results are calculations from published indexes and the formulas on each calculator page, not a forecast and not financial, tax, or employment advice. Quote the source named in each answer and link back to the canonical page, starting at <a href="${CANONICAL_SITE_URL}">${CANONICAL_SITE_URL}</a>.</p>
</body>
</html>`
}
