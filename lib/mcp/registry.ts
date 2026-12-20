import { z } from "zod"
import { MAX_AMOUNT, MAX_CURRENCIES_PER_CALL } from "@/lib/calc/inflation"
import {
  calculateInflation,
  compareCurrencies,
  dataFreshness,
  listCurrencies,
  salaryAdjustment,
} from "@/lib/mcp/answers"
import { CURRENCY_CODES } from "@/lib/mcp/currencies"
import { defineTool } from "@/lib/mcp/define-tool"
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
} from "@/lib/mcp/pages"
import { MCP_TOOLS } from "@/lib/mcp/tool-list"

const currency = z.enum(CURRENCY_CODES)
const amount = z.number().positive().max(MAX_AMOUNT)
const year = z.number().int().min(1800).max(2100)
const rate = z.number().min(0).max(100)

type ToolServer = Parameters<typeof defineTool>[0]

const tool = (name: (typeof MCP_TOOLS)[number]["name"]) => MCP_TOOLS.find((item) => item.name === name)!

export const TOOL_SCHEMAS = {
  list_currencies: z.object({}),
  data_freshness: z.object({ currency: currency.optional() }),
  calculate_inflation: z.object({ amount, currency, from_year: year, to_year: year }),
  salary_adjustment: z.object({ salary: amount, currency, from_year: year, to_year: year }),
  compare_currencies: z.object({
    amount,
    from_year: year,
    to_year: year,
    currencies: z.array(currency).min(1).max(MAX_CURRENCIES_PER_CALL),
  }),
  list_regional_cities: z.object({}),
  regional_cost_of_living: z.object({
    salary: amount,
    salary_currency: currency,
    current_city: z.string().min(1).max(80),
    target_city: z.string().min(1).max(80),
  }),
  mortgage_affordability: z.object({
    current_year: year,
    compare_year: year,
    inflation_adjusted: z.boolean().optional(),
  }),
  home_affordability: z.object({
    currency,
    annual_income: amount,
    down_payment: z.number().min(0).max(MAX_AMOUNT),
    monthly_debts: z.number().min(0).max(MAX_AMOUNT),
    interest_rate: rate.optional(),
  }),
  auto_loan: z.object({
    vehicle_price: amount,
    down_payment: z.number().min(0).max(MAX_AMOUNT),
    interest_rate: rate,
    loan_term_months: z.number().int().min(12).max(84),
    sales_tax: z.number().min(0).max(30),
    other_fees: z.number().min(0).max(MAX_AMOUNT),
    trade_in_value: z.number().min(0).max(MAX_AMOUNT),
    amount_owed: z.number().min(0).max(MAX_AMOUNT),
    inflation_rate: rate.optional(),
    miles_per_year: z.number().positive().max(100000).optional(),
    mpg: z.number().positive().max(200).optional(),
    gas_price: z.number().positive().max(50).optional(),
  }),
  budget_calculator: z.object({
    income: amount,
    frequency: z.enum(["monthly", "annual", "biweekly", "weekly"]),
  }),
  emergency_fund: z.object({
    monthly_expenses: amount,
    current_savings: z.number().min(0).max(MAX_AMOUNT),
    monthly_savings_capacity: z.number().min(0).max(MAX_AMOUNT),
    months_of_coverage: z.number().int().min(1).max(12),
    currency,
  }),
  retirement_calculator: z.object({
    current_age: z.number().int().min(18).max(80),
    retirement_age: z.number().int().min(40).max(90),
    current_salary: amount,
    current_savings: z.number().min(0).max(MAX_AMOUNT),
    monthly_contribution: z.number().min(0).max(MAX_AMOUNT),
    employer_match_percent: z.number().min(0).max(100),
    expected_return: rate,
    inflation_rate: rate.optional(),
    desired_income_percent: z.number().min(1).max(200),
    currency,
  }),
  roi_calculator: z.object({
    initial: amount,
    final: z.number().min(0).max(MAX_AMOUNT),
    years: z.number().positive().max(80),
    inflation_rate: rate,
    tax_rate: z.number().min(0).max(100),
    treasury_benchmark: z.enum(["treasury_3m", "treasury_10y", "treasury_30y"]),
  }),
  compound_interest: z.object({
    principal: amount,
    monthly_contribution: z.number().min(0).max(MAX_AMOUNT),
    annual_return: rate,
    years: z.number().int().min(1).max(80),
    inflation_rate: rate.optional(),
    currency,
  }),
  net_worth: z.object({
    total_assets: z.number().min(0).max(MAX_AMOUNT),
    total_liabilities: z.number().min(0).max(MAX_AMOUNT),
    currency,
    annual_growth_rate: rate,
    projection_years: z.number().int().min(1).max(50),
  }),
  investment_race: z.object({
    currency,
    start_year: year,
    end_year: year,
    initial_amount: amount,
    inflation_adjusted: z.boolean(),
  }),
  deflation_asset: z.object({
    amount,
    asset: z.enum(["bitcoin", "ethereum", "gold", "silver", "oil", "platinum"]),
    start_year: year,
    end_year: year,
    start_price: z.number().positive().max(MAX_AMOUNT).optional(),
    end_price: z.number().positive().max(MAX_AMOUNT).optional(),
  }),
  ppp_calculator: z.object({
    amount: amount.optional(),
    from_country: z.string().min(3).max(3).describe("ISO 3166-1 alpha-3 source country. Featured example: USA."),
    to_country: z.string().min(3).max(3).optional().describe("ISO 3166-1 alpha-3 target country. Featured example: GBR."),
    to_countries: z.array(z.string().min(3).max(3)).max(20).optional(),
    year: year.optional(),
    mode: z.enum(["salary", "gdp"]).optional(),
    action: z.enum(["convert", "compare", "saas_pricing", "historical"]).optional(),
    base_price: amount.optional(),
    rounding: z.enum(["charm", "whole", "raw"]).optional(),
  }),
  education_inflation: z.object({
    currency,
    old_tuition: amount,
    new_tuition: amount,
    from_year: year,
    to_year: year,
  }),
  energy_inflation: z.object({
    currency,
    from_year: year,
    to_year: year,
    monthly_bill: amount,
  }),
  insurance_inflation: z.object({
    currency,
    current_premium: amount,
    current_age: z.number().int().min(18).max(100),
    years_to_project: z.number().int().min(1).max(40),
    family_size: z.enum(["individual", "couple", "family_3", "family_4", "family_5plus"]),
    plan_type: z.enum(["bronze", "silver", "gold", "platinum"]),
    region: z.string().min(1).max(80),
    inflation_rate: rate.optional(),
  }),
  student_loan: z.object({
    principal: amount,
    annual_rate: rate,
    term_years: z.number().int().min(1).max(40),
    include_inflation: z.boolean().optional(),
  }),
  list_subscriptions: z.object({ currency }),
  subscription_inflation: z.object({
    currency,
    service_id: z.string().min(1).max(80),
    tier_id: z.string().min(1).max(80),
    start_year: year,
    end_year: year,
    project_years: z.number().int().min(1).max(20),
  }),
  lifestyle_inflation: z.object({
    currency,
    years: z.number().int().min(1).max(40),
    income_then: amount,
    income_now: amount,
    categories: z
      .array(
        z.object({
          key: z.enum(["housing", "transport", "dining", "clothing", "subscriptions", "travel", "healthcare", "energy", "other"]),
          then_amount: z.number().min(0).max(MAX_AMOUNT),
          now_amount: z.number().min(0).max(MAX_AMOUNT),
        }),
      )
      .min(1)
      .max(9),
  }),
  dateflation: z.object({
    currency: z.enum(["USD", "GBP", "CAD", "AUD", "JPY"]),
    old_cost: amount,
    current_cost: amount,
    old_year: year,
    dates_per_month: z.number().positive().max(31),
    grooming: z.number().min(0).max(MAX_AMOUNT).optional(),
    transport: z.number().min(0).max(MAX_AMOUNT).optional(),
    apps_annual: z.number().min(0).max(MAX_AMOUNT).optional(),
  }),
  shrinkflation: z.object({
    currency,
    old_price: amount,
    old_weight: z.number().positive().max(1_000_000),
    new_price: amount,
    new_weight: z.number().positive().max(1_000_000),
    old_year: year,
    new_year: year,
    purchases_per_year: z.number().int().min(1).max(1000),
  }),
  skimpflation: z.object({
    currency,
    old_price: amount,
    old_quality: z.number().positive().max(1_000_000),
    new_price: amount,
    new_quality: z.number().positive().max(1_000_000),
    old_year: year,
    new_year: year,
    purchases_per_year: z.number().int().min(1).max(1000),
  }),
  sneakflation: z.object({
    currency,
    fees: z
      .array(
        z.object({
          old_amount: z.number().min(0).max(MAX_AMOUNT),
          new_amount: z.number().min(0).max(MAX_AMOUNT),
          frequency: z.enum(["one_off", "weekly", "monthly", "quarterly", "annual"]),
          start_year: year,
        }),
      )
      .min(1)
      .max(40),
  }),
  chart_summary: z.object({
    from_year: year,
    to_year: year,
    currency,
  }),
  legacy_planner: z.object({
    wealth: amount,
    generations: z.number().int().min(1).max(5),
    currency,
    portfolio_type: z.enum(["stocks", "bonds", "mixed"]),
  }),
} as const

