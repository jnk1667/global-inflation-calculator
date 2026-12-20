/** Page-matching calculator math. MCP tools call these; they return computed answers only. */

import {
  cagr,
  deflateNominal,
  fisherRealReturn,
  futureValueAnnuity,
  futureValueLumpSum,
  indexChangePct,
  loanPayment,
  maxPrincipalFromPayment,
  nearestAssetPrice,
  round1,
  round2,
} from "@/lib/calc/finance"

export const REGIONAL_EXCHANGE_RATES: Record<string, number> = {
  USD: 1.0,
  GBP: 1.27,
  EUR: 1.1,
  CAD: 0.73,
  AUD: 0.67,
  CHF: 1.18,
  JPY: 0.0069,
  NZD: 0.58,
}

export interface RegionalCityMetrics {
  housing_rent_monthly: number
  housing_cost_percent: number
  utilities_monthly: number
  food_monthly: number
  transportation_monthly: number
  overall_cost_index: number
}

export interface RegionalCity {
  code: string
  name: string
  country: string
  currency: string
  metrics: RegionalCityMetrics
}

/** Regional COL page FX: divide to USD, multiply to the target currency. */
export function regionalCostOfLivingEquivalent(
  salary: number,
  salaryCurrency: string,
  current: RegionalCity,
  target: RegionalCity,
  exchangeRates: Record<string, number> = REGIONAL_EXCHANGE_RATES,
) {
  const fromRate = exchangeRates[salaryCurrency]
  const toRate = exchangeRates[target.currency]
  if (!fromRate || !toRate) {
    throw new Error(`No regional exchange rate for ${!fromRate ? salaryCurrency : target.currency}.`)
  }
  const salaryInUSD = salary / fromRate
  const costRatio = target.metrics.overall_cost_index / current.metrics.overall_cost_index
  const equivalent = Math.round(salaryInUSD * costRatio * toRate)
  const pct = (from: number, to: number) => ((to - from) / from) * 100
  return {
    equivalent_salary: equivalent,
    cost_ratio: costRatio,
    overall_diff_percent: pct(current.metrics.overall_cost_index, target.metrics.overall_cost_index),
    housing_diff_percent: pct(current.metrics.housing_cost_percent, target.metrics.housing_cost_percent),
    utilities_diff_percent: pct(current.metrics.utilities_monthly, target.metrics.utilities_monthly),
    food_diff_percent: pct(current.metrics.food_monthly, target.metrics.food_monthly),
    transport_diff_percent: pct(current.metrics.transportation_monthly, target.metrics.transportation_monthly),
    projected_five_year_salary: Math.round(equivalent * Math.pow(1.035, 5)),
  }
}

export function mortgageAffordabilityYear(
  homePrice: number,
  medianIncome: number,
  priceToIncomeRatio: number,
) {
  const ratio = priceToIncomeRatio || homePrice / medianIncome
  let band: "Affordable" | "Moderate" | "Stressed" | "Crisis" = "Crisis"
  if (ratio < 4) band = "Affordable"
  else if (ratio < 5) band = "Moderate"
  else if (ratio < 6) band = "Stressed"
  return {
    home_price: homePrice,
    median_income: medianIncome,
    price_to_income_ratio: ratio,
    years_of_income: ratio,
    affordability_index: Math.round((4 / ratio) * 100),
    band,
  }
}

export function compareMortgageYears(
  current: ReturnType<typeof mortgageAffordabilityYear>,
  compare: ReturnType<typeof mortgageAffordabilityYear>,
) {
  const ratioDifference = current.price_to_income_ratio - compare.price_to_income_ratio
  let affordability_change = "similar"
  if (ratioDifference > 0.5) affordability_change = "less affordable"
  else if (ratioDifference < -0.5) affordability_change = "more affordable"
  return {
    home_price_change_percent: ((current.home_price - compare.home_price) / compare.home_price) * 100,
    income_change_percent: ((current.median_income - compare.median_income) / compare.median_income) * 100,
    ratio_difference: ratioDifference,
    affordability_change,
  }
}

export interface HomeAffordabilityConfig {
  frontEndDTI: number
  backEndDTI: number
  maxIncomeMultiple: number
  stressTestRate: number
  minDownPaymentPct: number
  mortgageTerm: number
  avgRate2000: number
  avgRateNow: number
}

export const HOME_AFFORDABILITY_CONFIG: Record<string, HomeAffordabilityConfig> = {
  USD: { frontEndDTI: 0.28, backEndDTI: 0.36, maxIncomeMultiple: 4.5, stressTestRate: 0, minDownPaymentPct: 0.035, mortgageTerm: 30, avgRate2000: 8.05, avgRateNow: 6.9 },
  GBP: { frontEndDTI: 0.35, backEndDTI: 0.43, maxIncomeMultiple: 4.5, stressTestRate: 0, minDownPaymentPct: 0.05, mortgageTerm: 25, avgRate2000: 7.74, avgRateNow: 4.75 },
  EUR: { frontEndDTI: 0.35, backEndDTI: 0.4, maxIncomeMultiple: 4.0, stressTestRate: 0, minDownPaymentPct: 0.1, mortgageTerm: 25, avgRate2000: 6.5, avgRateNow: 3.8 },
  CAD: { frontEndDTI: 0.32, backEndDTI: 0.44, maxIncomeMultiple: 4.5, stressTestRate: 2.0, minDownPaymentPct: 0.05, mortgageTerm: 25, avgRate2000: 8.0, avgRateNow: 5.2 },
  AUD: { frontEndDTI: 0.3, backEndDTI: 0.4, maxIncomeMultiple: 6.0, stressTestRate: 3.0, minDownPaymentPct: 0.05, mortgageTerm: 30, avgRate2000: 7.8, avgRateNow: 6.1 },
  CHF: { frontEndDTI: 0.33, backEndDTI: 0.4, maxIncomeMultiple: 5.0, stressTestRate: 0, minDownPaymentPct: 0.2, mortgageTerm: 15, avgRate2000: 4.5, avgRateNow: 1.5 },
  JPY: { frontEndDTI: 0.35, backEndDTI: 0.4, maxIncomeMultiple: 7.0, stressTestRate: 0, minDownPaymentPct: 0.1, mortgageTerm: 35, avgRate2000: 2.5, avgRateNow: 1.0 },
  NZD: { frontEndDTI: 0.3, backEndDTI: 0.4, maxIncomeMultiple: 5.0, stressTestRate: 2.0, minDownPaymentPct: 0.05, mortgageTerm: 30, avgRate2000: 8.5, avgRateNow: 6.8 },
}

