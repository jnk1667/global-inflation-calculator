import { inflationRateNumber } from "@/lib/data-coverage"
import { treasuryData } from "@/lib/treasury-data"
import {
  autoLoan,
  budget503020,
  compareMortgageYears,
  compoundInterest,
  dateflation,
  deflationAsset,
  educationInflation,
  emergencyFund,
  energyInflation,
  homeAffordability,
  insuranceInflation,
  investmentRaceResult,
  legacyPlanner,
  lifestyleInflation,
  MEDICAL_INFLATION,
  mortgageAffordabilityYear,
  netWorthSummary,
  pppConvert,
  regionalCostOfLivingEquivalent,
  retirementProjection,
  roiMetrics,
  sneakflation,
  studentLoan,
  subscriptionCreep,
  unitPriceInflation,
} from "@/lib/calc/calculators"
import { HOME_AFFORDABILITY_CONFIG } from "@/lib/calc/calculators"
import { seriesValueOrNearest } from "@/lib/calc/finance"
import { CANONICAL_SITE_URL } from "@/lib/site-url"
import { type ToolResult } from "@/lib/mcp/answers"
import { isCurrencyCode, type CurrencyCode } from "@/lib/mcp/currencies"
import {
  chartSummaries,
  cityByCode,
  cpiIndex,
  dateflationIndex,
  educationCpi,
  energyCountry,
  faoIndex,
  housingYear,
  insuranceRegionMultiplier,
  investmentRaceInputs,
  listCitySummaries,
  listSubscriptionServices,
  pppRate,
  pppSource,
  subscriptionCpi,
  subscriptionPrice,
} from "@/lib/mcp/static-data"

function pageUrl(path: string): string {
  return `${CANONICAL_SITE_URL}${path}`
}

function ok(path: string, text: string, data: Record<string, unknown>): ToolResult {
  const url = pageUrl(path)
  const attribution = `Calculated by the Global Inflation Calculator. ${url}`
  return {
    text: `${text}\n\n${attribution}`,
    data: { ...data, attribution, url },
  }
}

function currencyOrError(currency: string): CurrencyCode | ToolResult {
  if (!isCurrencyCode(currency)) return { error: `Unknown currency "${currency}".` }
  return currency
}

export function regionalCostOfLiving(input: {
  salary: number
  salary_currency: string
  current_city: string
  target_city: string
}): ToolResult {
  if (!isCurrencyCode(input.salary_currency)) return { error: `Unknown salary currency "${input.salary_currency}".` }
  const current = cityByCode(input.current_city)
  const target = cityByCode(input.target_city)
  if (!current || !target) {
    return { error: "Unknown city code. Call list_regional_cities for the supported codes." }
  }
  try {
    const result = regionalCostOfLivingEquivalent(input.salary, input.salary_currency, current, target)
    return ok(
      "/salary-calculator/regional-cost-of-living",
      `${input.salary} ${input.salary_currency} in ${current.name} equals about ${result.equivalent_salary} ${target.currency} in ${target.name}.`,
      { current_city: current.name, target_city: target.name, target_currency: target.currency, ...result },
    )
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Regional comparison failed." }
  }
}

export function listRegionalCities(): ToolResult {
  const cities = listCitySummaries()
  return ok(
    "/salary-calculator/regional-cost-of-living",
    `${cities.length} cities are available for regional cost-of-living comparisons.`,
    { city_count: cities.length, cities },
  )
}