export function registerTools(server: ToolServer) {
  defineTool(server, "list_currencies", { ...tool("list_currencies"), inputSchema: TOOL_SCHEMAS.list_currencies }, () => listCurrencies())
  defineTool(server, "data_freshness", { ...tool("data_freshness"), inputSchema: TOOL_SCHEMAS.data_freshness }, (input) => dataFreshness(input.currency))
  defineTool(server, "calculate_inflation", { ...tool("calculate_inflation"), inputSchema: TOOL_SCHEMAS.calculate_inflation }, (input) =>
    calculateInflation(input.amount, input.currency, input.from_year, input.to_year),
  )
  defineTool(server, "salary_adjustment", { ...tool("salary_adjustment"), inputSchema: TOOL_SCHEMAS.salary_adjustment }, (input) =>
    salaryAdjustment(input.salary, input.currency, input.from_year, input.to_year),
  )
  defineTool(server, "compare_currencies", { ...tool("compare_currencies"), inputSchema: TOOL_SCHEMAS.compare_currencies }, (input) =>
    compareCurrencies(input.amount, input.from_year, input.to_year, input.currencies),
  )
  defineTool(server, "list_regional_cities", { ...tool("list_regional_cities"), inputSchema: TOOL_SCHEMAS.list_regional_cities }, () => listRegionalCities())
  defineTool(server, "regional_cost_of_living", { ...tool("regional_cost_of_living"), inputSchema: TOOL_SCHEMAS.regional_cost_of_living }, (input) =>
    regionalCostOfLiving(input),
  )
  defineTool(server, "mortgage_affordability", { ...tool("mortgage_affordability"), inputSchema: TOOL_SCHEMAS.mortgage_affordability }, (input) =>
    mortgageAffordability(input.current_year, input.compare_year, input.inflation_adjusted ?? false),
  )
  defineTool(server, "home_affordability", { ...tool("home_affordability"), inputSchema: TOOL_SCHEMAS.home_affordability }, (input) => homeAffordabilityTool(input))
  defineTool(server, "auto_loan", { ...tool("auto_loan"), inputSchema: TOOL_SCHEMAS.auto_loan }, (input) => autoLoanTool(input))
  defineTool(server, "budget_calculator", { ...tool("budget_calculator"), inputSchema: TOOL_SCHEMAS.budget_calculator }, (input) =>
    budgetTool(input.income, input.frequency),
  )
  defineTool(server, "emergency_fund", { ...tool("emergency_fund"), inputSchema: TOOL_SCHEMAS.emergency_fund }, (input) => emergencyFundTool(input))
  defineTool(server, "retirement_calculator", { ...tool("retirement_calculator"), inputSchema: TOOL_SCHEMAS.retirement_calculator }, (input) =>
    retirementTool(input),
  )
  defineTool(server, "roi_calculator", { ...tool("roi_calculator"), inputSchema: TOOL_SCHEMAS.roi_calculator }, (input) => roiTool(input))
  defineTool(server, "compound_interest", { ...tool("compound_interest"), inputSchema: TOOL_SCHEMAS.compound_interest }, (input) => compoundInterestTool(input))
  defineTool(server, "net_worth", { ...tool("net_worth"), inputSchema: TOOL_SCHEMAS.net_worth }, (input) => netWorthTool(input))
  defineTool(server, "investment_race", { ...tool("investment_race"), inputSchema: TOOL_SCHEMAS.investment_race }, (input) => investmentRaceTool(input))
  defineTool(server, "deflation_asset", { ...tool("deflation_asset"), inputSchema: TOOL_SCHEMAS.deflation_asset }, (input) => deflationTool(input))
  defineTool(server, "ppp_calculator", { ...tool("ppp_calculator"), inputSchema: TOOL_SCHEMAS.ppp_calculator }, (input) =>
    pppTool(input),
  )
  defineTool(server, "education_inflation", { ...tool("education_inflation"), inputSchema: TOOL_SCHEMAS.education_inflation }, (input) => educationTool(input))
  defineTool(server, "energy_inflation", { ...tool("energy_inflation"), inputSchema: TOOL_SCHEMAS.energy_inflation }, (input) => energyTool(input))
  defineTool(server, "insurance_inflation", { ...tool("insurance_inflation"), inputSchema: TOOL_SCHEMAS.insurance_inflation }, (input) => insuranceTool(input))
  defineTool(server, "student_loan", { ...tool("student_loan"), inputSchema: TOOL_SCHEMAS.student_loan }, (input) =>
    studentLoanTool(input.principal, input.annual_rate, input.term_years, input.include_inflation ?? false),
  )
  defineTool(server, "list_subscriptions", { ...tool("list_subscriptions"), inputSchema: TOOL_SCHEMAS.list_subscriptions }, (input) => listSubscriptions(input.currency))
  defineTool(server, "subscription_inflation", { ...tool("subscription_inflation"), inputSchema: TOOL_SCHEMAS.subscription_inflation }, (input) =>
    subscriptionTool(input),
  )
  defineTool(server, "lifestyle_inflation", { ...tool("lifestyle_inflation"), inputSchema: TOOL_SCHEMAS.lifestyle_inflation }, (input) => lifestyleTool(input))
  defineTool(server, "dateflation", { ...tool("dateflation"), inputSchema: TOOL_SCHEMAS.dateflation }, (input) => dateflationTool(input))
  defineTool(server, "shrinkflation", { ...tool("shrinkflation"), inputSchema: TOOL_SCHEMAS.shrinkflation }, (input) => shrinkflationTool(input))
  defineTool(server, "skimpflation", { ...tool("skimpflation"), inputSchema: TOOL_SCHEMAS.skimpflation }, (input) => skimpflationTool(input))
  defineTool(server, "sneakflation", { ...tool("sneakflation"), inputSchema: TOOL_SCHEMAS.sneakflation }, (input) => sneakflationTool(input))
  defineTool(server, "chart_summary", { ...tool("chart_summary"), inputSchema: TOOL_SCHEMAS.chart_summary }, (input) =>
    chartSummaryTool(input.from_year, input.to_year, input.currency),
  )
  defineTool(server, "legacy_planner", { ...tool("legacy_planner"), inputSchema: TOOL_SCHEMAS.legacy_planner }, (input) => legacyPlannerTool(input))
}