export function homeAffordability(input: {
  currency: string
  annualIncome: number
  downPayment: number
  monthlyDebts: number
  interestRate: number
  cpi2000?: number | null
  cpiNow?: number | null
}) {
  const cfg = HOME_AFFORDABILITY_CONFIG[input.currency]
  if (!cfg) throw new Error(`Unsupported currency ${input.currency}.`)
  const monthlyIncome = input.annualIncome / 12
  const qualifyingRate = cfg.stressTestRate > 0 ? input.interestRate + cfg.stressTestRate : input.interestRate
  const maxHousingPayment = monthlyIncome * cfg.frontEndDTI
  const maxHousingPaymentBackEnd = monthlyIncome * cfg.backEndDTI - input.monthlyDebts
  const effectiveMaxPayment = Math.min(maxHousingPayment, maxHousingPaymentBackEnd)
  const maxLoanDTI = maxPrincipalFromPayment(effectiveMaxPayment, qualifyingRate, cfg.mortgageTerm)
  const maxLoanIncomeMultiple = input.annualIncome * cfg.maxIncomeMultiple - input.downPayment
  const maxLoan = Math.min(maxLoanDTI, maxLoanIncomeMultiple)
  const maxPurchasePrice = maxLoan + input.downPayment
  const actualMonthlyPayment = loanPayment(maxLoan, input.interestRate, cfg.mortgageTerm * 12)
  let limitingFactor: "front-end-dti" | "back-end-dti" | "income-multiple" | "stress-test" = "front-end-dti"
  if (maxHousingPaymentBackEnd < maxHousingPayment) limitingFactor = "back-end-dti"
  if (maxLoan >= maxLoanDTI && maxLoanIncomeMultiple < maxLoanDTI) limitingFactor = "income-multiple"
  if (cfg.stressTestRate > 0 && qualifyingRate > input.interestRate) limitingFactor = "stress-test"
  const cpi2000 = input.cpi2000 ?? null
  const cpiNow = input.cpiNow ?? null
  const equivalentIn2000 = cpi2000 && cpiNow ? (maxPurchasePrice * cpi2000) / cpiNow : maxPurchasePrice
  const purchasingPowerLostPct = cpi2000 && cpiNow ? ((cpiNow - cpi2000) / cpi2000) * 100 : 0
  const maxPaymentAt2000 = monthlyIncome * cfg.frontEndDTI
  const maxLoanAt2000Rate = maxPrincipalFromPayment(maxPaymentAt2000, cfg.avgRate2000, cfg.mortgageTerm)
  const actualFrontEnd = actualMonthlyPayment / monthlyIncome
  let affordabilityStatus: "comfortable" | "moderate" | "stretched" | "critical" = "comfortable"
  if (actualFrontEnd > 0.36) affordabilityStatus = "critical"
  else if (actualFrontEnd > 0.28) affordabilityStatus = "stretched"
  else if (actualFrontEnd > 0.22) affordabilityStatus = "moderate"
  return {
    max_purchase_price: maxPurchasePrice,
    max_loan_amount: maxLoan,
    down_payment: input.downPayment,
    monthly_payment: actualMonthlyPayment,
    monthly_income: monthlyIncome,
    front_end_ratio: actualFrontEnd,
    back_end_ratio: (actualMonthlyPayment + input.monthlyDebts) / monthlyIncome,
    limiting_factor: limitingFactor,
    equivalent_purchase_price_in_2000: equivalentIn2000,
    purchasing_power_lost_percent: purchasingPowerLostPct,
    rate_in_2000: cfg.avgRate2000,
    max_purchase_price_at_2000_rate: maxLoanAt2000Rate + input.downPayment,
    affordability_status: affordabilityStatus,
    mortgage_term_years: cfg.mortgageTerm,
    qualifying_rate: qualifyingRate,
  }
}

