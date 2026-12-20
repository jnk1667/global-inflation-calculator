/** Pure helpers for /charts data transforms. Every numeric path guards non-finite values. */

export function toFiniteNumber(value: unknown): number | null {
  const numeric = typeof value === "number" ? value : Number(value)
  return Number.isFinite(numeric) ? numeric : null
}

export function formatFixed(value: unknown, digits: number, fallback = "N/A"): string {
  const numeric = toFiniteNumber(value)
  return numeric === null ? fallback : numeric.toFixed(digits)
}

export function formatPercent(value: unknown, digits = 1, fallback = "N/A"): string {
  const numeric = toFiniteNumber(value)
  return numeric === null ? fallback : `${numeric.toFixed(digits)}%`
}

export function parseYear(value: unknown): number | null {
  const year = typeof value === "number" ? value : Number.parseInt(String(value ?? ""), 10)
  return Number.isInteger(year) ? year : null
}

export function inYearRange(year: number, startYear: number, endYear: number): boolean {
  return year >= startYear && year <= endYear
}

export interface YearValue {
  year: number
  value: number
}

export function sortedYearEntries(record: Record<string, unknown> | null | undefined): YearValue[] {
  if (!record) return []
  return Object.entries(record)
    .map(([yearKey, raw]) => {
      const year = parseYear(yearKey)
      const value = toFiniteNumber(raw)
      if (year === null || value === null) return null
      return { year, value }
    })
    .filter((row): row is YearValue => row !== null)
    .sort((a, b) => a.year - b.year)
}

/** Year-over-year percent change from a cumulative inflation-factor series. */
export function annualRatesFromFactors(
  data: Record<string, unknown> | null | undefined,
): Array<{ year: number; rate: number }> {
  const points = sortedYearEntries(data)
  const rates: Array<{ year: number; rate: number }> = []
  for (let i = 1; i < points.length; i++) {
    const previous = points[i - 1]
    const current = points[i]
    if (previous.value === 0) continue
    const rate = (current.value / previous.value - 1) * 100
    if (!Number.isFinite(rate)) continue
    rates.push({ year: current.year, rate })
  }
  return rates
}

export function rebaseSeries(
  points: YearValue[],
  baseYear: number,
): YearValue[] {
  const base = points.find((point) => point.year === baseYear)
  if (!base || base.value === 0) return []
  return points
    .map((point) => {
      const rebased = (point.value / base.value) * 100
      return Number.isFinite(rebased) ? { year: point.year, value: rebased } : null
    })
    .filter((row): row is YearValue => row !== null)
}

export function rebaseRecord(
  record: Record<string, unknown> | null | undefined,
  baseYear: number,
): Record<number, number> {
  const rebased = rebaseSeries(sortedYearEntries(record), baseYear)
  return Object.fromEntries(rebased.map((point) => [point.year, point.value]))
}

export function indexFromAnnualRates(
  rates: Array<{ year: number; rate: number }>,
  baseYear: number,
): Record<number, number> {
  const sorted = [...rates]
    .filter((row) => Number.isFinite(row.rate) && Number.isInteger(row.year))
    .sort((a, b) => a.year - b.year)
  const index: Record<number, number> = { [baseYear]: 100 }
  let level = 100
  for (const row of sorted) {
    if (row.year <= baseYear) continue
    const next = level * (1 + row.rate / 100)
    if (!Number.isFinite(next)) continue
    level = next
    index[row.year] = level
  }
  return index
}

export function filterByYearRange<T extends { year: number }>(
  rows: T[],
  startYear: number,
  endYear: number,
): T[] {
  if (!Number.isFinite(startYear) || !Number.isFinite(endYear)) return []
  return rows.filter((row) => inYearRange(row.year, startYear, endYear))
}

export function latestFullYear(
  years: number[],
  partialYear: number | null | undefined,
): number | null {
  const finiteYears = years.filter((year) => Number.isInteger(year)).sort((a, b) => a - b)
  if (finiteYears.length === 0) return null
  const latest = finiteYears[finiteYears.length - 1]
  if (partialYear && latest === partialYear) {
    const previous = finiteYears.filter((year) => year < partialYear)
    return previous.length ? previous[previous.length - 1] : latest
  }
  return latest
}