export function mortgageAffordability(currentYear: number, compareYear: number, inflationAdjusted: boolean): ToolResult {
  const currentRow = housingYear(currentYear)
  const compareRow = housingYear(compareYear)
  if (!currentRow || !compareRow) return { error: "Housing affordability data is not published for one of those years." }
  const rebase = (value: number, fromYear: number) => {
    if (!inflationAdjusted) return value
    const from = cpiIndex("USD", fromYear)
    const to = cpiIndex("USD", currentYear)
    if (!from || !to) return value
    return (value * to) / from
  }
  const current = mortgageAffordabilityYear(currentRow.approximateHomePrice, currentRow.medianIncome, currentRow.priceToIncomeRatio)
  const compare = mortgageAffordabilityYear(
    rebase(compareRow.approximateHomePrice, compareYear),
    rebase(compareRow.medianIncome, compareYear),
    compareRow.priceToIncomeRatio,
  )
  if (inflationAdjusted) {
    compare.price_to_income_ratio = compare.home_price / compare.median_income
  }
  const change = compareMortgageYears(current, compare)
  return ok(
    "/mortgage-calculator",
    `${currentYear} price-to-income is ${current.price_to_income_ratio.toFixed(2)} (${current.band}). Versus ${compareYear}: ${change.affordability_change}.`,
    { current_year: currentYear, compare_year: compareYear, inflation_adjusted: inflationAdjusted, current, compare, change },
  )
}

export function homeAffordabilityTool(input: {
  currency: string
  annual_income: number
  down_payment: number
  monthly_debts: number
  interest_rate?: number
}): ToolResult {
  const currency = currencyOrError(input.currency)
  if (typeof currency !== "string") return currency
  const rate = input.interest_rate ?? undefined
  const result = homeAffordability({
    currency,
    annualIncome: input.annual_income,
    downPayment: input.down_payment,
    monthlyDebts: input.monthly_debts,
    interestRate: rate ?? HOME_AFFORDABILITY_CONFIG[currency].avgRateNow,
    cpi2000: cpiIndex(currency, 2000),
    cpiNow: cpiIndex(currency, 2026) ?? cpiIndex(currency, 2025) ?? cpiIndex(currency, 2024),
  })
  return ok(
    "/home-affordability-calculator/inflation-adjusted",
    `Maximum purchase price is about ${Math.round(result.max_purchase_price)} ${currency}, limited by ${result.limiting_factor}.`,
    { currency, ...result },
  )
}

export function autoLoanTool(input: {
  vehicle_price: number
  down_payment: number
  interest_rate: number
  loan_term_months: number
  sales_tax: number
  other_fees: number
  trade_in_value: number
  amount_owed: number
  inflation_rate?: number
  miles_per_year?: number
  mpg?: number
  gas_price?: number
}): ToolResult {
  const result = autoLoan({
    vehiclePrice: input.vehicle_price,
    downPayment: input.down_payment,
    interestRate: input.interest_rate,
    loanTermMonths: input.loan_term_months,
    salesTax: input.sales_tax,
    otherFees: input.other_fees,
    tradeInValue: input.trade_in_value,
    amountOwed: input.amount_owed,
    inflationRate: input.inflation_rate,
    milesPerYear: input.miles_per_year,
    mpg: input.mpg,
    gasPrice: input.gas_price,
  })
  return ok("/auto-loan-calculator", `Monthly payment is ${result.monthly_payment.toFixed(2)}. Total interest is ${result.total_interest.toFixed(2)}.`, result)
}

export function budgetTool(income: number, frequency: "monthly" | "annual" | "biweekly" | "weekly"): ToolResult {
  const result = budget503020(income, frequency)
  return ok("/budget-calculator", `50/30/20 split: needs ${result.monthly_needs.toFixed(2)}, wants ${result.monthly_wants.toFixed(2)}, savings ${result.monthly_savings.toFixed(2)} per month.`, result)
}

export function emergencyFundTool(input: {
  monthly_expenses: number
  current_savings: number
  monthly_savings_capacity: number
  months_of_coverage: number
  currency: string
}): ToolResult {
  const currency = currencyOrError(input.currency)
  if (typeof currency !== "string") return currency
  const result = emergencyFund({
    monthlyExpenses: input.monthly_expenses,
    currentSavings: input.current_savings,
    monthlySavingsCapacity: input.monthly_savings_capacity,
    monthsOfCoverage: input.months_of_coverage,
    currency,
  })
  return ok("/emergency-fund-calculator", `Target emergency fund is ${result.target_amount.toFixed(0)} ${currency}. Gap: ${result.savings_gap.toFixed(0)}.`, { currency, ...result })
}