export function autoLoan(input: {
  vehiclePrice: number
  downPayment: number
  interestRate: number
  loanTermMonths: number
  salesTax: number
  otherFees: number
  tradeInValue: number
  amountOwed: number
  inflationRate?: number
  milesPerYear?: number
  mpg?: number
  gasPrice?: number
}) {
  const netTradeIn = input.tradeInValue - input.amountOwed
  const taxableAmount = input.vehiclePrice - netTradeIn
  const salesTaxAmount = (taxableAmount * input.salesTax) / 100
  const totalUpfront = input.downPayment + input.otherFees + salesTaxAmount - netTradeIn
  const loanAmount = input.vehiclePrice + salesTaxAmount + input.otherFees - input.downPayment - netTradeIn
  const monthlyPayment = loanPayment(loanAmount, input.interestRate, input.loanTermMonths)
  const totalInterest = monthlyPayment * input.loanTermMonths - loanAmount
  const totalCost = input.vehiclePrice + salesTaxAmount + input.otherFees + totalInterest
  const result: Record<string, number> = {
    monthly_payment: monthlyPayment,
    loan_amount: loanAmount,
    total_interest: totalInterest,
    total_cost: totalCost,
    upfront_payment: totalUpfront,
    sales_tax_amount: salesTaxAmount,
  }
  if (input.inflationRate !== undefined) {
    const loanYears = input.loanTermMonths / 12
    result.future_vehicle_price = input.vehiclePrice * Math.pow(1 + input.inflationRate / 100, loanYears)
    result.real_monthly_payment = monthlyPayment / Math.pow(1 + input.inflationRate / 100, loanYears / 2)
    if (input.milesPerYear && input.mpg && input.gasPrice) {
      const monthlyGas = input.milesPerYear / 12 / input.mpg * input.gasPrice
      let nominalGas = 0
      for (let year = 0; year < loanYears; year++) {
        nominalGas += monthlyGas * 12 * Math.pow(1 + input.inflationRate / 100, year)
      }
      result.total_nominal_gas = nominalGas
      result.total_ownership_cost = totalCost + nominalGas
    }
  }
  return result
}

export function budget503020(income: number, frequency: "monthly" | "annual" | "biweekly" | "weekly") {
  const monthlyAmount =
    frequency === "annual" ? income / 12 : frequency === "biweekly" ? income / 26 : frequency === "weekly" ? income / 52 : income
  return {
    monthly_income: monthlyAmount,
    monthly_needs: monthlyAmount * 0.5,
    monthly_wants: monthlyAmount * 0.3,
    monthly_savings: monthlyAmount * 0.2,
    annual_needs: monthlyAmount * 0.5 * 12,
    annual_wants: monthlyAmount * 0.3 * 12,
    annual_savings: monthlyAmount * 0.2 * 12,
  }
}

export const EMERGENCY_FUND_INFLATION: Record<string, number> = {
  USD: 3.0, GBP: 3.8, EUR: 2.1, CAD: 2.8, AUD: 3.2, CHF: 1.7, JPY: 2.5, NZD: 3.3,
}

export function emergencyFund(input: {
  monthlyExpenses: number
  currentSavings: number
  monthlySavingsCapacity: number
  monthsOfCoverage: number
  currency: string
}) {
  const inflationRate = (EMERGENCY_FUND_INFLATION[input.currency] ?? 3) / 100
  const targetAmount = input.monthlyExpenses * input.monthsOfCoverage
  const inflationAdjustedTarget = targetAmount * Math.pow(1 + inflationRate, 5)
  const savingsGap = Math.max(0, targetAmount - input.currentSavings)
  const monthsToGoal = savingsGap > 0 && input.monthlySavingsCapacity > 0 ? Math.ceil(savingsGap / input.monthlySavingsCapacity) : 0
  const recommendedMonthly = savingsGap > 0 ? Math.ceil(savingsGap / 36) : 0
  const currentMonths = input.monthlyExpenses > 0 ? input.currentSavings / input.monthlyExpenses : 0
  let riskLevel: "low" | "medium" | "high" = "low"
  if (currentMonths < 1) riskLevel = "high"
  else if (currentMonths < 3) riskLevel = "medium"
  return {
    target_amount: targetAmount,
    current_savings: input.currentSavings,
    savings_gap: savingsGap,
    months_to_goal: monthsToGoal,
    recommended_monthly: recommendedMonthly,
    inflation_adjusted_target_5y: inflationAdjustedTarget,
    purchasing_power_loss_percent: ((inflationAdjustedTarget - targetAmount) / targetAmount) * 100,
    risk_level: riskLevel,
    inflation_rate_percent: inflationRate * 100,
  }
}

export const RETIREMENT_HEALTHCARE_MULTIPLIER: Record<string, number> = {
  USD: 1.81, GBP: 1.45, EUR: 1.35, CAD: 1.25, AUD: 1.35, CHF: 1.55, JPY: 1.15, NZD: 1.3,
}

