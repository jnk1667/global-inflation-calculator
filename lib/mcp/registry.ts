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
import { MCP_TOOLS } from "@/lib/mcp/tool-list"

const currency = z.enum(CURRENCY_CODES)
const amount = z.number().positive().max(MAX_AMOUNT)
const year = z.number().int().min(1800).max(2100)

type ToolServer = Parameters<typeof defineTool>[0]

const tool = (name: (typeof MCP_TOOLS)[number]["name"]) => MCP_TOOLS.find((item) => item.name === name)!

export function registerTools(server: ToolServer) {
  defineTool(
    server,
    "list_currencies",
    { ...tool("list_currencies"), inputSchema: z.object({}) },
    () => listCurrencies(),
  )

  defineTool(
    server,
    "data_freshness",
    {
      ...tool("data_freshness"),
      inputSchema: z.object({
        currency: currency.optional().describe("Omit to report every supported currency."),
      }),
    },
    (input) => dataFreshness(input.currency),
  )

  defineTool(
    server,
    "calculate_inflation",
    {
      ...tool("calculate_inflation"),
      inputSchema: z.object({
        amount: amount.describe("Amount in that currency's major units."),
        currency,
        from_year: year,
        to_year: year,
      }),
    },
    (input) => calculateInflation(input.amount, input.currency, input.from_year, input.to_year),
  )

  defineTool(
    server,
    "salary_adjustment",
    {
      ...tool("salary_adjustment"),
      inputSchema: z.object({
        salary: amount.describe("Salary in that currency's major units."),
        currency,
        from_year: year,
        to_year: year,
      }),
    },
    (input) => salaryAdjustment(input.salary, input.currency, input.from_year, input.to_year),
  )

  defineTool(
    server,
    "compare_currencies",
    {
      ...tool("compare_currencies"),
      inputSchema: z.object({
        amount,
        from_year: year,
        to_year: year,
        currencies: z
          .array(currency)
          .min(1)
          .max(MAX_CURRENCIES_PER_CALL)
          .describe(`One to ${MAX_CURRENCIES_PER_CALL} currency codes.`),
      }),
    },
    (input) => compareCurrencies(input.amount, input.from_year, input.to_year, input.currencies),
  )
}
