export const MCP_TOOLS = [
  {
    name: "list_currencies",
    title: "List currencies",
    description:
      "List the eight currencies this server can adjust (USD, GBP, EUR, CAD, AUD, CHF, JPY, NZD), with each name, symbol, and published year range. Returns that summary only, never the CPI series.",
  },
  {
    name: "data_freshness",
    title: "Data freshness",
    description:
      "Report the data-through period and official source for one currency or for all eight. Returns the period and source only, never the CPI series.",
  },
  {
    name: "calculate_inflation",
    title: "Calculate inflation",
    description:
      "Adjust one amount in one currency from from_year to to_year using the homepage CPI formula. Returns the adjusted amount, total percent, annual average percent, and a credit link to https://www.globalinflationcalculator.com/.",
  },
  {
    name: "salary_adjustment",
    title: "Salary adjustment",
    description:
      "Inflation-adjust one salary the way /salary-calculator does. Returns the CPI-equivalent salary, total percent change, and required annual raise. Credit: https://www.globalinflationcalculator.com/salary-calculator",
  },
  {
    name: "compare_currencies",
    title: "Compare currencies",
    description:
      "Adjust the same amount across the same years for up to eight chosen currencies. Returns one computed answer per currency, never the CPI series.",
  },
  {
    name: "list_regional_cities",
    title: "List regional cities",
    description:
      "List city codes for /salary-calculator/regional-cost-of-living. Returns names and currencies only, never the full cost dataset.",
  },
  {
    name: "regional_cost_of_living",
    title: "Regional cost of living",
    description:
      "Compute the salary that keeps the same purchasing power between two cities, matching /salary-calculator/regional-cost-of-living.",
  },
  {
    name: "mortgage_affordability",
    title: "Mortgage affordability",
    description:
      "Compare US median home price, income, and price-to-income for two years, matching /mortgage-calculator. Optional CPI rebase to the current year.",
  },
  {
    name: "home_affordability",
    title: "Home affordability",
    description:
      "Maximum purchase price from income, down payment, debts, and country lending rules, matching /home-affordability-calculator/inflation-adjusted.",
  },
  {
    name: "auto_loan",
    title: "Auto loan",
    description:
      "Auto-loan payment, interest, tax, and optional fuel/inflation ownership cost, matching /auto-loan-calculator.",
  },
  {
    name: "budget_calculator",
    title: "Budget calculator",
    description: "50/30/20 needs, wants, and savings split, matching /budget-calculator.",
  },
  {
    name: "emergency_fund",
    title: "Emergency fund",
    description: "Emergency-fund target, gap, months to goal, and 5-year inflation-adjusted target, matching /emergency-fund-calculator.",
  },
  {
    name: "retirement_calculator",
    title: "Retirement calculator",
    description: "Retirement nest egg, 4% rule income, inflation-adjusted income, and recommended contribution, matching /retirement-calculator.",
  },
  {
    name: "roi_calculator",
    title: "ROI calculator",
    description: "Nominal, real, after-tax, and Treasury-relative ROI, matching /roi-calculator.",
  },
  {
    name: "compound_interest",
    title: "Compound interest",
    description: "Nominal and inflation-adjusted future value with monthly contributions, matching /global-compound-interest.",
  },
  {
    name: "net_worth",
    title: "Net worth",
    description: "Net worth, debt ratio, percentile, and inflation erosion, matching /global-net-worth-calculator.",
  },
  {
    name: "investment_race",
    title: "Investment race",
    description:
      "Final value, total return, and CAGR for S&P 500, gold, Bitcoin, housing, bonds, and savings, matching /investment-race-calculator. Summary only, never the yearly path.",
  },
  {
    name: "deflation_asset",
    title: "Deflation asset",
    description:
      "Units, final value, CAGR, and 3% inflation-adjusted value for bitcoin, ethereum, gold, silver, oil, or platinum using the static table on /deflation-calculator, or user-supplied start and end prices. No live network calls.",
  },
  {
    name: "ppp_calculator",
    title: "PPP calculator",
    description:
      "World Bank PPP conversion for 200+ economies, matching /ppp-calculator. Featured example pair is USA to GBR. Supports salary (household PPP) and GDP modes, price level index, market FX valuation, batch country comparison, SaaS regional pricing, and historical lookup. Returns canonical deep links and CC-BY 4.0 attribution. No live network calls.",
  },
  {
    name: "education_inflation",
    title: "Education inflation",
    description: "Tuition change versus education CPI and general CPI, matching /education-inflation-calculator.",
  },
  {
    name: "energy_inflation",
    title: "Energy inflation",
    description: "Energy CPI versus general CPI and a bill time-machine result, matching /energy-inflation-calculator.",
  },
  {
    name: "insurance_inflation",
    title: "Insurance inflation",
    description: "Projected health-insurance premium with age, family, plan, and region multipliers, matching /insurance-inflation-calculator.",
  },
  {
    name: "student_loan",
    title: "Student loan",
    description: "Standard amortizing student-loan payment and optional 3% real-burden total, matching /student-loan-calculator.",
  },
  {
    name: "list_subscriptions",
    title: "List subscriptions",
    description: "List subscription service ids and tiers for one currency. Metadata only.",
  },
  {
    name: "subscription_inflation",
    title: "Subscription inflation",
    description: "Subscription price versus CPI baseline, matching /subscription-inflation-calculator. Returns start/end prices and excess cost, never the full price history.",
  },
  {
    name: "lifestyle_inflation",
    title: "Lifestyle inflation",
    description: "Personal spending growth split into official category inflation and lifestyle creep, matching /lifestyle-inflation-calculator.",
  },
  {
    name: "dateflation",
    title: "Dateflation",
    description: "Date-cost inflation versus restaurant CPI, matching /dateflation-calculator.",
  },
  {
    name: "shrinkflation",
    title: "Shrinkflation",
    description: "Unit-price inflation from package size and price changes, matching /shrinkflation-calculator.",
  },
  {
    name: "skimpflation",
    title: "Skimpflation",
    description: "Quality-adjusted inflation, matching /skimpflation-calculator.",
  },
  {
    name: "sneakflation",
    title: "Sneakflation",
    description: "Annual and multi-year cost of hidden fees, matching /sneakflation-calculator.",
  },
  {
    name: "chart_summary",
    title: "Chart summary",
    description:
      "Summary stats from /charts: CPI, PCE, core PCE, healthcare, energy, wages, assets, and education. Totals and averages only, never the raw yearly series.",
  },
  {
    name: "legacy_planner",
    title: "Legacy planner",
    description: "Multi-generation inheritance projection with inflation and healthcare erosion, matching /legacy-planner.",
  },
] as const
