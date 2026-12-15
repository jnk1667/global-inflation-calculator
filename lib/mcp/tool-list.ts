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
      "Adjust one amount in one currency from from_year to to_year. Returns the adjusted amount, total percent, annual average percent, and the data-through note. One computed answer only, never the CPI series.",
  },
  {
    name: "salary_adjustment",
    title: "Salary adjustment",
    description:
      "Inflation-adjust one salary the way the salary calculator does: the CPI-equivalent salary in to_year, the total percent change, and the average annual raise needed to keep purchasing power. One computed answer only, never the CPI series.",
  },
  {
    name: "compare_currencies",
    title: "Compare currencies",
    description:
      "Adjust the same amount across the same years for up to eight chosen currencies. Returns one computed answer per currency, never the CPI series.",
  },
] as const
