import assert from "node:assert/strict"
import test from "node:test"
import { calculateInflation, compareCurrencies, listCurrencies, salaryAdjustment } from "./answers"

test("calculate_inflation matches the homepage for $100 USD from 2000 to 2026", () => {
  const result = calculateInflation(100, "USD", 2000, 2026)
  assert.equal("error" in result, false)
  if ("error" in result) return
  assert.equal(result.data.adjusted_amount, 195.15)
  assert.equal(result.data.total_percent, 95.1)
  assert.equal(result.data.annual_average_percent, 2.6)
  assert.equal(typeof result.data.attribution, "string")
  assert.equal(result.data.url, "https://www.globalinflationcalculator.com")
  assert.equal("indexes" in result.data, false)
  assert.equal(JSON.stringify(result.data).includes("34.000675"), false)
})

test("salary_adjustment uses the salary-page ratio and does not return a series", () => {
  const result = salaryAdjustment(100, "USD", 2000, 2026)
  assert.equal("error" in result, false)
  if ("error" in result) return
  assert.equal(result.data.adjusted_salary, 195.15)
  assert.equal(result.data.url, "https://www.globalinflationcalculator.com/salary-calculator")
  assert.equal(result.text.includes("https://www.globalinflationcalculator.com/salary-calculator"), true)
})

test("compare_currencies caps the currency list and returns one row each", () => {
  const tooMany = compareCurrencies(100, 2000, 2026, ["USD", "USD", "GBP"])
  assert.equal("error" in tooMany, true)
  const compared = compareCurrencies(100, 2010, 2020, ["USD", "GBP"])
  assert.equal("error" in compared, false)
  if ("error" in compared) return
  const results = compared.data.results as unknown[]
  assert.equal(results.length, 2)
})

test("list_currencies names eight currencies and no index values", () => {
  const result = listCurrencies()
  if ("error" in result) assert.fail(result.error)
  const currencies = result.data.currencies as unknown[]
  assert.equal(currencies.length, 8)
  assert.equal(JSON.stringify(result.data).includes("1913"), true)
  assert.equal(JSON.stringify(result.data).includes("1.013491"), false)
})