export function retirementTool(input: {
  current_age: number
  retirement_age: number
  current_salary: number
  current_savings: number
  monthly_contribution: number
  employer_match_percent: number
  expected_return: number
  inflation_rate?: number
  desired_income_percent: number
  currency: string
}): ToolResult {
  const currency = currencyOrError(input.currency)
  if (typeof currency !== "string") return currency
  if (input.retirement_age <= input.current_age) return { error: "retirement_age must be later than current_age." }
  const inflation = input.inflation_rate ?? inflationRateNumber(currency)
  const result = retirementProjection({
    currentAge: input.current_age,
    retirementAge: input.retirement_age,
    currentSalary: input.current_salary,
    currentSavings: input.current_savings,
    monthlyContribution: input.monthly_contribution,
    employerMatchPercent: input.employer_match_percent,
    expectedReturn: input.expected_return,
    inflationRate: inflation,
    desiredIncomePercent: input.desired_income_percent,
    currency,
  })
  return ok("/retirement-calculator", `Projected nest egg is ${Math.round(result.future_value)} ${currency}. Inflation-adjusted monthly income is ${result.inflation_adjusted_monthly_income.toFixed(0)}.`, { currency, inflation_rate: inflation, ...result })
}

export function roiTool(input: {
  initial: number
  final: number
  years: number
  inflation_rate: number
  tax_rate: number
  treasury_benchmark: "treasury_3m" | "treasury_10y" | "treasury_30y"
}): ToolResult {
  const latest = treasuryData.data[2026]
  const treasuryRate =
    input.treasury_benchmark === "treasury_3m" ? latest.treasury_bills_3m : input.treasury_benchmark === "treasury_10y" ? latest.treasury_notes_10y : latest.treasury_bonds_30y
  const result = roiMetrics({
    initial: input.initial,
    final: input.final,
    years: input.years,
    inflationRate: input.inflation_rate,
    taxRate: input.tax_rate,
    treasuryRate,
  })
  return ok("/roi-calculator", `ROI is ${result.roi_percent.toFixed(1)}%. Real ROI is ${result.real_roi_percent.toFixed(1)}%.`, { treasury_rate: treasuryRate, ...result })
}

export function compoundInterestTool(input: {
  principal: number
  monthly_contribution: number
  annual_return: number
  years: number
  inflation_rate?: number
  currency: string
}): ToolResult {
  const currency = currencyOrError(input.currency)
  if (typeof currency !== "string") return currency
  const inflation = input.inflation_rate ?? inflationRateNumber(currency)
  const result = compoundInterest({
    principal: input.principal,
    monthlyContribution: input.monthly_contribution,
    annualReturn: input.annual_return,
    years: input.years,
    inflationRate: inflation,
  })
  return ok("/global-compound-interest", `Nominal value ${result.nominal_final_value} ${currency}; real value ${result.real_final_value}.`, { currency, inflation_rate: inflation, ...result })
}

export function netWorthTool(input: {
  total_assets: number
  total_liabilities: number
  currency: string
  annual_growth_rate: number
  projection_years: number
}): ToolResult {
  const currency = currencyOrError(input.currency)
  if (typeof currency !== "string") return currency
  const result = netWorthSummary({
    totalAssets: input.total_assets,
    totalLiabilities: input.total_liabilities,
    currency,
    annualGrowthRate: input.annual_growth_rate,
    projectionYears: input.projection_years,
  })
  return ok("/global-net-worth-calculator", `Net worth is ${result.net_worth.toFixed(0)} ${currency} (${result.percentile}).`, { currency, ...result })
}

export function investmentRaceTool(input: {
  currency: string
  start_year: number
  end_year: number
  initial_amount: number
  inflation_adjusted: boolean
}): ToolResult {
  const currency = currencyOrError(input.currency)
  if (typeof currency !== "string") return currency
  if (input.end_year <= input.start_year) return { error: "end_year must be later than start_year." }
  const { assets, cpi } = investmentRaceInputs(currency)
  const result = investmentRaceResult(input.initial_amount, input.start_year, input.end_year, input.inflation_adjusted, assets, cpi)
  return ok("/investment-race-calculator", `Winner: ${result.winner}. Final values are inflation-${input.inflation_adjusted ? "adjusted" : "unadjusted"} summaries only.`, { currency, ...result })
}