export function retirementProjection(input: {
  currentAge: number
  retirementAge: number
  currentSalary: number
  currentSavings: number
  monthlyContribution: number
  employerMatchPercent: number
  expectedReturn: number
  inflationRate: number
  desiredIncomePercent: number
  currency: string
}) {
  const yearsToRetirement = input.retirementAge - input.currentAge
  const monthsToRetirement = yearsToRetirement * 12
  const monthlyReturn = input.expectedReturn / 100 / 12
  const futureCurrentSavings = futureValueLumpSum(input.currentSavings, input.expectedReturn, yearsToRetirement)
  const futureContributions = futureValueAnnuity(input.monthlyContribution, input.expectedReturn, monthsToRetirement)
  const employerMatchAmount = (input.currentSalary * input.employerMatchPercent) / 100 / 12
  const futureEmployerMatch = futureValueAnnuity(employerMatchAmount, input.expectedReturn, monthsToRetirement)
  const totalFutureValue = futureCurrentSavings + futureContributions + futureEmployerMatch
  const monthlyRetirementIncome = (totalFutureValue * 0.04) / 12
  const inflationAdjustedIncome = deflateNominal(monthlyRetirementIncome, input.inflationRate, yearsToRetirement)
  const desiredMonthlyIncome = (input.currentSalary * input.desiredIncomePercent) / 100 / 12
  const shortfall = Math.max(0, desiredMonthlyIncome - inflationAdjustedIncome) * 12
  const requiredSavings = ((desiredMonthlyIncome * 12) / 0.04) * Math.pow(1 + input.inflationRate / 100, yearsToRetirement)
  const additionalNeeded = Math.max(0, requiredSavings - futureCurrentSavings - futureEmployerMatch)
  const recommendedContribution =
    monthsToRetirement > 0 && monthlyReturn !== 0
      ? additionalNeeded / ((Math.pow(1 + monthlyReturn, monthsToRetirement) - 1) / monthlyReturn)
      : monthsToRetirement > 0
        ? additionalNeeded / monthsToRetirement
        : 0
  const healthcareMultiplier = RETIREMENT_HEALTHCARE_MULTIPLIER[input.currency] ?? 1.5
  return {
    years_to_retirement: yearsToRetirement,
    future_value: totalFutureValue,
    monthly_retirement_income: monthlyRetirementIncome,
    inflation_adjusted_monthly_income: inflationAdjustedIncome,
    annual_shortfall: shortfall,
    required_savings: requiredSavings,
    recommended_monthly_contribution: recommendedContribution,
    lifestyle_maintenance_monthly: (input.currentSalary * 0.8) / 12,
    healthcare_monthly: (input.currentSalary * 0.15 * healthcareMultiplier) / 12,
  }
}

export function roiMetrics(input: {
  initial: number
  final: number
  years: number
  inflationRate: number
  taxRate: number
  treasuryRate: number
}) {
  const netProfit = input.final - input.initial
  const roiPercentage = (netProfit / input.initial) * 100
  const annualizedReturn = cagr(input.initial, input.final, input.years)
  const inflation = input.inflationRate / 100
  const tax = input.taxRate / 100
  const inflationAdjustedFinal = input.final / Math.pow(1 + inflation, input.years)
  const realROI = ((inflationAdjustedFinal - input.initial) / input.initial) * 100
  const afterTaxProfit = netProfit * (1 - tax)
  const afterTaxReturn = (afterTaxProfit / input.initial) * 100
  const afterTaxFinal = input.initial + afterTaxProfit
  const afterTaxInflationAdjustedFinal = afterTaxFinal / Math.pow(1 + inflation, input.years)
  const afterTaxAndInflationReturn = ((afterTaxInflationAdjustedFinal - input.initial) / input.initial) * 100
  const treasuryFinalValue = input.initial * Math.pow(1 + input.treasuryRate / 100, input.years)
  return {
    net_profit: netProfit,
    roi_percent: roiPercentage,
    annualized_return_percent: annualizedReturn,
    inflation_adjusted_final: inflationAdjustedFinal,
    real_roi_percent: realROI,
    after_tax_return_percent: afterTaxReturn,
    after_tax_and_inflation_return_percent: afterTaxAndInflationReturn,
    treasury_final_value: treasuryFinalValue,
    opportunity_cost: treasuryFinalValue - input.initial,
    excess_return: netProfit - (treasuryFinalValue - input.initial),
  }
}

export function compoundInterest(input: {
  principal: number
  monthlyContribution: number
  annualReturn: number
  years: number
  inflationRate: number
}) {
  const months = input.years * 12
  const principalGrowth = input.principal * Math.pow(1 + input.annualReturn / 100 / 12, months)
  const contributionGrowth = futureValueAnnuity(input.monthlyContribution, input.annualReturn, months)
  const nominalValue = principalGrowth + contributionGrowth
  const contributions = input.principal + input.monthlyContribution * months
  const realValue = deflateNominal(nominalValue, input.inflationRate, input.years)
  return {
    nominal_final_value: Math.round(nominalValue),
    real_final_value: Math.round(realValue),
    total_contributions: Math.round(contributions),
    total_interest: Math.round(nominalValue - contributions),
    real_interest: Math.round(realValue - contributions),
    inflation_erosion: Math.round(nominalValue) - Math.round(realValue),
  }
}

export const NET_WORTH_INFLATION: Record<string, number> = {
  USD: 2.8, GBP: 3.2, EUR: 2.4, CAD: 2.6, AUD: 3.4, CHF: 1.1, JPY: 3.6, NZD: 2.9,
}
const NET_WORTH_USD_MULTIPLIER: Record<string, number> = {
  USD: 1, GBP: 1.27, EUR: 1.08, CAD: 0.74, AUD: 0.64, CHF: 1.12, JPY: 0.0066, NZD: 0.59,
}

export function netWorthSummary(input: {
  totalAssets: number
  totalLiabilities: number
  currency: string
  annualGrowthRate: number
  projectionYears: number
}) {
  const inflationRate = NET_WORTH_INFLATION[input.currency] ?? 2.8
  const netWorth = input.totalAssets - input.totalLiabilities
  const usdEquivalent = netWorth * (NET_WORTH_USD_MULTIPLIER[input.currency] ?? 1)
  let percentile = "Top 0.1%"
  if (usdEquivalent < 0) percentile = "Below Average"
  else if (usdEquivalent < 10_000) percentile = "Bottom 20%"
  else if (usdEquivalent < 50_000) percentile = "Bottom 40%"
  else if (usdEquivalent < 100_000) percentile = "Average"
  else if (usdEquivalent < 300_000) percentile = "Top 40%"
  else if (usdEquivalent < 750_000) percentile = "Top 20%"
  else if (usdEquivalent < 2_000_000) percentile = "Top 10%"
  else if (usdEquivalent < 11_000_000) percentile = "Top 1%"
  const projectedNominal = futureValueLumpSum(netWorth, input.annualGrowthRate, input.projectionYears)
  const projectedReal = deflateNominal(projectedNominal, inflationRate, input.projectionYears)
  return {
    total_assets: input.totalAssets,
    total_liabilities: input.totalLiabilities,
    net_worth: netWorth,
    debt_to_asset_percent: input.totalAssets > 0 ? (input.totalLiabilities / input.totalAssets) * 100 : 0,
    percentile,
    real_net_worth_10y: deflateNominal(netWorth, inflationRate, 10),
    real_net_worth_20y: deflateNominal(netWorth, inflationRate, 20),
    real_net_worth_30y: deflateNominal(netWorth, inflationRate, 30),
    projected_nominal: projectedNominal,
    projected_real: projectedReal,
    inflation_impact: projectedNominal - projectedReal,
    inflation_rate_percent: inflationRate,
  }
}

