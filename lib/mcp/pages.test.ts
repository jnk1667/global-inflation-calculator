import assert from "node:assert/strict"
import test from "node:test"
import {
  autoLoanTool,
  budgetTool,
  chartSummaryTool,
  compoundInterestTool,
  dateflationTool,
  deflationTool,
  educationTool,
  emergencyFundTool,
  energyTool,
  homeAffordabilityTool,
  insuranceTool,
  investmentRaceTool,
  legacyPlannerTool,
  lifestyleTool,
  listRegionalCities,
  listSubscriptions,
  mortgageAffordability,
  netWorthTool,
  pppTool,
  regionalCostOfLiving,
  retirementTool,
  roiTool,
  shrinkflationTool,
  skimpflationTool,
  sneakflationTool,
  studentLoanTool,
  subscriptionTool,
} from "./pages"

const SITE = "https://www.globalinflationcalculator.com"

function okResult(result: { error: string } | { text: string; data: Record<string, unknown> }, path: string) {
  assert.equal("error" in result, false, "error" in result ? result.error : "")
  if ("error" in result) throw new Error(result.error)
  assert.equal(result.data.url, `${SITE}${path}`)
  assert.equal(typeof result.data.attribution, "string")
  assert.equal(String(result.data.attribution).includes(`${SITE}${path}`), true)
  const payload = JSON.stringify(result.data)
  assert.equal(payload.includes("priceHistory"), false)
  assert.equal(payload.includes('"indexes"'), false)
  assert.equal(payload.includes('"monthly"'), false)
  return result
}

test("regional cost of living matches the city-page salary equivalent", () => {
  const cities = okResult(listRegionalCities(), "/salary-calculator/regional-cost-of-living")
  assert.equal((cities.data.cities as unknown[]).length > 10, true)
  const result = okResult(
    regionalCostOfLiving({
      salary: 80000,
      salary_currency: "USD",
      current_city: "newyork-ny",
      target_city: "london-uk",
    }),
    "/salary-calculator/regional-cost-of-living",
  )
  assert.equal(typeof result.data.equivalent_salary, "number")
  assert.equal((result.data.equivalent_salary as number) > 0, true)
})

test("mortgage and home affordability return computed bands and purchase prices", () => {
  const mortgage = okResult(mortgageAffordability(2026, 2000, true), "/mortgage-calculator")
  assert.equal(typeof (mortgage.data.current as { price_to_income_ratio: number }).price_to_income_ratio, "number")
  const home = okResult(
    homeAffordabilityTool({ currency: "USD", annual_income: 90000, down_payment: 20000, monthly_debts: 400 }),
    "/home-affordability-calculator/inflation-adjusted",
  )
  assert.equal((home.data.max_purchase_price as number) > 0, true)
})

test("loan, budget, emergency, retirement, ROI, compound, and net worth tools compute answers", () => {
  const loan = okResult(
    autoLoanTool({
      vehicle_price: 32000,
      down_payment: 4000,
      interest_rate: 6.5,
      loan_term_months: 60,
      sales_tax: 7,
      other_fees: 500,
      trade_in_value: 3000,
      amount_owed: 1000,
      inflation_rate: 3,
      miles_per_year: 12000,
      mpg: 28,
      gas_price: 3.5,
    }),
    "/auto-loan-calculator",
  )
  assert.equal((loan.data.monthly_payment as number) > 0, true)

  const budget = okResult(budgetTool(6000, "monthly"), "/budget-calculator")
  assert.equal(budget.data.monthly_needs, 3000)
  assert.equal(budget.data.monthly_wants, 1800)
  assert.equal(budget.data.monthly_savings, 1200)

  const emergency = okResult(
    emergencyFundTool({
      monthly_expenses: 4000,
      current_savings: 2000,
      monthly_savings_capacity: 500,
      months_of_coverage: 6,
      currency: "USD",
    }),
    "/emergency-fund-calculator",
  )
  assert.equal(emergency.data.target_amount, 24000)

  const retirement = okResult(
    retirementTool({
      current_age: 35,
      retirement_age: 65,
      current_salary: 85000,
      current_savings: 40000,
      monthly_contribution: 800,
      employer_match_percent: 4,
      expected_return: 7,
      desired_income_percent: 80,
      currency: "USD",
    }),
    "/retirement-calculator",
  )
  assert.equal((retirement.data.future_value as number) > 40000, true)

  const roi = okResult(
    roiTool({
      initial: 10000,
      final: 18000,
      years: 8,
      inflation_rate: 3,
      tax_rate: 15,
      treasury_benchmark: "treasury_10y",
    }),
    "/roi-calculator",
  )
  assert.equal(roi.data.roi_percent, 80)

  const compound = okResult(
    compoundInterestTool({
      principal: 10000,
      monthly_contribution: 200,
      annual_return: 7,
      years: 20,
      inflation_rate: 3,
      currency: "USD",
    }),
    "/global-compound-interest",
  )
  assert.equal((compound.data.nominal_final_value as number) > (compound.data.real_final_value as number), true)
  assert.equal("yearly" in compound.data, false)

  const worth = okResult(
    netWorthTool({
      total_assets: 250000,
      total_liabilities: 80000,
      currency: "USD",
      annual_growth_rate: 5,
      projection_years: 10,
    }),
    "/global-net-worth-calculator",
  )
  assert.equal(worth.data.net_worth, 170000)
})