export function deflationTool(input: {
  amount: number
  asset: string
  start_year: number
  end_year: number
  start_price?: number
  end_price?: number
}): ToolResult {
  if (input.end_year <= input.start_year) return { error: "end_year must be later than start_year." }
  try {
    const result = deflationAsset({
      amount: input.amount,
      asset: input.asset,
      startYear: input.start_year,
      endYear: input.end_year,
      startPrice: input.start_price,
      endPrice: input.end_price,
    })
    return ok("/deflation-calculator", `${input.amount} USD in ${input.asset} from ${input.start_year} to ${input.end_year} becomes ${result.final_value.toFixed(2)}.`, result)
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Deflation calculation failed." }
  }
}

export function pppTool(amount: number, fromCountry: string, toCountry: string, year: number): ToolResult {
  const from = pppRate(fromCountry, year)
  const to = pppRate(toCountry, year)
  if (!from || !to) return { error: "PPP rates are not published for that country pair and year." }
  const converted = pppConvert(amount, from.rate, to.rate)
  return ok("/ppp-calculator", `${amount} in ${fromCountry} equals about ${converted.toFixed(2)} in ${toCountry} at PPP.`, {
    amount,
    from_country: fromCountry,
    to_country: toCountry,
    year,
    from_ppp_year: from.year,
    to_ppp_year: to.year,
    converted_amount: converted,
    source: pppSource(),
  })
}

export function educationTool(input: {
  currency: string
  old_tuition: number
  new_tuition: number
  from_year: number
  to_year: number
}): ToolResult {
  const currency = currencyOrError(input.currency)
  if (typeof currency !== "string") return currency
  if (input.to_year <= input.from_year) return { error: "to_year must be later than from_year." }
  const edu = educationCpi(currency)
  const eduStart = seriesValueOrNearest(edu, input.from_year)
  const eduEnd = seriesValueOrNearest(edu, input.to_year)
  const genStart = cpiIndex(currency, input.from_year)
  const genEnd = cpiIndex(currency, input.to_year)
  const result = educationInflation({
    oldTuition: input.old_tuition,
    newTuition: input.new_tuition,
    fromYear: input.from_year,
    toYear: input.to_year,
    educationStart: eduStart?.value,
    educationEnd: eduEnd?.value,
    generalStart: genStart,
    generalEnd: genEnd,
  })
  return ok("/education-inflation-calculator", `Tuition rose ${result.total_percent.toFixed(1)}% (${result.cagr_percent.toFixed(2)}% a year).`, { currency, ...result })
}

export function energyTool(input: { currency: string; from_year: number; to_year: number; monthly_bill: number }): ToolResult {
  const currency = currencyOrError(input.currency)
  if (typeof currency !== "string") return currency
  const country = energyCountry(currency)
  if (!country) return { error: "Energy series is not published for that currency." }
  const energy = country.energyCPI as Record<string, number>
  const general = country.generalCPI as Record<string, number>
  const startEnergy = seriesValueOrNearest(energy, input.from_year)
  const endEnergy = seriesValueOrNearest(energy, input.to_year)
  const startGeneral = seriesValueOrNearest(general, input.from_year)
  const endGeneral = seriesValueOrNearest(general, input.to_year)
  if (!startEnergy || !endEnergy || !startGeneral || !endGeneral) return { error: "Energy indexes are missing for those years." }
  const result = energyInflation({
    monthlyBill: input.monthly_bill,
    startEnergy: startEnergy.value,
    endEnergy: endEnergy.value,
    startGeneral: startGeneral.value,
    endGeneral: endGeneral.value,
    startYear: startEnergy.year,
    endYear: endEnergy.year,
  })
  return ok("/energy-inflation-calculator", `A ${input.monthly_bill} bill becomes ${result.adjusted_bill} using energy CPI.`, { currency, ...result })
}