export function peakRate(
  rows: Array<{ year: number; rate: number }>,
): { year: number; rate: number } | null {
  let peak: { year: number; rate: number } | null = null
  for (const row of rows) {
    if (!Number.isFinite(row.rate)) continue
    if (!peak || row.rate > peak.rate) peak = row
  }
  return peak
}

export function averageRate(rows: Array<{ rate: number }>): number | null {
  const values = rows.map((row) => row.rate).filter((rate) => Number.isFinite(rate))
  if (values.length === 0) return null
  const sum = values.reduce((total, rate) => total + rate, 0)
  const avg = sum / values.length
  return Number.isFinite(avg) ? avg : null
}

export function realInterestRate(yieldValue: unknown, inflationRate: unknown): number | null {
  const yieldNumeric = toFiniteNumber(yieldValue)
  const inflationNumeric = toFiniteNumber(inflationRate)
  if (yieldNumeric === null || inflationNumeric === null) return null
  const real = yieldNumeric - inflationNumeric
  return Number.isFinite(real) ? real : null
}

export function yearValueMap(points: YearValue[]): Record<number, number> {
  return Object.fromEntries(points.map((point) => [point.year, point.value]))
}

export type ChartRow = { year: number } & Record<string, number | null>

export function mergeYearMaps(
  maps: Record<string, Record<number, number | null | undefined>>,
): ChartRow[] {
  const years = new Set<number>()
  for (const series of Object.values(maps)) {
    for (const year of Object.keys(series)) {
      const parsed = parseYear(year)
      if (parsed !== null) years.add(parsed)
    }
  }
  return Array.from(years)
    .sort((a, b) => a - b)
    .map((year) => {
      const row: ChartRow = { year }
      for (const [key, series] of Object.entries(maps)) {
        row[key] = toFiniteNumber(series[year])
      }
      return row
    })
}

export interface IndexPoint {
  year: number
  index: number
}

export function pointsFromIndexArray(rows: Array<{ year?: unknown; index?: unknown }> | null | undefined): YearValue[] {
  if (!Array.isArray(rows)) return []
  return rows
    .map((row) => {
      const year = parseYear(row.year)
      const value = toFiniteNumber(row.index)
      if (year === null || value === null) return null
      return { year, value }
    })
    .filter((row): row is YearValue => row !== null)
    .sort((a, b) => a.year - b.year)
}

export function latestYear(points: Array<{ year: number }>): number | null {
  const years = points.map((point) => point.year).filter((year) => Number.isInteger(year))
  return years.length ? Math.max(...years) : null
}

export interface PriceHistoryPoint {
  year: number
  month?: number
  price: number
}

/** Carry the latest published price forward so each calendar year has one comparable value. */
export function annualLastPrice(history: PriceHistoryPoint[] | null | undefined): YearValue[] {
  if (!Array.isArray(history) || history.length === 0) return []
  const cleaned = history
    .map((row) => {
      const year = parseYear(row.year)
      const price = toFiniteNumber(row.price)
      const month = parseYear(row.month) ?? 1
      if (year === null || price === null) return null
      return { year, month, price }
    })
    .filter((row): row is { year: number; month: number; price: number } => row !== null)
    .sort((a, b) => a.year - b.year || a.month - b.month)

  if (cleaned.length === 0) return []
  const start = cleaned[0].year
  const end = cleaned[cleaned.length - 1].year
  const byYear = new Map<number, number>()
  for (const row of cleaned) byYear.set(row.year, row.price)

  const annual: YearValue[] = []
  let lastPrice: number | null = null
  for (let year = start; year <= end; year++) {
    if (byYear.has(year)) lastPrice = byYear.get(year) ?? lastPrice
    if (lastPrice !== null) annual.push({ year, value: lastPrice })
  }
  return annual
}

export function rebasePriceSeries(points: YearValue[], baseYear?: number): YearValue[] {
  if (points.length === 0) return []
  const year = baseYear ?? points[0].year
  return rebaseSeries(points, year)
}