test("investment race and deflation return summaries, including user-supplied prices", () => {
  const race = okResult(
    investmentRaceTool({
      currency: "USD",
      start_year: 2010,
      end_year: 2024,
      initial_amount: 10000,
      inflation_adjusted: true,
    }),
    "/investment-race-calculator",
  )
  const results = race.data.results as { asset: string; final_value: number }[]
  assert.equal(results.length, 6)
  assert.equal("path" in race.data, false)
  assert.equal(JSON.stringify(race.data).includes("2011"), false)

  const gold = okResult(
    deflationTool({ amount: 1000, asset: "gold", start_year: 2000, end_year: 2020 }),
    "/deflation-calculator",
  )
  assert.equal(gold.data.price_source, "static-page-table")
  assert.equal((gold.data.final_value as number) > 1000, true)

  const custom = okResult(
    deflationTool({
      amount: 1000,
      asset: "bitcoin",
      start_year: 2015,
      end_year: 2020,
      start_price: 250,
      end_price: 10000,
    }),
    "/deflation-calculator",
  )
  assert.equal(custom.data.price_source, "user-supplied")
  assert.equal(custom.data.final_value, 40000)
})

test("PPP, education, energy, insurance, student loan, and subscriptions compute answers", () => {
  const ppp = okResult(pppTool({ amount: 100, from_country: "USA", to_country: "GBR", year: 2024, mode: "gdp" }), "/ppp-calculator")
  assert.equal((ppp.data.converted_amount as number) > 0, true)
  assert.equal((ppp.data.converted_amount as number) < 100, true)
  assert.equal(String(ppp.data.deep_link).includes("from=USA"), true)
  assert.equal(String(ppp.data.license), "CC-BY 4.0")
  const uk = okResult(pppTool({ amount: 100000, from_country: "USA", to_country: "GBR", year: 2025, mode: "salary" }), "/ppp-calculator")
  assert.equal((uk.data.converted_amount as number) > 60000, true)
  assert.equal((uk.data.converted_amount as number) < 80000, true)
  assert.equal(String(uk.data.deep_link).includes("to=GBR"), true)
  const india = okResult(pppTool({ amount: 100000, from_country: "USA", to_country: "IND", year: 2025, mode: "salary" }), "/ppp-calculator")
  assert.equal((india.data.converted_amount as number) > 1_500_000, true)
  const swiss = okResult(pppTool({ amount: 100, from_country: "USA", to_country: "CHE", year: 2025, mode: "gdp" }), "/ppp-calculator")
  assert.equal((swiss.data.converted_amount as number) > 80, true)
  const batch = okResult(
    pppTool({ amount: 100, from_country: "USA", to_countries: ["GBR", "CHE", "IND"], year: 2025, mode: "salary", action: "compare" }),
    "/ppp-calculator",
  )
  assert.equal((batch.data.results as unknown[]).length, 3)
  const saas = okResult(pppTool({ from_country: "USA", action: "saas_pricing", base_price: 29, rounding: "charm", year: 2025 }), "/ppp-calculator")
  assert.equal((saas.data.country_count as number) > 150, true)

  const education = okResult(
    educationTool({ currency: "USD", old_tuition: 10000, new_tuition: 18000, from_year: 2010, to_year: 2024 }),
    "/education-inflation-calculator",
  )
  assert.equal(education.data.total_percent, 80)

  const energy = okResult(
    energyTool({ currency: "USD", from_year: 2010, to_year: 2024, monthly_bill: 150 }),
    "/energy-inflation-calculator",
  )
  assert.equal((energy.data.adjusted_bill as number) > 0, true)

  const insurance = okResult(
    insuranceTool({
      currency: "USD",
      current_premium: 400,
      current_age: 35,
      years_to_project: 10,
      family_size: "individual",
      plan_type: "silver",
      region: "California",
    }),
    "/insurance-inflation-calculator",
  )
  assert.equal((insurance.data.projected_premium as number) > 400, true)

  const student = okResult(studentLoanTool(30000, 5.5, 10, true), "/student-loan-calculator")
  assert.equal((student.data.monthly_payment as number) > 0, true)
  assert.equal(typeof student.data.inflation_adjusted_total, "number")

  const listed = okResult(listSubscriptions("USD"), "/subscription-inflation-calculator")
  assert.equal((listed.data.services as unknown[]).length > 0, true)
  const creep = okResult(
    subscriptionTool({
      currency: "USD",
      service_id: "netflix",
      tier_id: "standard",
      start_year: 2015,
      end_year: 2025,
      project_years: 5,
    }),
    "/subscription-inflation-calculator",
  )
  assert.equal(creep.data.start_price, 9.99)
  assert.equal(creep.data.current_price, 17.99)
})