export function insuranceTool(input: {
  currency: string
  current_premium: number
  current_age: number
  years_to_project: number
  family_size: string
  plan_type: string
  region: string
  inflation_rate?: number
}): ToolResult {
  const currency = currencyOrError(input.currency)
  if (typeof currency !== "string") return currency
  const inflation = input.inflation_rate ?? MEDICAL_INFLATION[currency] ?? 4.2
  const result = insuranceInflation({
    currentPremium: input.current_premium,
    currentAge: input.current_age,
    yearsToProject: input.years_to_project,
    familySize: input.family_size,
    planType: input.plan_type,
    regionMultiplier: insuranceRegionMultiplier(currency, input.region),
    inflationRate: inflation,
  })
  return ok("/insurance-inflation-calculator", `Projected premium is ${result.projected_premium.toFixed(2)} ${currency}.`, { currency, region: input.region, ...result })
}

export function studentLoanTool(principal: number, annualRate: number, termYears: number, includeInflation: boolean): ToolResult {
  const result = studentLoan(principal, annualRate, termYears, includeInflation ? 0.03 : undefined)
  return ok("/student-loan-calculator", `Monthly payment is ${result.monthly_payment.toFixed(2)}. Total interest is ${result.total_interest.toFixed(2)}.`, result)
}

export function subscriptionTool(input: {
  currency: string
  service_id: string
  tier_id: string
  start_year: number
  end_year: number
  project_years: number
}): ToolResult {
  const currency = currencyOrError(input.currency)
  if (typeof currency !== "string") return currency
  const startPrice = subscriptionPrice(input.service_id, input.tier_id, currency, input.start_year)
  const currentPrice = subscriptionPrice(input.service_id, input.tier_id, currency, input.end_year)
  const startCpi = subscriptionCpi(currency, input.start_year)
  const currentCpi = subscriptionCpi(currency, input.end_year)
  if (startPrice === null || currentPrice === null || startCpi === null || currentCpi === null) {
    return { error: "That service, tier, or year is not in the subscription dataset." }
  }
  const result = subscriptionCreep({
    startPrice,
    currentPrice,
    startCpi,
    currentCpi,
    years: input.end_year - input.start_year,
    projectYears: input.project_years,
  })
  return ok("/subscription-inflation-calculator", `${input.service_id} rose from ${startPrice} to ${currentPrice}. Excess vs CPI is ${result.excess_monthly.toFixed(2)} a month.`, { currency, service_id: input.service_id, ...result })
}

export function listSubscriptions(currency: string): ToolResult {
  const code = currencyOrError(currency)
  if (typeof code !== "string") return code
  const services = listSubscriptionServices(code)
  return ok("/subscription-inflation-calculator", `${services.length} subscription services are published for ${code}.`, { currency: code, services })
}

export function lifestyleTool(input: {
  currency: string
  years: number
  income_then: number
  income_now: number
  categories: { key: string; then_amount: number; now_amount: number }[]
}): ToolResult {
  const currency = currencyOrError(input.currency)
  if (typeof currency !== "string") return currency
  const result = lifestyleInflation({
    years: input.years,
    currency,
    incomeThen: input.income_then,
    incomeNow: input.income_now,
    categories: input.categories.map((cat) => ({ key: cat.key, thenAmount: cat.then_amount, nowAmount: cat.now_amount })),
  })
  return ok("/lifestyle-inflation-calculator", `Personal inflation is ${result.personal_inflation_rate.toFixed(2)}% a year. Monthly creep is ${result.monthly_creep.toFixed(2)}.`, { currency, ...result })
}

export function dateflationTool(input: {
  currency: string
  old_cost: number
  current_cost: number
  old_year: number
  dates_per_month: number
  grooming?: number
  transport?: number
  apps_annual?: number
}): ToolResult {
  if (!["USD", "GBP", "CAD", "AUD", "JPY"].includes(input.currency)) {
    return { error: "Dateflation supports USD, GBP, CAD, AUD, and JPY." }
  }
  const result = dateflation({
    oldCost: input.old_cost,
    currentCost: input.current_cost,
    oldYear: input.old_year,
    currentYear: 2026,
    datesPerMonth: input.dates_per_month,
    grooming: input.grooming,
    transport: input.transport,
    appsAnnual: input.apps_annual,
    startIndex: dateflationIndex(input.currency, input.old_year),
    endIndex: dateflationIndex(input.currency, 2026) ?? dateflationIndex(input.currency, 2025),
  })
  return ok("/dateflation-calculator", `Date costs rose ${result.dateflation_percent.toFixed(1)}%.`, { currency: input.currency, ...result })
}

