/** World Bank PPP math shared by /ppp-calculator and the public MCP tool. */

import { round2 } from "@/lib/calc/finance"

export type PppMode = "salary" | "gdp"
export type SaasRounding = "charm" | "whole" | "raw"

/** Site-wide PPP defaults: United States → United Kingdom. */
export const DEFAULT_PPP_FROM_COUNTRY = "USA"
export const DEFAULT_PPP_TO_COUNTRY = "GBR"

export const FEATURED_PPP_PAIRS = [
  { from: "USA", to: "GBR", label: "US → UK" },
  { from: "USA", to: "CAN", label: "US → Canada" },
  { from: "USA", to: "DEU", label: "US → Germany" },
  { from: "USA", to: "AUS", label: "US → Australia" },
  { from: "USA", to: "CHE", label: "US → Switzerland" },
  { from: "USA", to: "JPN", label: "US → Japan" },
] as const

export const ZERO_DECIMAL_CURRENCIES = new Set([
  "BIF",
  "CLP",
  "DJF",
  "GNF",
  "ISK",
  "JPY",
  "KMF",
  "KRW",
  "PYG",
  "RWF",
  "UGX",
  "VND",
  "VUV",
  "XAF",
  "XOF",
  "XPF",
])

export const POPULAR_PPP_COUNTRIES = [
  "USA",
  "GBR",
  "CAN",
  "AUS",
  "DEU",
  "FRA",
  "JPN",
  "CHE",
  "NZL",
  "CHN",
  "BRA",
  "KOR",
  "SGP",
  "ARE",
  "MEX",
  "ZAF",
  "NLD",
  "SWE",
  "ITA",
  "ESP",
  "IND",
] as const

export const CPI_CURRENCY_BY_ISO3: Record<string, "USD" | "GBP" | "EUR" | "CAD" | "AUD" | "CHF" | "JPY" | "NZD"> = {
  USA: "USD",
  GBR: "GBP",
  CAN: "CAD",
  AUS: "AUD",
  CHE: "CHF",
  JPN: "JPY",
  NZL: "NZD",
  DEU: "EUR",
  FRA: "EUR",
  ITA: "EUR",
  ESP: "EUR",
  NLD: "EUR",
  BEL: "EUR",
  AUT: "EUR",
  IRL: "EUR",
  PRT: "EUR",
  FIN: "EUR",
  GRC: "EUR",
  LUX: "EUR",
  SVK: "EUR",
  SVN: "EUR",
  EST: "EUR",
  LVA: "EUR",
  LTU: "EUR",
  CYP: "EUR",
  MLT: "EUR",
  HRV: "EUR",
}

export interface YearValue {
  year: number
  value: number
  requestedYear: number
  usedFallbackYear: boolean
}

export function seriesYears(series: Record<string, number> | undefined): number[] {
  if (!series) return []
  return Object.keys(series)
    .map(Number)
    .filter((year) => Number.isInteger(year) && typeof series[String(year)] === "number" && Number.isFinite(series[String(year)]))
    .sort((a, b) => a - b)
}

/**
 * Resolve a published observation for `year`.
 * Exact year wins. Otherwise use the nearest earlier published year, then the
 * country's latest published year. Never invent a factor of 1.
 */
export function valueForYear(series: Record<string, number> | undefined, year: number): YearValue | null {
  if (!series) return null
  const exact = series[String(year)]
  if (typeof exact === "number" && Number.isFinite(exact) && exact !== 0) {
    return { year, value: exact, requestedYear: year, usedFallbackYear: false }
  }
  const years = seriesYears(series)
  if (years.length === 0) return null
  const earlier = [...years].reverse().find((candidate) => candidate <= year)
  const chosen = earlier ?? years[years.length - 1]
  const value = series[String(chosen)]
  if (typeof value !== "number" || !Number.isFinite(value) || value === 0) return null
  return { year: chosen, value, requestedYear: year, usedFallbackYear: chosen !== year }
}

export function latestValue(series: Record<string, number> | undefined): YearValue | null {
  const years = seriesYears(series)
  if (years.length === 0) return null
  const year = years[years.length - 1]
  return valueForYear(series, year)
}

export function pppConvert(amount: number, fromPpp: number, toPpp: number): number {
  if (!(fromPpp > 0) || !(toPpp > 0) || !Number.isFinite(amount)) {
    throw new Error("PPP conversion needs positive published factors.")
  }
  return amount * (toPpp / fromPpp)
}

export function marketConvert(amount: number, fromFx: number, toFx: number): number {
  if (!(fromFx > 0) || !(toFx > 0) || !Number.isFinite(amount)) {
    throw new Error("Market conversion needs positive published exchange rates.")
  }
  return amount * (toFx / fromFx)
}

/** Negative = local currency undervalued versus the US dollar. */
export function valuationVsUsdPct(ppp: number, fx: number): number | null {
  if (!(ppp > 0) || !(fx > 0)) return null
  return ((ppp / fx) - 1) * 100
}

export function impliedPli(ppp: number, fx: number): number | null {
  if (!(ppp > 0) || !(fx > 0)) return null
  return (ppp / fx) * 100
}

export function currencyDigits(currency: string): number {
  return ZERO_DECIMAL_CURRENCIES.has(currency) ? 0 : 2
}

export function roundSaasPrice(value: number, currency: string, rounding: SaasRounding): number {
  if (!Number.isFinite(value) || value < 0) return 0
  const digits = currencyDigits(currency)
  if (rounding === "raw") {
    const factor = 10 ** digits
    return Math.round((value + Number.EPSILON) * factor) / factor
  }
  if (rounding === "whole") {
    return Math.round(value)
  }
  if (digits === 0) {
    if (value < 10) return Math.max(1, Math.round(value))
    const step = value >= 1000 ? 100 : 10
    const rounded = Math.round(value / step) * step
    return Math.max(step - 1, rounded - 1)
  }
  if (value < 1) return Math.round(value * 100) / 100
  return Math.floor(value) + 0.99
}

export function localizeSaasPrice(baseUsd: number, householdPpp: number, currency: string, rounding: SaasRounding): number {
  return roundSaasPrice(baseUsd * householdPpp, currency, rounding)
}

export function inflateAmount(amount: number, fromIndex: number, toIndex: number): number {
  if (!(fromIndex > 0) || !(toIndex > 0)) {
    throw new Error("Inflation adjustment needs positive CPI index values.")
  }
  return amount * (toIndex / fromIndex)
}

export function formatPppNumber(value: number, digits = 2): string {
  return value.toLocaleString("en-US", { maximumFractionDigits: digits, minimumFractionDigits: 0 })
}

export function formatMoney(value: number, currency: string, symbol: string): string {
  const digits = currencyDigits(currency)
  const formatted = value.toLocaleString("en-US", {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits === 0 ? 0 : 0,
  })
  return `${symbol}${formatted}`
}

export function formatPct(value: number, digits = 1): string {
  const rounded = Number(value.toFixed(digits))
  const sign = rounded > 0 ? "+" : ""
  return `${sign}${rounded.toFixed(digits)}%`
}

export function roundConverted(value: number, currency: string): number {
  const digits = currencyDigits(currency)
  if (digits === 0) return Math.round(value)
  return round2(value)
}
