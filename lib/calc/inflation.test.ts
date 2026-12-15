import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"
import { computeInflationAdjustment, simulateInflationMeasures } from "./inflation"
import { regionalSalaryEquivalent } from "./regional"
import { adjustSalary } from "./salary"

const usd = JSON.parse(
  readFileSync(new URL("../../public/data/usd-inflation.json", import.meta.url), "utf8"),
) as { data: Record<string, number> }

test("$100 in 2000 USD equals $195.15 at the November 2026 index", () => {
  const result = computeInflationAdjustment(100, usd.data["2000"], usd.data["2026"], 2000, 2026)
  assert.equal(result.adjustedAmount.toFixed(2), "195.15")
  assert.equal(result.totalInflation.toFixed(1), "95.1")
  assert.equal(result.annualRate.toFixed(2), "2.60")
})

test("salary adjustment uses the same CPI ratio as the homepage", () => {
  const inflation = computeInflationAdjustment(50000, usd.data["2000"], usd.data["2026"], 2000, 2026)
  const salary = adjustSalary({
    salary: 50000,
    startIndex: usd.data["2000"],
    endIndex: usd.data["2026"],
    fromYear: 2000,
    toYear: 2026,
    currency: "USD",
  })
  assert.equal(salary.adjustedSalary.toFixed(2), inflation.adjustedAmount.toFixed(2))
  assert.equal(salary.purchasingPowerLoss.toFixed(1), inflation.totalInflation.toFixed(1))
  assert.equal(salary.requiredAnnualGrowthRate.toFixed(2), inflation.annualRate.toFixed(2))
})

test("simulated homepage measures keep the published weights", () => {
  const simulated = simulateInflationMeasures(200, 100)
  assert.equal(simulated.measures[0].adjustedAmount, 200)
  assert.equal(simulated.measures[1].adjustedAmount, 196)
  assert.equal(simulated.consensus.adjustedAmount, simulated.measures.reduce((sum, measure) => sum + measure.adjustedAmount * measure.weight, 0))
})

test("regional salary equivalent converts across currencies", () => {
  const result = regionalSalaryEquivalent(
    { currency: "GBP", overall: 100, housingPercent: 40, utilities: 100, transport: 50 },
    { currency: "USD", overall: 110, housingPercent: 50, utilities: 120, transport: 40 },
    1000,
    { GBP: 1.27, USD: 1 },
  )
  assert.equal(result.adjustedSalary, 1000 * 1.27 * 1.1)
  assert.equal(result.overallDiff, 10)
})