export function investmentRaceResult(
  initialAmount: number,
  startYear: number,
  endYear: number,
  inflationAdjusted: boolean,
  assets: Record<string, { startYear: number; returns: Record<number, number> }>,
  cpi: Record<number, number>,
) {
  const rows = Object.entries(assets).map(([key, asset]) => {
    let value = initialAmount
    const effectiveStart = Math.max(startYear, asset.startYear)
    for (let year = effectiveStart + 1; year <= endYear; year++) {
      const nomRet = asset.returns[year]
      if (nomRet === undefined) continue
      const cpiPct = cpi[year] ?? 2
      const ret = inflationAdjusted ? fisherRealReturn(nomRet, cpiPct) : nomRet
      value = value * (1 + ret / 100)
    }
    const years = Math.max(1, endYear - effectiveStart)
    return {
      asset: key,
      start_year: effectiveStart,
      final_value: round2(value),
      total_return_percent: round1(((value - initialAmount) / initialAmount) * 100),
      cagr_percent: round2(cagr(initialAmount, value, years)),
    }
  })
  const ranked = [...rows].sort((a, b) => b.final_value - a.final_value)
  return { results: ranked, winner: ranked[0]?.asset ?? null, loser: ranked[ranked.length - 1]?.asset ?? null }
}

export const DEFLATION_PRICES: Record<string, Record<number, number>> = {
  bitcoin: { 2010: 0.08, 2011: 5, 2012: 13, 2013: 770, 2014: 320, 2015: 430, 2016: 960, 2017: 13850, 2018: 3740, 2019: 7200, 2020: 29000, 2021: 47000, 2022: 16500, 2023: 42000, 2024: 67000, 2025: 95000, 2026: 98000 },
  ethereum: { 2015: 0.75, 2016: 8, 2017: 730, 2018: 130, 2019: 130, 2020: 600, 2021: 4000, 2022: 1200, 2023: 2300, 2024: 3500, 2025: 4200, 2026: 4500 },
  gold: { 1985: 280, 1990: 445, 1995: 1225, 2000: 250, 2005: 445, 2010: 1225, 2015: 1060, 2016: 1250, 2017: 1257, 2018: 1268, 2019: 1393, 2020: 1800, 2021: 1900, 2022: 1950, 2023: 2000, 2024: 2100, 2025: 2150, 2026: 2200 },
  silver: { 1997: 5, 2000: 7, 2005: 20, 2010: 14, 2015: 17, 2016: 17, 2017: 15, 2018: 16, 2019: 24, 2020: 26, 2021: 21, 2022: 25, 2023: 28, 2024: 30, 2025: 32, 2026: 34 },
  oil: { 1986: 28, 1990: 56, 1995: 80, 2000: 48, 2005: 43, 2010: 51, 2015: 65, 2016: 57, 2017: 40, 2018: 70, 2019: 95, 2020: 75, 2021: 85, 2022: 78, 2023: 80, 2024: 90, 2025: 92, 2026: 95 },
  platinum: { 1990: 467, 1995: 425, 2000: 543, 2005: 897, 2010: 1610, 2011: 1722, 2012: 1552, 2013: 1487, 2014: 1386, 2015: 1055, 2016: 990, 2017: 954, 2018: 880, 2019: 863, 2020: 885, 2021: 1095, 2022: 970, 2023: 920, 2024: 950, 2025: 980, 2026: 1020 },
}

export function deflationAsset(input: {
  amount: number
  asset: string
  startYear: number
  endYear: number
  startPrice?: number
  endPrice?: number
}) {
  const table = DEFLATION_PRICES[input.asset]
  if (!table && (input.startPrice === undefined || input.endPrice === undefined)) {
    throw new Error(`Unknown asset "${input.asset}".`)
  }
  const start = input.startPrice !== undefined ? { year: input.startYear, price: input.startPrice } : nearestAssetPrice(table, input.startYear)
  const end = input.endPrice !== undefined ? { year: input.endYear, price: input.endPrice } : nearestAssetPrice(table, input.endYear)
  if (!start || !end) throw new Error("Asset prices are not available for those years.")
  const units = input.amount / start.price
  const finalValue = units * end.price
  const years = input.endYear - input.startYear
  const inflationAdjustedFinalValue = finalValue / Math.pow(1.03, years)
  return {
    units,
    start_price: start.price,
    end_price: end.price,
    start_price_year: start.year,
    end_price_year: end.year,
    final_value: finalValue,
    growth_percent: ((finalValue - input.amount) / input.amount) * 100,
    cagr_percent: cagr(input.amount, finalValue, years),
    inflation_adjusted_final_value: inflationAdjustedFinalValue,
    inflation_adjusted_growth_percent: ((inflationAdjustedFinalValue - input.amount) / input.amount) * 100,
    years,
    price_source: input.startPrice !== undefined || input.endPrice !== undefined ? "user-supplied" : "static-page-table",
  }
}

