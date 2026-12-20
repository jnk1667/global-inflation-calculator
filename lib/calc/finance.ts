/** Shared finance math used by calculator pages and the public MCP tools. */

export function round2(value: number): number {
  return Math.round(value * 100) / 100
}

export function round1(value: number): number {
  return Math.round(value * 10) / 10
}

export function cagr(start: number, end: number, years: number): number {
  if (!(start > 0) || !(end > 0) || years <= 0) return 0
  return (Math.pow(end / start, 1 / years) - 1) * 100
}

export function indexChangePct(start: number, end: number): number {
  if (!(start > 0) || !Number.isFinite(end)) return 0
  return ((end / start) - 1) * 100
}

export function deflateNominal(nominal: number, annualInflationPct: number, years: number): number {
  return nominal / Math.pow(1 + annualInflationPct / 100, years)
}

export function futureValueLumpSum(principal: number, annualReturnPct: number, years: number): number {
  return principal * Math.pow(1 + annualReturnPct / 100, years)
}

/** Monthly-compounded future value of a level monthly contribution. */
export function futureValueAnnuity(monthlyPayment: number, annualReturnPct: number, months: number): number {
  if (months <= 0) return 0
  const monthlyRate = annualReturnPct / 100 / 12
  if (monthlyRate === 0) return monthlyPayment * months
  return (monthlyPayment * (Math.pow(1 + monthlyRate, months) - 1)) / monthlyRate
}

export function loanPayment(principal: number, annualRatePct: number, termMonths: number): number {
  if (termMonths <= 0) return 0
  if (annualRatePct <= 0) return principal / termMonths
  const r = annualRatePct / 100 / 12
  return (principal * r * Math.pow(1 + r, termMonths)) / (Math.pow(1 + r, termMonths) - 1)
}

export function maxPrincipalFromPayment(monthlyPayment: number, annualRatePct: number, termYears: number): number {
  const n = termYears * 12
  if (n <= 0) return 0
  if (annualRatePct <= 0) return monthlyPayment * n
  const r = annualRatePct / 100 / 12
  return (monthlyPayment * (Math.pow(1 + r, n) - 1)) / (r * Math.pow(1 + r, n))
}

export function fisherRealReturn(nominalPct: number, cpiPct: number): number {
  return ((1 + nominalPct / 100) / (1 + cpiPct / 100) - 1) * 100
}

export function seriesValue(series: Record<string, number> | Record<number, number>, year: number): number | null {
  const direct = (series as Record<string, number>)[String(year)] ?? (series as Record<number, number>)[year]
  if (typeof direct === "number" && Number.isFinite(direct) && direct > 0) return direct
  return null
}

/** Nearest published year at or before `year`, else the earliest later year. */
export function seriesValueOrNearest(
  series: Record<string, number> | Record<number, number>,
  year: number,
): { year: number; value: number } | null {
  const exact = seriesValue(series, year)
  if (exact !== null) return { year, value: exact }
  const years = Object.keys(series)
    .map((key) => Number(key))
    .filter((value) => Number.isInteger(value))
    .sort((a, b) => a - b)
  if (years.length === 0) return null
  const earlier = [...years].reverse().find((candidate) => candidate <= year)
  const chosen = earlier ?? years[0]
  const value = seriesValue(series, chosen)
  if (value === null) return null
  return { year: chosen, value }
}

export function nearestAssetPrice(prices: Record<number, number>, year: number): { year: number; price: number } | null {
  if (typeof prices[year] === "number") return { year, price: prices[year] }
  const years = Object.keys(prices)
    .map(Number)
    .sort((a, b) => a - b)
  if (years.length === 0) return null
  const earlier = [...years].reverse().find((candidate) => candidate <= year)
  const chosen = earlier ?? years[0]
  return { year: chosen, price: prices[chosen] }
}
