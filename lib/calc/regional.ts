export interface RegionalCityCosts {
  currency: string
  overall: number
  housingPercent: number
  utilities: number
  transport?: number
}

export interface RegionalSalaryEquivalent {
  adjustedSalary: number
  housingDiff: number
  utilitiesDiff: number
  transportDiff: number
  overallDiff: number
  costDifference: number
}

/** City-to-city salary equivalent used by the salary calculator's regional panel. */
export function regionalSalaryEquivalent(
  fromCity: RegionalCityCosts,
  toCity: RegionalCityCosts,
  baseSalary: number,
  exchangeRates: Record<string, number>,
): RegionalSalaryEquivalent {
  let adjustedBaseSalary = baseSalary
  if (fromCity.currency !== toCity.currency) {
    const inUSD = baseSalary * exchangeRates[fromCity.currency]
    adjustedBaseSalary = inUSD / exchangeRates[toCity.currency]
  }

  const costDifference = toCity.overall / fromCity.overall
  const adjustedSalary = adjustedBaseSalary * costDifference
  const housingDiff = ((toCity.housingPercent - fromCity.housingPercent) / fromCity.housingPercent) * 100
  const utilitiesDiff = ((toCity.utilities - fromCity.utilities) / fromCity.utilities) * 100
  const transportDiff =
    fromCity.transport && toCity.transport ? ((toCity.transport - fromCity.transport) / fromCity.transport) * 100 : 0
  const overallDiff = ((toCity.overall - fromCity.overall) / fromCity.overall) * 100

  return {
    adjustedSalary,
    housingDiff,
    utilitiesDiff,
    transportDiff,
    overallDiff,
    costDifference,
  }
}