export function pppConvert(amount: number, fromPpp: number, toPpp: number) {
  return amount * (toPpp / fromPpp)
}

export function educationInflation(input: {
  oldTuition: number
  newTuition: number
  fromYear: number
  toYear: number
  educationStart?: number | null
  educationEnd?: number | null
  generalStart?: number | null
  generalEnd?: number | null
}) {
  const years = input.toYear - input.fromYear
  const totalPct = indexChangePct(input.oldTuition, input.newTuition)
  const rate = cagr(input.oldTuition, input.newTuition, years)
  const cpiPct = input.educationStart && input.educationEnd ? indexChangePct(input.educationStart, input.educationEnd) : null
  const generalPct = input.generalStart && input.generalEnd ? indexChangePct(input.generalStart, input.generalEnd) : null
  const cpiAdjustedCost = input.educationStart && input.educationEnd ? input.oldTuition * (input.educationEnd / input.educationStart) : null
  return {
    total_percent: totalPct,
    cagr_percent: rate,
    education_cpi_percent: cpiPct,
    excess_over_education_cpi: cpiPct !== null ? totalPct - cpiPct : null,
    general_cpi_percent: generalPct,
    excess_over_general_cpi: generalPct !== null ? totalPct - generalPct : null,
    education_cpi_adjusted_cost: cpiAdjustedCost,
    inflation_tax: cpiAdjustedCost !== null ? input.newTuition - cpiAdjustedCost : null,
    projection_5y: input.newTuition * Math.pow(1 + rate / 100, 5),
    projection_10y: input.newTuition * Math.pow(1 + rate / 100, 10),
  }
}

export function energyInflation(input: {
  monthlyBill: number
  startEnergy: number
  endEnergy: number
  startGeneral: number
  endGeneral: number
  startYear: number
  endYear: number
}) {
  const energyChange = indexChangePct(input.startEnergy, input.endEnergy)
  const generalChange = indexChangePct(input.startGeneral, input.endGeneral)
  const adjustedBill = input.monthlyBill * (1 + energyChange / 100)
  const generalBill = input.monthlyBill * (1 + generalChange / 100)
  return {
    energy_cpi_change_percent: round1(energyChange),
    general_cpi_change_percent: round1(generalChange),
    outpacing_gap_percent: round1(energyChange - generalChange),
    original_bill: input.monthlyBill,
    adjusted_bill: round2(adjustedBill),
    general_cpi_bill: round2(generalBill),
    extra_per_month: round2(adjustedBill - input.monthlyBill),
    extra_per_year: round2((adjustedBill - input.monthlyBill) * 12),
    years: input.endYear - input.startYear,
  }
}

const FAMILY_MULTIPLIERS: Record<string, number> = { individual: 1, couple: 1.8, family_3: 2.4, family_4: 3, family_5plus: 3.6 }
const PLAN_MULTIPLIERS: Record<string, number> = { bronze: 0.7, silver: 1, gold: 1.3, platinum: 1.6 }
export const MEDICAL_INFLATION: Record<string, number> = { EUR: 4.2, USD: 5.4, GBP: 4.8, CAD: 4.6, AUD: 4.1, CHF: 3.9, JPY: 3.2, NZD: 4.3 }

function ageMultiplier(age: number): number {
  if (age < 30) return 0.8
  if (age < 40) return 1.0
  if (age < 50) return 1.3
  if (age < 60) return 1.7
  return 2.5
}

export function insuranceInflation(input: {
  currentPremium: number
  currentAge: number
  yearsToProject: number
  familySize: string
  planType: string
  regionMultiplier: number
  inflationRate: number
}) {
  const ageMult = ageMultiplier(input.currentAge)
  const familyMult = FAMILY_MULTIPLIERS[input.familySize] ?? 1
  const planMult = PLAN_MULTIPLIERS[input.planType] ?? 1
  const basePremium = input.currentPremium * ageMult * input.regionMultiplier
  const projectedPremium = basePremium * Math.pow(1 + input.inflationRate / 100, input.yearsToProject) * familyMult * planMult
  const currentShown = input.currentPremium * familyMult * planMult
  return {
    current_premium: currentShown,
    projected_premium: projectedPremium,
    total_increase: projectedPremium - currentShown,
    percentage_increase: ((projectedPremium - currentShown) / currentShown) * 100,
    annual_growth_rate: input.inflationRate,
    family_multiplier: familyMult,
    plan_multiplier: planMult,
    region_multiplier: input.regionMultiplier,
    age_multiplier: ageMult,
  }
}

export function studentLoan(principal: number, annualRatePct: number, termYears: number, avgInflationRate?: number) {
  const payments = termYears * 12
  const monthly = loanPayment(principal, annualRatePct, payments)
  const total = monthly * payments
  const interest = total - principal
  const result: Record<string, number> = {
    monthly_payment: monthly,
    total_paid: total,
    total_interest: interest,
  }
  if (avgInflationRate !== undefined) {
    let realTotal = 0
    for (let year = 1; year <= termYears; year++) {
      realTotal += (monthly * 12) / Math.pow(1 + avgInflationRate, year)
    }
    result.inflation_adjusted_total = realTotal
    result.average_inflation_rate = avgInflationRate
  }
  return result
}

