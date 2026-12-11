import { ogAlt, ogContentType, ogSize, renderOgImage } from "@/lib/og-card"

export const alt = ogAlt
export const size = ogSize
export const contentType = ogContentType

export default function TwitterImage() {
  return renderOgImage()
}
