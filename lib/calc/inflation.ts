/** CPI ratio math shared by the homepage and the public MCP tools. */

export const MAX_AMOUNT = 1_000_000_000_000
export const MAX_CURRENCIES_PER_CALL = 8

export interface InflationAdjustment {
  adjustedAmount: number
  totalInflation: number
  /** Annual average percent. Zero when the year span is not positive. */
  annualRate: number
  years: number
}

/**
 * Same formula the homepage uses:
 * adjusted = amount * toIndex / fromIndex
 * total % = (adjusted - amount) / amount * 100
 * annual average % = ((adjusted / amount) ^ (1 / years) - 1) * 100
 */
export function computeInflationAdjustment(
  amount: number,
  fromIndex: number,
  toIndex: number,
  fromYear: number,
  toYear: number,
): InflationAdjustment {
  const adjustedAmount = (amount * toIndex) / fromIndex
  const totalInflation = ((adjustedAmount - amount) / amount) * 100
  const years = toYear - fromYear
  const annualRate = years > 0 ? Math.pow(adjustedAmount / amount, 1 / years) - 1 : 0

  return {
    adjustedAmount: isFinite(adjustedAmount) && !isNaN(adjustedAmount) ? adjustedAmount : 0,
    totalInflation: isFinite(totalInflation) && !isNaN(totalInflation) ? totalInflation : 0,
    annualRate: isFinite(annualRate) && !isNaN(annualRate) ? annualRate * 100 : 0,
    years,
  }
}

export interface InflationChartPoint {
  year: number
  value: number
}

/** Chart samples the homepage draws. Not exposed by the MCP tools. */
export function buildInflationChart(
  data: Record<string, number>,
  amount: number,
  fromIndex: number,
  fromYear: number,
  toYear: number,
  adjustedAmount: number,
): InflationChartPoint[] {
  const chartData: InflationChartPoint[] = []
  const stepSize = Math.max(1, Math.floor((toYear - fromYear) / 20))

  for (let year = fromYear; year <= toYear; year += stepSize) {
    const yearInflation = data[year.toString()]
    if (yearInflation && yearInflation > 0 && fromIndex > 0) {
      const yearValue = (amount * yearInflation) / fromIndex
      if (isFinite(yearValue) && yearValue > 0) {
        chartData.push({ year, value: yearValue })
      }
    }
  }

  if (chartData.length === 0 || chartData[chartData.length - 1].year !== toYear) {
    if (isFinite(adjustedAmount) && adjustedAmount > 0) {
      chartData.push({ year: toYear, value: adjustedAmount })
    }
  }

  return chartData
}

export function getLatestAvailableYearFromData(data: Record<string, number>, requestedYear: number): number {
  if (data[requestedYear.toString()]) {
    return requestedYear
  }
  const years = Object.keys(data)
    .map((year) => Number.parseInt(year, 10))
    .filter((year) => !isNaN(year))
  if (years.length > 0) {
    const maxAvailable = Math.max(...years)
    return Math.min(maxAvailable, requestedYear)
  }
  return requestedYear
}

export function getEarliestAvailableYearFromData(data: Record<string, number>, requestedYear: number): number {
  if (data[requestedYear.toString()]) {
    return requestedYear
  }
  const years = Object.keys(data)
    .map((year) => Number.parseInt(year, 10))
    .filter((year) => !isNaN(year) && year >= requestedYear)
  if (years.length > 0) {
    return Math.min(...years)
  }
  const allYears = Object.keys(data)
    .map((year) => Number.parseInt(year, 10))
    .filter((year) => !isNaN(year))
  if (allYears.length > 0) {
    return Math.min(...allYears)
  }
  return requestedYear
}

export interface SimulatedMeasure {
  name: string
  description: string
  adjustedAmount: number
  totalInflation: number
  weight: number
  confidence: string
}

export interface SimulatedConsensus {
  name: string
  description: string
  adjustedAmount: number
  totalInflation: number
  confidence: string
}

/** Fallback multipliers the homepage uses when real measure files are unavailable. */
export function simulateInflationMeasures(
  baseAdjustedAmount: number,
  baseTotalInflation: number,
): { measures: SimulatedMeasure[]; consensus: SimulatedConsensus } {
  const measures: SimulatedMeasure[] = [
    {
      name: "Consumer Price Index (CPI)",
      description: "Standard measure of inflation for consumer goods and services",
      adjustedAmount: baseAdjustedAmount,
      totalInflation: baseTotalInflation,
      weight: 0.25,
      confidence: "High",
    },
    {
      name: "Core CPI",
      description: "CPI excluding volatile food and energy prices",
      adjustedAmount: baseAdjustedAmount * 0.98,
      totalInflation: baseTotalInflation * 0.98,
      weight: 0.2,
      confidence: "High",
    },
    {
      name: "Chained CPI",
      description: "Accounts for consumer substitution behavior",
      adjustedAmount: baseAdjustedAmount * 0.96,
      totalInflation: baseTotalInflation * 0.96,
      weight: 0.15,
      confidence: "High",
    },
    {
      name: "Personal Consumption Expenditures (PCE)",
      description: "Federal Reserve's preferred inflation measure",
      adjustedAmount: baseAdjustedAmount * 0.97,
      totalInflation: baseTotalInflation * 0.97,
      weight: 0.15,
      confidence: "High",
    },
    {
      name: "Producer Price Index (PPI)",
      description: "Measures wholesale price changes",
      adjustedAmount: baseAdjustedAmount * 1.02,
      totalInflation: baseTotalInflation * 1.02,
      weight: 0.1,
      confidence: "Medium",
    },
    {
      name: "GDP Deflator",
      description: "Measures price changes across the entire economy, including government and investment",
      adjustedAmount: baseAdjustedAmount * 0.99,
      totalInflation: baseTotalInflation * 0.99,
      weight: 0.15,
      confidence: "High",
    },
  ]

  const consensusAdjustedAmount = measures.reduce((sum, measure) => sum + measure.adjustedAmount * measure.weight, 0)
  const consensusTotalInflation = measures.reduce((sum, measure) => sum + measure.totalInflation * measure.weight, 0)

  return {
    measures,
    consensus: {
      name: "Consensus Inflation Rate",
      description: "Weighted average of all available inflation measures (simulated data)",
      adjustedAmount: consensusAdjustedAmount,
      totalInflation: consensusTotalInflation,
      confidence: "Very High",
    },
  }
}

/** Homepage currency display. Multi-character symbols keep a space before the amount. */
export function formatCurrencyAmount(symbol: string, value: number): string {
  const safe = typeof value === "number" && isFinite(value) && !isNaN(value) ? value : 0
  const formattedValue = safe.toFixed(2)
  if (symbol.length > 1 || symbol === "Fr") {
    return `${symbol} ${formattedValue}`
  }
  return `${symbol}${formattedValue}`
}
