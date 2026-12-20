import { readFileSync } from "node:fs"
import { join } from "node:path"
import { type NextRequest, NextResponse } from "next/server"
import { dataLastUpdatedDateLabel } from "@/lib/data-coverage"

function llmsFullText(): string {
  const body = readFileSync(join(process.cwd(), "public/llms-full.txt"), "utf8").trimEnd()
  return `${body}\n\nLast updated: ${dataLastUpdatedDateLabel}\n`
}

export async function GET(request: NextRequest) {
  const plainTextContent = llmsFullText()
  const acceptHeader = request.headers.get("accept") || ""
  const prefersHtml = acceptHeader.includes("text/html")

  if (prefersHtml) {
    const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Full AI Documentation - Global Inflation Calculator | llms-full.txt</title>
  <meta name="description" content="Full machine-readable PPP, inflation, and MCP documentation for the Global Inflation Calculator.">
  <meta name="robots" content="index, follow">
  <link rel="canonical" href="https://www.globalinflationcalculator.com/llms-full.txt">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; max-width: 1200px; margin: 0 auto; padding: 20px; background-color: #f5f5f5; color: #333; }
    pre { background-color: #fff; border: 1px solid #ddd; border-radius: 4px; padding: 20px; overflow-x: auto; white-space: pre-wrap; word-wrap: break-word; }
  </style>
</head>
<body>
  <pre>${plainTextContent.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")}</pre>
</body>
</html>`

    return new NextResponse(htmlContent, {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "public, max-age=86400, stale-while-revalidate=3600",
      },
    })
  }

  return new NextResponse(plainTextContent, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=86400, stale-while-revalidate=3600",
    },
  })
}
