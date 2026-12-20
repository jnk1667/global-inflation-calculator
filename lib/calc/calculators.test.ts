import assert from "node:assert/strict"
import test from "node:test"
import {
  autoLoan,
  budget503020,
  compoundInterest,
  deflationAsset,
  emergencyFund,
  homeAffordability,
  investmentRaceResult,
  legacyPlanner,
  pppConvert,
  regionalCostOfLivingEquivalent,
  retirementProjection,
  roiMetrics,
  studentLoan,
  unitPriceInflation,
} from "./calculators"
import { loanPayment } from "./finance"

test("regional COL uses the page FX convention of dividing into USD", () => {
  const current = {
    code: "a",
    name: "A",
    country: "US",
    currency: "USD",
    metrics: { housing_rent_monthly: 1, housing_cost_percent: 30, utilities_monthly: 1, food_monthly: 1, transportation_monthly: 1, overall_cost_index: 100 },
  }
  const target = {
    code: "b",
    name: "B",
    country: "US",
    currency: "USD",
    metrics: { housing_rent_monthly: 1, housing_cost_percent: 40, utilities_monthly: 1, food_monthly: 1, transportation_monthly: 1, overall_cost_index: 120 },
  }
  const result = regionalCostOfLivingEquivalent(100000, "USD", current, target)
  assert.equal(result.equivalent_salary, 120000)
})

test("budget, emergency fund, student loan, and unit-price math match the page formulas", () => {
  const budget = budget503020(1200, "biweekly")
  assert.equal(budget.monthly_income, 1200 / 26)
  assert.equal(emergencyFund({ monthlyExpenses: 2000, currentSavings: 1000, monthlySavingsCapacity: 250, monthsOfCoverage: 3, currency: "USD" }).target_amount, 6000)
  const payment = loanPayment(10000, 6, 60)
  assert.equal(Number(studentLoan(10000, 6, 5).monthly_payment.toFixed(2)), Number(payment.toFixed(2)))
  const shrink = unitPriceInflation(4, 16, 4, 12, 4, 10)
  assert.equal(Number(shrink.effective_inflation_percent.toFixed(1)), 33.3)
})

test("home affordability, auto loan, retirement, ROI, compound, PPP, race, deflation, and legacy return finite answers", () => {
  const home = homeAffordability({ currency: "USD", annualIncome: 80000, downPayment: 20000, monthlyDebts: 300, interestRate: 6.9, cpi2000: 100, cpiNow: 180 })
  assert.equal(home.max_purchase_price > 0, true)
  const loan = autoLoan({
    vehiclePrice: 20000,
    downPayment: 2000,
    interestRate: 5,
    loanTermMonths: 48,
    salesTax: 5,
    otherFees: 0,
    tradeInValue: 0,
    amountOwed: 0,
  })
  assert.equal(loan.monthly_payment > 0, true)
  const retirement = retirementProjection({
    currentAge: 40,
    retirementAge: 65,
    currentSalary: 70000,
    currentSavings: 50000,
    monthlyContribution: 600,
    employerMatchPercent: 3,
    expectedReturn: 6,
    inflationRate: 3,
    desiredIncomePercent: 80,
    currency: "USD",
  })
  assert.equal(retirement.future_value > 50000, true)
  const roi = roiMetrics({ initial: 1000, final: 1500, years: 5, inflationRate: 2, taxRate: 10, treasuryRate: 4 })
  assert.equal(roi.roi_percent, 50)
  const compound = compoundInterest({ principal: 1000, monthlyContribution: 0, annualReturn: 0, years: 10, inflationRate: 0 })
  assert.equal(compound.nominal_final_value, 1000)
  assert.equal(pppConvert(100, 1, 0.7), 70)
  const race = investmentRaceResult(1000, 2020, 2022, false, { cash: { startYear: 2020, returns: { 2021: 10, 2022: 10 } } }, { 2021: 2, 2022: 2 })
  assert.equal(race.results[0].final_value, 1210)
  const gold = deflationAsset({ amount: 250, asset: "gold", startYear: 2000, endYear: 2010 })
  assert.equal(gold.start_price, 250)
  assert.equal(gold.end_price, 1225)
  const legacy = legacyPlanner({ wealth: 100000, generations: 1, currency: "USD", portfolioType: "bonds" })
  assert.equal(legacy.generations.length, 1)
})