export function averageIndexedSeries(seriesList: YearValue[][]): YearValue[] {
  const totals = new Map<number, { sum: number; count: number }>()
  for (const series of seriesList) {
    for (const point of series) {
      if (!Number.isFinite(point.value)) continue
      const current = totals.get(point.year) ?? { sum: 0, count: 0 }
      current.sum += point.value
      current.count += 1
      totals.set(point.year, current)
    }
  }
  return Array.from(totals.entries())
    .map(([year, { sum, count }]) => {
      const value = count > 0 ? sum / count : Number.NaN
      return Number.isFinite(value) ? { year, value } : null
    })
    .filter((row): row is YearValue => row !== null)
    .sort((a, b) => a.year - b.year)
}

export function dataThroughLabel(year: number | null, extra?: string | null): string {
  if (year === null) return extra ? `Data through: ${extra}` : "Data through: unavailable"
  return extra ? `Data through: ${year} (${extra})` : `Data through: ${year}`
}

export const CURRENCY_META = [
  { code: "USD", name: "US Dollar", flag: "🇺🇸", color: "#3B82F6", file: "usd-inflation.json" },
  { code: "GBP", name: "British Pound", flag: "🇬🇧", color: "#8B5CF6", file: "gbp-inflation.json" },
  { code: "EUR", name: "Euro", flag: "🇪🇺", color: "#F97316", file: "eur-inflation.json" },
  { code: "CAD", name: "Canadian Dollar", flag: "🇨🇦", color: "#10B981", file: "cad-inflation.json" },
  { code: "AUD", name: "Australian Dollar", flag: "🇦🇺", color: "#F59E0B", file: "aud-inflation.json" },
  { code: "CHF", name: "Swiss Franc", flag: "🇨🇭", color: "#06B6D4", file: "chf-inflation.json" },
  { code: "JPY", name: "Japanese Yen", flag: "🇯🇵", color: "#22C55E", file: "jpy-inflation.json" },
  { code: "NZD", name: "New Zealand Dollar", flag: "🇳🇿", color: "#EF4444", file: "nzd-inflation.json" },
] as const

export type CurrencyCode = (typeof CURRENCY_META)[number]["code"]

export const FAOSTAT_COUNTRIES = [
  { iso3: "USA", name: "United States", flag: "🇺🇸", currency: "USD" },
  { iso3: "GBR", name: "United Kingdom", flag: "🇬🇧", currency: "GBP" },
  { iso3: "DEU", name: "Germany", flag: "🇩🇪", currency: "EUR" },
  { iso3: "JPN", name: "Japan", flag: "🇯🇵", currency: "JPY" },
  { iso3: "CAN", name: "Canada", flag: "🇨🇦", currency: "CAD" },
  { iso3: "AUS", name: "Australia", flag: "🇦🇺", currency: "AUD" },
  { iso3: "CHE", name: "Switzerland", flag: "🇨🇭", currency: "CHF" },
  { iso3: "FRA", name: "France", flag: "🇫🇷", currency: "EUR" },
  { iso3: "NZL", name: "New Zealand", flag: "🇳🇿", currency: "NZD" },
] as const

export const SPENDING_CATEGORIES = [
  { id: "food", label: "Food & grocery", color: "#16a34a", group: "essentials" },
  { id: "dining", label: "Dining out", color: "#d97706", group: "essentials" },
  { id: "energy", label: "Energy", color: "#f97316", group: "essentials" },
  { id: "transport", label: "Transport", color: "#2563eb", group: "essentials" },
  { id: "cars", label: "Cars", color: "#0ea5e9", group: "essentials" },
  { id: "clothing", label: "Clothing", color: "#a855f7", group: "goods" },
  { id: "healthcare", label: "Healthcare", color: "#dc2626", group: "services" },
  { id: "education", label: "Education", color: "#7c3aed", group: "services" },
  { id: "travel", label: "Travel", color: "#0891b2", group: "services" },
  { id: "subscriptions", label: "Subscriptions", color: "#db2777", group: "services" },
  { id: "cpi", label: "General CPI", color: "#ef4444", group: "cpi" },
] as const

export const SUBSCRIPTION_GROUPS: Record<string, string> = {
  streaming_video: "streaming",
  retail_streaming: "streaming",
  video_music: "streaming",
  music_audio: "music",
  productivity_software: "productivity",
  creative_software: "productivity",
  cloud_storage: "productivity",
  professional_network: "productivity",
  security_vpn: "productivity",
  fitness_gym: "lifestyle",
  fitness_digital: "lifestyle",
  education_learning: "lifestyle",
  news_media: "lifestyle",
}
