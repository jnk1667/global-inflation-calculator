import { computeInflationAdjustment, formatCurrencyAmount, MAX_AMOUNT, MAX_CURRENCIES_PER_CALL } from "@/lib/calc/inflation"
import { adjustSalary, formatSalaryCurrency, formatSignedPercent } from "@/lib/calc/salary"
import { dataThroughLine } from "@/lib/data-coverage"
import { CANONICAL_SITE_URL } from "@/lib/site-url"
import { indexForYear, listSeries, seriesFor } from "@/lib/mcp/catalog"
import { CURRENCY_CODES, isCurrencyCode, type CurrencyCode } from "@/lib/mcp/currencies"

export const ATTRIBUTION = `Calculated by the Global Inflation Calculator from official consumer-price indexes. ${CANONICAL_SITE_URL}`

export type ToolResult = { text: string; data: Record<string, unknown> } | { error: string }

function pageUrl(path: string): string {
  return path === "/" ? CANONICAL_SITE_URL : `${CANONICAL_SITE_URL}${path}`
}

function attributionFor(path: string): string {
  return `Calculated by the Global Inflation Calculator from official consumer-price indexes. ${pageUrl(path)}`
}

function withAttribution(data: Record<string, unknown>, path = "/"): Record<string, unknown> {
  return { ...data, attribution: attributionFor(path), url: pageUrl(path) }
}

function amountError(amount: number): string | null {
  if (!Number.isFinite(amount) || amount <= 0) return "Amount must be greater than zero."
  if (amount > MAX_AMOUNT) return "Amount must be 1,000,000,000,000 or less."
  return null
}

function yearError(seriesEarliest: number, seriesLatest: number, year: number, label: string): string | null {
  if (!Number.isInteger(year)) return `${label} must be a whole year.`
  if (year < seriesEarliest || year > seriesLatest) {
    return `${label} ${year} is outside the published range ${seriesEarliest}–${seriesLatest}.`
  }
  return null
}

export function listCurrencies(): ToolResult {
  const currencies = listSeries().map((series) => ({
    code: series.code,
    name: series.name,
    symbol: series.symbol,
    earliest_year: series.earliest,
    latest_year: series.latest,
  }))
  const lines = currencies.map(
    (currency) => `${currency.code} (${currency.name}) ${currency.earliest_year}–${currency.latest_year}`,
  )
  return {
    text: `Currencies with a published CPI series:\n${lines.join("\n")}\n\n${attributionFor("/")}`,
    data: withAttribution({ currencies }, "/"),
  }
}

export function dataFreshness(currency?: string): ToolResult {
  const codes: CurrencyCode[] = []
  if (currency === undefined || currency === "") {
    codes.push(...CURRENCY_CODES)
  } else if (isCurrencyCode(currency)) {
    codes.push(currency)
  } else {
    return { error: `Unknown currency "${currency}". Choose one of ${CURRENCY_CODES.join(", ")}.` }
  }

  const currencies = codes.map((code) => {
    const series = seriesFor(code)
    return {
      code,
      source: series.source,
      data_through: dataThroughLine(code),
      earliest_year: series.earliest,
      latest_year: series.latest,
      last_updated: series.lastUpdated,
    }
  })
  const lines = currencies.map((item) => `${item.code}: ${item.data_through || item.source}`)
  return {
    text: `${lines.join("\n")}\n\n${attributionFor("/")}`,
    data: withAttribution({ currencies }, "/"),
  }
}

interface Calculation {
  currency: CurrencyCode
  amount: number
  from_year: number
  to_year: number
  adjusted_amount: number
  total_percent: number
  annual_average_percent: number
  data_through: string
  display: string
}

function calculateOne(amount: number, code: CurrencyCode, fromYear: number, toYear: number): Calculation | string {
  const series = seriesFor(code)
  const badAmount = amountError(amount)
  if (badAmount) return badAmount
  const badFrom = yearError(series.earliest, series.latest, fromYear, "from_year")
  if (badFrom) return badFrom
  const badTo = yearError(series.earliest, series.latest, toYear, "to_year")
  if (badTo) return badTo
  if (fromYear > toYear) return "from_year must be the same as or earlier than to_year."
  const fromIndex = indexForYear(series, fromYear)
  const toIndex = indexForYear(series, toYear)
  if (fromIndex === null || toIndex === null) {
    return `No CPI index is published for ${code} in ${fromIndex === null ? fromYear : toYear}.`
  }
  const result = computeInflationAdjustment(amount, fromIndex, toIndex, fromYear, toYear)
  const adjusted = Number(result.adjustedAmount.toFixed(2))
  const total = Number(result.totalInflation.toFixed(1))
  const annual = Number(result.annualRate.toFixed(2))
  const display = `${formatCurrencyAmount(series.symbol, amount)} in ${fromYear} equals ${formatCurrencyAmount(series.symbol, adjusted)} in ${toYear}`
  return {
    currency: code,
    amount,
    from_year: fromYear,
    to_year: toYear,
    adjusted_amount: adjusted,
    total_percent: total,
    annual_average_percent: annual,
    data_through: dataThroughLine(code),
    display,
  }
}

