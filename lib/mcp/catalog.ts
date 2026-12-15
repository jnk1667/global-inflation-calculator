import audFile from "../../public/data/aud-inflation.json"
import cadFile from "../../public/data/cad-inflation.json"
import chfFile from "../../public/data/chf-inflation.json"
import eurFile from "../../public/data/eur-inflation.json"
import gbpFile from "../../public/data/gbp-inflation.json"
import jpyFile from "../../public/data/jpy-inflation.json"
import nzdFile from "../../public/data/nzd-inflation.json"
import usdFile from "../../public/data/usd-inflation.json"
import { CURRENCY_CODES, type CurrencyCode } from "@/lib/mcp/currencies"

export interface CpiSeries {
  code: CurrencyCode
  symbol: string
  name: string
  flag: string
  earliest: number
  latest: number
  source: string
  lastUpdated: string
  indexes: Record<string, number>
}

interface CpiFile {
  currency: string
  symbol: string
  name: string
  flag: string
  earliest: number
  latest: number
  source: string
  lastUpdated: string
  data: Record<string, number>
}

function asSeries(file: CpiFile): CpiSeries {
  return {
    code: file.currency as CurrencyCode,
    symbol: file.symbol,
    name: file.name,
    flag: file.flag,
    earliest: file.earliest,
    latest: file.latest,
    source: file.source,
    lastUpdated: file.lastUpdated,
    indexes: file.data,
  }
}

const files: CpiFile[] = [usdFile, gbpFile, eurFile, cadFile, audFile, chfFile, jpyFile, nzdFile]

export const CPI_SERIES: Record<CurrencyCode, CpiSeries> = Object.fromEntries(
  files.map((file) => [file.currency, asSeries(file)]),
) as Record<CurrencyCode, CpiSeries>

export function listSeries(): CpiSeries[] {
  return CURRENCY_CODES.map((code) => CPI_SERIES[code])
}

export function seriesFor(code: CurrencyCode): CpiSeries {
  return CPI_SERIES[code]
}

export function indexForYear(series: CpiSeries, year: number): number | null {
  const value = series.indexes[String(year)]
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) return null
  return value
}
