import { readFile } from "fs/promises"
import path from "path"

const PUBLIC_DATA_DIR = path.join(process.cwd(), "public", "data")

/**
 * Read a JSON snapshot from /public/data on the server filesystem.
 * Avoids HTTP self-fetches that could be steered by an untrusted Host/origin.
 */
export async function readPublicDataJson<T>(relativePath: string): Promise<T> {
  const normalized = relativePath.replace(/^\/+/, "").replace(/^data\//, "")
  if (
    !normalized ||
    normalized.includes("..") ||
    path.isAbsolute(normalized) ||
    !/^[a-zA-Z0-9._/-]+$/.test(normalized)
  ) {
    throw new Error("Invalid public data path")
  }

  const filePath = path.join(PUBLIC_DATA_DIR, normalized)
  const resolved = path.resolve(filePath)
  if (!resolved.startsWith(path.resolve(PUBLIC_DATA_DIR) + path.sep)) {
    throw new Error("Invalid public data path")
  }

  const contents = await readFile(resolved, "utf8")
  return JSON.parse(contents) as T
}