export function subscriptionCreep(input: {
  startPrice: number
  currentPrice: number
  startCpi: number
  currentCpi: number
  years: number
  projectYears: number
}) {
  const priceIfCpiOnly = input.startPrice * (input.currentCpi / input.startCpi)
  const excessMonthly = input.currentPrice - priceIfCpiOnly
  return {
    start_price: input.startPrice,
    current_price: input.currentPrice,
    price_if_cpi_only: priceIfCpiOnly,
    excess_monthly: excessMonthly,
    excess_annual: excessMonthly * 12,
    subscription_cagr_percent: cagr(input.startPrice, input.currentPrice, input.years),
    cpi_cagr_percent: cagr(input.startCpi, input.currentCpi, input.years),
    projected_price: input.currentPrice * Math.pow(1 + cagr(input.startPrice, input.currentPrice, input.years) / 100, input.projectYears),
  }
}

export const LIFESTYLE_OFFICIAL: Record<string, Record<string, number>> = {
  housing: { USD: 5.8, GBP: 4.2, EUR: 4.8, CAD: 5.1, AUD: 5.3, CHF: 2.1, JPY: 1.8, NZD: 5.9 },
  transport: { USD: 4.2, GBP: 3.8, EUR: 5.1, CAD: 3.6, AUD: 4.1, CHF: 2.8, JPY: 2.4, NZD: 4.6 },
  dining: { USD: 5.1, GBP: 6.8, EUR: 5.6, CAD: 6.5, AUD: 5.2, CHF: 1.9, JPY: 3.8, NZD: 6.9 },
  clothing: { USD: 1.2, GBP: 2.4, EUR: 2.1, CAD: 0.8, AUD: 1.6, CHF: 0.6, JPY: 2.8, NZD: 2.3 },
  subscriptions: { USD: 8.4, GBP: 7.9, EUR: 6.2, CAD: 7.1, AUD: 7.8, CHF: 5.1, JPY: 4.2, NZD: 7.3 },
  travel: { USD: 4.8, GBP: 5.2, EUR: 4.9, CAD: 4.6, AUD: 4.3, CHF: 3.1, JPY: 6.2, NZD: 5.1 },
  healthcare: { USD: 3.6, GBP: 3.1, EUR: 2.8, CAD: 3.2, AUD: 3.9, CHF: 2.2, JPY: 1.6, NZD: 3.4 },
  energy: { USD: 5.2, GBP: 9.1, EUR: 8.8, CAD: 4.9, AUD: 6.3, CHF: 3.8, JPY: 7.1, NZD: 5.8 },
  other: { USD: 2.8, GBP: 3.2, EUR: 2.4, CAD: 2.6, AUD: 3.4, CHF: 1.1, JPY: 3.6, NZD: 2.9 },
}

export function lifestyleInflation(input: {
  years: number
  currency: string
  incomeThen: number
  incomeNow: number
  categories: { key: string; thenAmount: number; nowAmount: number }[]
}) {
  const totalThen = input.categories.reduce((sum, cat) => sum + cat.thenAmount, 0)
  const totalNow = input.categories.reduce((sum, cat) => sum + cat.nowAmount, 0)
  const personalInflationRate = cagr(totalThen, totalNow, input.years)
  const weightedOfficial = totalThen > 0
    ? input.categories.reduce((sum, cat) => {
        const official = LIFESTYLE_OFFICIAL[cat.key]?.[input.currency] ?? 0
        return sum + (cat.thenAmount / totalThen) * official
      }, 0)
    : 0
  const officialImpact = input.categories.reduce((sum, cat) => {
    const official = LIFESTYLE_OFFICIAL[cat.key]?.[input.currency] ?? 0
    return sum + cat.thenAmount * Math.pow(1 + official / 100, input.years)
  }, 0)
  const creep = totalNow - officialImpact
  const savingsOpportunity = Math.max(0, creep)
  return {
    total_then: totalThen,
    total_now: totalNow,
    spending_change_percent: totalThen > 0 ? ((totalNow - totalThen) / totalThen) * 100 : 0,
    personal_inflation_rate: personalInflationRate,
    weighted_official_inflation: weightedOfficial,
    official_inflation_impact: officialImpact,
    monthly_creep: creep,
    income_change_percent: input.incomeThen > 0 ? ((input.incomeNow - input.incomeThen) / input.incomeThen) * 100 : 0,
    savings_opportunity_monthly: savingsOpportunity,
    investment_growth_10y: savingsOpportunity * ((Math.pow(1.07, 10) - 1) / (0.07 / 12)),
  }
}

export function dateflation(input: {
  oldCost: number
  currentCost: number
  oldYear: number
  currentYear: number
  datesPerMonth: number
  grooming?: number
  transport?: number
  appsAnnual?: number
  startIndex?: number | null
  endIndex?: number | null
}) {
  const totalCurrent = input.currentCost + (input.grooming ?? 0) + (input.transport ?? 0) + (input.appsAnnual ?? 0) / 12
  const yearsBetween = input.currentYear - input.oldYear
  const dateflationPct = indexChangePct(input.oldCost, totalCurrent)
  const annualized = cagr(input.oldCost, totalCurrent, yearsBetween)
  const datesPerYear = input.datesPerMonth * 12
  const cpiOverPeriod = input.startIndex && input.endIndex ? indexChangePct(input.startIndex, input.endIndex) : null
  const inflationTax = cpiOverPeriod !== null ? totalCurrent - input.oldCost * (1 + cpiOverPeriod / 100) : null
  return {
    total_current_cost_per_date: totalCurrent,
    dateflation_percent: dateflationPct,
    annualized_rate_percent: annualized,
    annual_extra: (totalCurrent - input.oldCost) * datesPerYear,
    cpi_over_period_percent: cpiOverPeriod,
    excess_over_cpi: cpiOverPeriod !== null ? dateflationPct - cpiOverPeriod : null,
    inflation_tax_per_date: inflationTax,
    annual_inflation_tax: inflationTax !== null ? inflationTax * datesPerYear : null,
    projection_5y: totalCurrent * Math.pow(1 + annualized / 100, 5),
  }
}