export function shrinkflationTool(input: {
  currency: string
  old_price: number
  old_weight: number
  new_price: number
  new_weight: number
  old_year: number
  new_year: number
  purchases_per_year: number
}): ToolResult {
  const currency = currencyOrError(input.currency)
  if (typeof currency !== "string") return currency
  if (input.new_year <= input.old_year) return { error: "new_year must be later than old_year." }
  const result = unitPriceInflation(input.old_price, input.old_weight, input.new_price, input.new_weight, input.new_year - input.old_year, input.purchases_per_year)
  const foodStart = faoIndex(currency, "foodCpiIndex", input.old_year)
  const foodEnd = faoIndex(currency, "foodCpiIndex", input.new_year)
  const foodChange = foodStart && foodEnd ? ((foodEnd / foodStart) - 1) * 100 : null
  return ok("/shrinkflation-calculator", `Effective shrinkflation is ${result.effective_inflation_percent.toFixed(1)}%.`, {
    currency,
    ...result,
    food_cpi_percent: foodChange,
    excess_over_food_cpi: foodChange !== null ? result.effective_inflation_percent - foodChange : null,
  })
}

export function skimpflationTool(input: {
  currency: string
  old_price: number
  old_quality: number
  new_price: number
  new_quality: number
  old_year: number
  new_year: number
  purchases_per_year: number
}): ToolResult {
  const currency = currencyOrError(input.currency)
  if (typeof currency !== "string") return currency
  if (input.new_year <= input.old_year) return { error: "new_year must be later than old_year." }
  const result = unitPriceInflation(input.old_price, input.old_quality, input.new_price, input.new_quality, input.new_year - input.old_year, input.purchases_per_year)
  return ok("/skimpflation-calculator", `Quality-adjusted inflation is ${result.effective_inflation_percent.toFixed(1)}%.`, {
    currency,
    quality_degradation_percent: result.unit_reduction_percent,
    ...result,
  })
}

export function sneakflationTool(input: {
  currency: string
  fees: { old_amount: number; new_amount: number; frequency: string; start_year: number }[]
}): ToolResult {
  const currency = currencyOrError(input.currency)
  if (typeof currency !== "string") return currency
  const result = sneakflation(input.fees.map((fee) => ({
    oldAmount: fee.old_amount,
    newAmount: fee.new_amount,
    frequency: fee.frequency,
    startYear: fee.start_year,
  })))
  return ok("/sneakflation-calculator", `Hidden fees add ${result.total_annual_extra.toFixed(2)} ${currency} a year.`, { currency, ...result })
}

export function chartSummaryTool(fromYear: number, toYear: number, currency: string): ToolResult {
  const code = currencyOrError(currency)
  if (typeof code !== "string") return code
  if (toYear <= fromYear) return { error: "to_year must be later than from_year." }
  const result = chartSummaries(fromYear, toYear, code)
  return ok("/charts", `Chart summary for ${code} from ${fromYear} to ${toYear}. Summary stats only.`, result as unknown as Record<string, unknown>)
}

export function legacyPlannerTool(input: {
  wealth: number
  generations: number
  currency: string
  portfolio_type: string
}): ToolResult {
  const currency = currencyOrError(input.currency)
  if (typeof currency !== "string") return currency
  try {
    const result = legacyPlanner({
      wealth: input.wealth,
      generations: input.generations,
      currency,
      portfolioType: input.portfolio_type,
    })
    const last = result.generations[result.generations.length - 1]
    return ok("/legacy-planner", `After ${input.generations} generations, real value is ${Math.round(last.real_value)} ${currency}.`, { currency, ...result })
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Legacy projection failed." }
  }
}
