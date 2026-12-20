import type { MetadataRoute } from "next"
import { getSiteUrl } from "@/lib/site-url"

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        // Search engines. Applebot-Extended is a training crawler and is listed below.
        userAgent: [
          "Googlebot",
          "Bingbot",
          "Slurp",
          "DuckDuckBot",
          "Baiduspider",
          "YandexBot",
          "Brave-Search",
          "PerplexityBot",
        ],
        allow: "/",
        disallow: ["/admin-manage-content/", "/admin-blog/", "/api/"],
      },
      {
        // Search and live-fetch assistants may read the PPP calculator, MCP, and discovery files.
        userAgent: ["OAI-SearchBot", "ChatGPT-User", "Claude-User", "PerplexityBot"],
        allow: ["/ppp-calculator", "/mcp", "/.well-known", "/llms.txt", "/llms-full.txt", "/data/worldbank-ppp.json", "/data/big-mac-index.json"],
        disallow: ["/"],
      },
      {
        // Training and bulk crawlers, site-wide.
        userAgent: [
          "GPTBot",
          "ClaudeBot",
          "Claude-Web",
          "anthropic-ai",
          "Google-Extended",
          "Applebot-Extended",
          "CCBot",
          "Bytespider",
          "Meta-ExternalAgent",
          "FacebookBot",
          "Amazonbot",
          "cohere-ai",
          "Diffbot",
          "ImagesiftBot",
          "omgili",
          "Omgilibot",
        ],
        disallow: ["/"],
      },
      {
        // Aggressive SEO crawlers
        userAgent: [
          "AhrefsBot",
          "SemrushBot",
          "MJ12bot",
          "DotBot",
          "BLEXBot",
          "DataForSeoBot",
          "PetalBot",
          "Seekport",
          "ZoominfoBot",
        ],
        disallow: ["/"],
      },
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin-manage-content/", "/admin-blog/", "/api/"],
      },
    ],
    sitemap: `${getSiteUrl()}/sitemap.xml`,
  }
}