export function calculateInflation(amount: number, currency: string, fromYear: number, toYear: number): ToolResult {
  if (!isCurrencyCode(currency)) {
    return { error: `Unknown currency "${currency}". Choose one of ${CURRENCY_CODES.join(", ")}.` }
  }
  const result = calculateOne(amount, currency, fromYear, toYear)
  if (typeof result === "string") return { error: result }
  const text = [
    result.display,
    `Total change: ${result.total_percent.toFixed(1)}%.`,
    `Annual average: ${result.annual_average_percent.toFixed(2)}%.`,
    result.data_through,
    attributionFor("/"),
  ].join("\n")
  return { text, data: withAttribution({ ...result }, "/") }
}

export function salaryAdjustment(salary: number, currency: string, fromYear: number, toYear: number): ToolResult {
  if (!isCurrencyCode(currency)) {
    return { error: `Unknown currency "${currency}". Choose one of ${CURRENCY_CODES.join(", ")}.` }
  }
  const series = seriesFor(currency)
  const badAmount = amountError(salary)
  if (badAmount) return { error: badAmount.replace("Amount", "Salary") }
  const badFrom = yearError(series.earliest, series.latest, fromYear, "from_year")
  if (badFrom) return { error: badFrom }
  const badTo = yearError(series.earliest, series.latest, toYear, "to_year")
  if (badTo) return { error: badTo }
  if (fromYear >= toYear) return { error: "from_year must be earlier than to_year." }
  const startIndex = indexForYear(series, fromYear)
  const endIndex = indexForYear(series, toYear)
  if (startIndex === null || endIndex === null) {
    return { error: `No CPI index is published for ${currency} in ${startIndex === null ? fromYear : toYear}.` }
  }
  const adjusted = adjustSalary({
    salary,
    startIndex,
    endIndex,
    fromYear,
    toYear,
    currency,
  })
  const note = dataThroughLine(currency)
  const data = {
    currency,
    original_salary: salary,
    from_year: fromYear,
    to_year: toYear,
    adjusted_salary: Number(adjusted.adjustedSalary.toFixed(2)),
    salary_increase: Number(adjusted.salaryIncreaseNeeded.toFixed(2)),
    total_percent: Number(adjusted.purchasingPowerLoss.toFixed(1)),
    required_annual_growth_percent: Number(adjusted.requiredAnnualGrowthRate.toFixed(1)),
    years: adjusted.yearsDifference,
    display_original: formatSalaryCurrency(salary, currency),
    display_adjusted: formatSalaryCurrency(adjusted.adjustedSalary, currency),
    data_through: note,
  }
  const text = [
    `${data.display_original} in ${fromYear} has the purchasing power of ${data.display_adjusted} in ${toYear}.`,
    `Total change: ${formatSignedPercent(data.total_percent)}.`,
    `Average annual raise needed to keep up: ${data.required_annual_growth_percent.toFixed(1)}%.`,
    note,
    attributionFor("/salary-calculator"),
  ].join("\n")
  return { text, data: withAttribution(data, "/salary-calculator") }
}

export function compareCurrencies(
  amount: number,
  fromYear: number,
  toYear: number,
  currencies: string[],
): ToolResult {
  if (currencies.length < 1 || currencies.length > MAX_CURRENCIES_PER_CALL) {
    return { error: `Choose between 1 and ${MAX_CURRENCIES_PER_CALL} currencies.` }
  }
  const unique = new Set(currencies)
  if (unique.size !== currencies.length) return { error: "List each currency only once." }
  const results: Calculation[] = []
  for (const currency of currencies) {
    if (!isCurrencyCode(currency)) {
      return { error: `Unknown currency "${currency}". Choose from ${CURRENCY_CODES.join(", ")}.` }
    }
    const result = calculateOne(amount, currency, fromYear, toYear)
    if (typeof result === "string") return { error: `${currency}: ${result}` }
    results.push(result)
  }
  const lines = results.map(
    (result) =>
      `${result.currency}: ${result.display} (${result.total_percent.toFixed(1)}% total, ${result.annual_average_percent.toFixed(2)}% a year). ${result.data_through}`,
  )
  return {
    text: `${lines.join("\n")}\n\n${attributionFor("/")}`,
    data: withAttribution({
      amount,
      from_year: fromYear,
      to_year: toYear,
      results,
    }, "/"),
  }
}
