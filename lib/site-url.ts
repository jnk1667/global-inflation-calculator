/** Live canonical origin. Apex (non-www) is not the public site. */
export const CANONICAL_SITE_URL = "https://www.globalinflationcalculator.com"

/**
 * Origin used for sitemaps, canonical URLs, and IndexNow.
 * Falls back to the www production host when NEXT_PUBLIC_SITE_URL is missing or invalid.
 */
export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim()
  if (!raw) return CANONICAL_SITE_URL

  const withProtocol = raw.startsWith("http://") || raw.startsWith("https://") ? raw : `https://${raw}`
  try {
    return new URL(withProtocol).origin
  } catch {
    return CANONICAL_SITE_URL
  }
}
