import assert from "node:assert/strict"
import test from "node:test"
import { MCP_TOOLS } from "./tool-list"
import { TOOL_SCHEMAS } from "./registry"

test("every MCP tool has a matching zod schema", () => {
  const names = MCP_TOOLS.map((tool) => tool.name)
  assert.deepEqual(Object.keys(TOOL_SCHEMAS).sort(), [...names].sort())
  assert.equal(names.length, 32)
})

test("zod schemas accept valid calculator inputs and reject invalid ones", () => {
  assert.equal(TOOL_SCHEMAS.calculate_inflation.safeParse({ amount: 100, currency: "USD", from_year: 2000, to_year: 2026 }).success, true)
  assert.equal(TOOL_SCHEMAS.calculate_inflation.safeParse({ amount: -1, currency: "USD", from_year: 2000, to_year: 2026 }).success, false)
  assert.equal(TOOL_SCHEMAS.salary_adjustment.safeParse({ salary: 50000, currency: "GBP", from_year: 2010, to_year: 2024 }).success, true)
  assert.equal(TOOL_SCHEMAS.compare_currencies.safeParse({ amount: 100, from_year: 2010, to_year: 2020, currencies: ["USD", "EUR"] }).success, true)
  assert.equal(TOOL_SCHEMAS.compare_currencies.safeParse({ amount: 100, from_year: 2010, to_year: 2020, currencies: [] }).success, false)
  assert.equal(
    TOOL_SCHEMAS.regional_cost_of_living.safeParse({
      salary: 80000,
      salary_currency: "USD",
      current_city: "newyork-ny",
      target_city: "london-uk",
    }).success,
    true,
  )
  assert.equal(TOOL_SCHEMAS.mortgage_affordability.safeParse({ current_year: 2026, compare_year: 2000 }).success, true)
  assert.equal(
    TOOL_SCHEMAS.home_affordability.safeParse({ currency: "USD", annual_income: 90000, down_payment: 10000, monthly_debts: 200 }).success,
    true,
  )
  assert.equal(
    TOOL_SCHEMAS.auto_loan.safeParse({
      vehicle_price: 25000,
      down_payment: 2000,
      interest_rate: 5,
      loan_term_months: 60,
      sales_tax: 6,
      other_fees: 200,
      trade_in_value: 0,
      amount_owed: 0,
    }).success,
    true,
  )
  assert.equal(TOOL_SCHEMAS.auto_loan.safeParse({ vehicle_price: 25000, loan_term_months: 6 }).success, false)
  assert.equal(TOOL_SCHEMAS.budget_calculator.safeParse({ income: 5000, frequency: "monthly" }).success, true)
  assert.equal(TOOL_SCHEMAS.budget_calculator.safeParse({ income: 5000, frequency: "daily" }).success, false)
  assert.equal(
    TOOL_SCHEMAS.emergency_fund.safeParse({
      monthly_expenses: 3000,
      current_savings: 1000,
      monthly_savings_capacity: 200,
      months_of_coverage: 6,
      currency: "CAD",
    }).success,
    true,
  )
  assert.equal(
    TOOL_SCHEMAS.retirement_calculator.safeParse({
      current_age: 30,
      retirement_age: 65,
      current_salary: 70000,
      current_savings: 10000,
      monthly_contribution: 500,
      employer_match_percent: 3,
      expected_return: 6,
      desired_income_percent: 70,
      currency: "USD",
    }).success,
    true,
  )
  assert.equal(
    TOOL_SCHEMAS.roi_calculator.safeParse({
      initial: 1000,
      final: 1500,
      years: 5,
      inflation_rate: 2,
      tax_rate: 10,
      treasury_benchmark: "treasury_10y",
    }).success,
    true,
  )
  assert.equal(
    TOOL_SCHEMAS.compound_interest.safeParse({
      principal: 1000,
      monthly_contribution: 50,
      annual_return: 5,
      years: 10,
      currency: "EUR",
    }).success,
    true,
  )
  assert.equal(
    TOOL_SCHEMAS.net_worth.safeParse({
      total_assets: 100000,
      total_liabilities: 20000,
      currency: "USD",
      annual_growth_rate: 4,
      projection_years: 10,
    }).success,
    true,
  )
  assert.equal(
    TOOL_SCHEMAS.investment_race.safeParse({
      currency: "USD",
      start_year: 2010,
      end_year: 2020,
      initial_amount: 10000,
      inflation_adjusted: false,
    }).success,
    true,
  )
  assert.equal(TOOL_SCHEMAS.deflation_asset.safeParse({ amount: 100, asset: "gold", start_year: 2000, end_year: 2020 }).success, true)
  assert.equal(TOOL_SCHEMAS.deflation_asset.safeParse({ amount: 100, asset: "dogecoin", start_year: 2000, end_year: 2020 }).success, false)
  assert.equal(TOOL_SCHEMAS.ppp_calculator.safeParse({ amount: 50, from_country: "USA", to_country: "JPN", year: 2022 }).success, true)
  assert.equal(TOOL_SCHEMAS.ppp_calculator.safeParse({ from_country: "USA", to_country: "GBR", mode: "salary" }).success, true)
  assert.equal(TOOL_SCHEMAS.ppp_calculator.safeParse({ from_country: "USA", to_country: "IND", mode: "salary" }).success, true)
  assert.equal(TOOL_SCHEMAS.ppp_calculator.safeParse({ from_country: "USA", action: "saas_pricing", base_price: 29 }).success, true)
  assert.equal(
    TOOL_SCHEMAS.education_inflation.safeParse({
      currency: "AUD",
      old_tuition: 8000,
      new_tuition: 12000,
      from_year: 2010,
      to_year: 2024,
    }).success,
    true,
  )
  assert.equal(TOOL_SCHEMAS.energy_inflation.safeParse({ currency: "USD", from_year: 2010, to_year: 2024, monthly_bill: 120 }).success, true)
  assert.equal(
    TOOL_SCHEMAS.insurance_inflation.safeParse({
      currency: "USD",
      current_premium: 350,
      current_age: 40,
      years_to_project: 8,
      family_size: "couple",
      plan_type: "gold",
      region: "Texas",
    }).success,
    true,
  )
  assert.equal(TOOL_SCHEMAS.student_loan.safeParse({ principal: 20000, annual_rate: 4.5, term_years: 10 }).success, true)
  assert.equal(TOOL_SCHEMAS.list_subscriptions.safeParse({ currency: "USD" }).success, true)
  assert.equal(
    TOOL_SCHEMAS.subscription_inflation.safeParse({
      currency: "USD",
      service_id: "netflix",
      tier_id: "standard",
      start_year: 2015,
      end_year: 2025,
      project_years: 5,
    }).success,
    true,
  )
  assert.equal(
    TOOL_SCHEMAS.lifestyle_inflation.safeParse({
      currency: "USD",
      years: 4,
      income_then: 50000,
      income_now: 60000,
      categories: [{ key: "housing", then_amount: 1200, now_amount: 1500 }],
    }).success,
    true,
  )
  assert.equal(
    TOOL_SCHEMAS.dateflation.safeParse({ currency: "USD", old_cost: 30, current_cost: 70, old_year: 2012, dates_per_month: 3 }).success,
    true,
  )
  assert.equal(TOOL_SCHEMAS.dateflation.safeParse({ currency: "EUR", old_cost: 30, current_cost: 70, old_year: 2012, dates_per_month: 3 }).success, false)
  assert.equal(
    TOOL_SCHEMAS.shrinkflation.safeParse({
      currency: "USD",
      old_price: 4,
      old_weight: 16,
      new_price: 4,
      new_weight: 12,
      old_year: 2018,
      new_year: 2024,
      purchases_per_year: 12,
    }).success,
    true,
  )
  assert.equal(
    TOOL_SCHEMAS.skimpflation.safeParse({
      currency: "USD",
      old_price: 10,
      old_quality: 8,
      new_price: 10,
      new_quality: 6,
      old_year: 2018,
      new_year: 2024,
      purchases_per_year: 10,
    }).success,
    true,
  )
  assert.equal(
    TOOL_SCHEMAS.sneakflation.safeParse({
      currency: "USD",
      fees: [{ old_amount: 0, new_amount: 1, frequency: "monthly", start_year: 2020 }],
    }).success,
    true,
  )
  assert.equal(TOOL_SCHEMAS.chart_summary.safeParse({ from_year: 2000, to_year: 2024, currency: "USD" }).success, true)
  assert.equal(
    TOOL_SCHEMAS.legacy_planner.safeParse({ wealth: 500000, generations: 2, currency: "USD", portfolio_type: "stocks" }).success,
    true,
  )
  assert.equal(TOOL_SCHEMAS.legacy_planner.safeParse({ wealth: 500000, generations: 9, currency: "USD", portfolio_type: "stocks" }).success, false)
})