test("lifestyle, dateflation, shrinkflation, skimpflation, sneakflation, charts, and legacy planner compute answers", () => {
  const lifestyle = okResult(
    lifestyleTool({
      currency: "USD",
      years: 5,
      income_then: 60000,
      income_now: 72000,
      categories: [
        { key: "housing", then_amount: 1500, now_amount: 1900 },
        { key: "dining", then_amount: 300, now_amount: 450 },
      ],
    }),
    "/lifestyle-inflation-calculator",
  )
  assert.equal((lifestyle.data.personal_inflation_rate as number) > 0, true)

  const dates = okResult(
    dateflationTool({ currency: "USD", old_cost: 40, current_cost: 85, old_year: 2015, dates_per_month: 4 }),
    "/dateflation-calculator",
  )
  assert.equal((dates.data.dateflation_percent as number) > 0, true)

  const shrink = okResult(
    shrinkflationTool({
      currency: "USD",
      old_price: 3.5,
      old_weight: 16,
      new_price: 3.5,
      new_weight: 12,
      old_year: 2018,
      new_year: 2024,
      purchases_per_year: 24,
    }),
    "/shrinkflation-calculator",
  )
  assert.equal((shrink.data.effective_inflation_percent as number) > 30, true)

  const skimp = okResult(
    skimpflationTool({
      currency: "GBP",
      old_price: 20,
      old_quality: 10,
      new_price: 20,
      new_quality: 8,
      old_year: 2018,
      new_year: 2024,
      purchases_per_year: 12,
    }),
    "/skimpflation-calculator",
  )
  assert.equal(Math.round(skimp.data.quality_degradation_percent as number), 20)

  const sneak = okResult(
    sneakflationTool({
      currency: "USD",
      fees: [{ old_amount: 0, new_amount: 2.5, frequency: "monthly", start_year: 2022 }],
    }),
    "/sneakflation-calculator",
  )
  assert.equal(sneak.data.total_annual_extra, 30)

  const charts = okResult(chartSummaryTool(2000, 2024, "USD"), "/charts")
  assert.equal(typeof (charts.data.pce as { total_percent: number }).total_percent, "number")
  assert.equal(typeof (charts.data.core_pce as { total_percent: number }).total_percent, "number")
  assert.equal(typeof (charts.data.healthcare as { average_healthcare_inflation: number }).average_healthcare_inflation, "number")
  assert.equal(typeof (charts.data.energy as { energyCPIChange: string }).energyCPIChange, "string")
  assert.equal(typeof (charts.data.wages as { start_real_wage: number }).start_real_wage, "number")
  assert.equal(Array.isArray((charts.data as { data?: unknown }).data), false)

  const legacy = okResult(
    legacyPlannerTool({ wealth: 1000000, generations: 3, currency: "USD", portfolio_type: "mixed" }),
    "/legacy-planner",
  )
  const generations = legacy.data.generations as { real_value: number }[]
  assert.equal(generations.length, 3)
  assert.equal(generations[2].real_value > 0, true)
})

test("page tools reject unknown cities, years, and services", () => {
  const city = regionalCostOfLiving({
    salary: 50000,
    salary_currency: "USD",
    current_city: "nowhere",
    target_city: "london-uk",
  })
  assert.equal("error" in city, true)
  const mortgage = mortgageAffordability(1800, 2026, false)
  assert.equal("error" in mortgage, true)
  const subscription = subscriptionTool({
    currency: "USD",
    service_id: "not-a-service",
    tier_id: "standard",
    start_year: 2015,
    end_year: 2025,
    project_years: 3,
  })
  assert.equal("error" in subscription, true)
})
