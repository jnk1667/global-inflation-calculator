import { readPublicDataJson } from "@/lib/read-public-data-json"
import type { BigMacFile, WorldBankPppFile } from "@/lib/ppp/dataset"

export async function loadWorldBankPpp(): Promise<WorldBankPppFile> {
  return readPublicDataJson<WorldBankPppFile>("worldbank-ppp.json")
}

export async function loadBigMacIndex(): Promise<BigMacFile> {
  return readPublicDataJson<BigMacFile>("big-mac-index.json")
}
