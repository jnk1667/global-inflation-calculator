import lastUpdatedFile from "../public/data/last-updated.json"
import usd from "../public/data/usd-inflation.json"
import gbp from "../public/data/gbp-inflation.json"
import eur from "../public/data/eur-inflation.json"
import cad from "../public/data/cad-inflation.json"
import aud from "../public/data/aud-inflation.json"
import chf from "../public/data/chf-inflation.json"
import jpy from "../public/data/jpy-inflation.json"
import nzd from "../public/data/nzd-inflation.json"

export interface CurrencyCoverage {
  code: string
  name: string
  flag: string
  start: number
  end: number
  lastUpdated?: string
}

interface CurrencyFile {
  currency: string
  name: string
  flag: string
  earliest: number
  latest: number
  lastUpdated?: string
}

const currencyFiles: CurrencyFile[] = [usd, gbp, eur, cad, aud, chf, jpy, nzd]

export const currencyCoverage: CurrencyCoverage[] = currencyFiles.map((file) => ({
  code: file.currency,
  name: file.name,
  flag: file.flag,
  start: file.earliest,
  end: file.latest,
  lastUpdated: file.lastUpdated,
}))

export const coverageStart = Math.min(...currencyCoverage.map((currency) => currency.start))
export const coverageEnd = Math.max(...currencyCoverage.map((currency) => currency.end))

const currencyFileUpdates = currencyCoverage
  .map((currency) => currency.lastUpdated)
  .filter((value): value is string => Boolean(value))
  .sort()

/** ISO timestamp from public/data/last-updated.json, else the newest currency file stamp. */
export const dataLastUpdatedIso =
  lastUpdatedFile.lastUpdate || currencyFileUpdates[currencyFileUpdates.length - 1] || ""

export function formatDataMonthYear(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date)
}

export function formatDataDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date)
}

/** "July 2026" style label derived from the data files. */
export const dataLastUpdatedLabel = formatDataMonthYear(dataLastUpdatedIso)

/** "July 9, 2026" style label derived from the data files. */
export const dataLastUpdatedDateLabel = formatDataDate(dataLastUpdatedIso)

export const coverageRangeLabel = `${coverageStart}–${coverageEnd}`

export function currencyRangePhrase(currency: CurrencyCoverage): string {
  return `${currency.name} (${currency.code}) from ${currency.start}`
}

export const supportedCurrenciesSentence = `We support 8 major world currencies: ${currencyCoverage
  .map((currency, index) => {
    const phrase = `${currency.name} (${currency.code}) from ${currency.start}`
    if (index === currencyCoverage.length - 1) return `and ${phrase}`
    return phrase
  })
  .join(", ")}.`