export function unitPriceInflation(oldPrice: number, oldUnits: number, newPrice: number, newUnits: number, years: number, purchasesPerYear: number) {
  const oldUnit = oldPrice / oldUnits
  const newUnit = newPrice / newUnits
  const effective = indexChangePct(oldUnit, newUnit)
  const fairNewPrice = oldUnit * newUnits
  return {
    old_unit_price: oldUnit,
    new_unit_price: newUnit,
    effective_inflation_percent: effective,
    price_only_inflation_percent: indexChangePct(oldPrice, newPrice),
    unit_reduction_percent: (1 - newUnits / oldUnits) * 100,
    fair_new_price: fairNewPrice,
    overcharge_per_purchase: newPrice - fairNewPrice,
    annual_overcharge: (newPrice - fairNewPrice) * purchasesPerYear,
    cagr_percent: cagr(oldUnit, newUnit, years),
  }
}

const FREQ_MULTIPLIER: Record<string, number> = { one_off: 1, weekly: 52, monthly: 12, quarterly: 4, annual: 1 }

export function sneakflation(fees: { oldAmount: number; newAmount: number; frequency: string; startYear: number }[], currentYear = 2026) {
  const computed = fees.map((fee) => {
    const diff = fee.newAmount - fee.oldAmount
    const annualDiff = diff * (FREQ_MULTIPLIER[fee.frequency] ?? 1)
    const yearsSince = Math.max(1, currentYear - fee.startYear)
    return { annual_extra: annualDiff, five_year_cost: annualDiff * 5, total_so_far: annualDiff * yearsSince }
  })
  return {
    fee_count: computed.length,
    total_annual_extra: computed.reduce((sum, row) => sum + row.annual_extra, 0),
    total_five_year: computed.reduce((sum, row) => sum + row.five_year_cost, 0),
    total_so_far: computed.reduce((sum, row) => sum + row.total_so_far, 0),
  }
}

export const LEGACY_PORTFOLIO_RETURNS: Record<string, Record<string, number>> = {
  USD: { stocks: 0.1, bonds: 0.05, mixed: 0.075 },
  GBP: { stocks: 0.09, bonds: 0.045, mixed: 0.07 },
  EUR: { stocks: 0.085, bonds: 0.04, mixed: 0.065 },
  CAD: { stocks: 0.095, bonds: 0.045, mixed: 0.072 },
  AUD: { stocks: 0.095, bonds: 0.05, mixed: 0.075 },
  CHF: { stocks: 0.08, bonds: 0.035, mixed: 0.06 },
  JPY: { stocks: 0.075, bonds: 0.03, mixed: 0.055 },
  NZD: { stocks: 0.09, bonds: 0.045, mixed: 0.07 },
}
export const LEGACY_DEFAULT_INFLATION: Record<string, number> = {
  USD: 0.028, GBP: 0.035, EUR: 0.025, CAD: 0.03, AUD: 0.035, CHF: 0.015, JPY: 0.01, NZD: 0.025,
}
const GENERATION_INFO = [
  { name: "Your Children", inheritanceAge: 30 },
  { name: "Your Grandchildren", inheritanceAge: 28 },
  { name: "Your Great-Grandchildren", inheritanceAge: 26 },
  { name: "Your Great-Great-Grandchildren", inheritanceAge: 25 },
  { name: "5th Generation Descendants", inheritanceAge: 25 },
]

export function legacyPlanner(input: {
  wealth: number
  generations: number
  currency: string
  portfolioType: string
  inflationRate?: number
}) {
  const portfolioReturn = LEGACY_PORTFOLIO_RETURNS[input.currency]?.[input.portfolioType]
  if (portfolioReturn === undefined) throw new Error("Unknown currency or portfolio type.")
  const inflationRate = input.inflationRate ?? LEGACY_DEFAULT_INFLATION[input.currency] ?? 0.028
  const healthcareInflationRate = inflationRate * 1.81
  const realReturn = portfolioReturn - inflationRate
  const results = []
  for (let gen = 1; gen <= input.generations; gen++) {
    const years = gen * 25
    const nominalValue = input.wealth * Math.pow(1 + portfolioReturn, years)
    const inflationAdjustedValue = input.wealth * Math.pow(1 + realReturn, years)
    const healthcareErosion = inflationAdjustedValue * (0.02 * gen) * (healthcareInflationRate / inflationRate)
    const finalRealValue = Math.max(0, inflationAdjustedValue - healthcareErosion)
    results.push({
      generation: gen,
      generation_name: GENERATION_INFO[gen - 1].name,
      inheritance_age: GENERATION_INFO[gen - 1].inheritanceAge,
      years,
      nominal_value: nominalValue,
      real_value: finalRealValue,
      inflation_loss: nominalValue - inflationAdjustedValue,
      healthcare_loss: healthcareErosion,
      purchasing_power_retained_percent: (finalRealValue / input.wealth) * 100,
    })
  }
  return { inflation_rate: inflationRate, portfolio_return: portfolioReturn, generations: results }
}
