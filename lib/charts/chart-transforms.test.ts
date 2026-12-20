import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"
import {
  annualLastPrice,
  annualRatesFromFactors,
  averageIndexedSeries,
  averageRate,
  dataThroughLabel,
  formatFixed,
  formatPercent,
  indexFromAnnualRates,
  latestFullYear,
  peakRate,
  pointsFromIndexArray,
  rebaseRecord,
  rebaseSeries,
  realInterestRate,
  sortedYearEntries,
  toFiniteNumber,
} from "./chart-transforms"

function readJson<T>(relativePath: string): T {
  return JSON.parse(readFileSync(new URL(`../../public/data/${relativePath}`, import.meta.url), "utf8")) as T
}

test("numeric formatters never emit NaN or Infinity", () => {
  assert.equal(toFiniteNumber("12.5"), 12.5)
  assert.equal(toFiniteNumber("nope"), null)
  assert.equal(toFiniteNumber(Number.POSITIVE_INFINITY), null)
  assert.equal(formatFixed(Number.NaN, 1), "N/A")
  assert.equal(formatFixed(undefined, 2), "N/A")
  assert.equal(formatPercent(Number.NEGATIVE_INFINITY, 1), "N/A")
  assert.equal(formatFixed(3.14159, 2), "3.14")
})

test("annual rates from USD factors stay finite and match published 2025 CPI change", () => {
  const usd = readJson<{ data: Record<string, number> }>("usd-inflation.json")
  const rates = annualRatesFromFactors(usd.data)
  assert.ok(rates.length > 100)
  assert.equal(rates.every((row) => Number.isFinite(row.rate)), true)
  const y2025 = rates.find((row) => row.year === 2025)
  assert.ok(y2025)
  assert.equal(y2025.rate.toFixed(2), "2.63")
})

test("rebasing a 2015=100 food index to 2000=100 is comparable across bases", () => {
  const faostat = readJson<{
    data: { USA: { foodCpiIndex: Record<string, number>; generalCpiIndex: Record<string, number> } }
  }>("faostat-food-cpi.json")
  const food = rebaseRecord(faostat.data.USA.foodCpiIndex, 2000)
  const general = rebaseRecord(faostat.data.USA.generalCpiIndex, 2000)
  assert.equal(food[2000], 100)
  assert.equal(general[2000], 100)
  assert.ok(food[2025] > 100)
  assert.equal(Number.isFinite(food[2026]), true)
})

test("healthcare annual rates reconstruct a 2000=100 index without gaps exploding", () => {
  const healthcare = readJson<{ data: Array<{ year: number; healthcareInflation: number }> }>(
    "healthcare-inflation.json",
  )
  const index = indexFromAnnualRates(
    healthcare.data.map((row) => ({ year: row.year, rate: row.healthcareInflation })),
    2000,
  )
  assert.equal(index[2000], 100)
  assert.ok(index[2025] > 150)
  assert.equal(Object.values(index).every((value) => Number.isFinite(value)), true)
})

test("dining-out USD index rebases cleanly from its native 1982-84 base", () => {
  const dining = readJson<{ diningIndex: { USD: { data: Array<{ year: number; index: number }> } } }>(
    "dining-out-inflation.json",
  )
  const points = pointsFromIndexArray(dining.diningIndex.USD.data)
  const rebased = rebaseSeries(points, 2000)
  assert.equal(rebased[0]?.year, 2000)
  assert.equal(rebased[0]?.value, 100)
  assert.equal(rebased.every((row) => Number.isFinite(row.value)), true)
})

test("real interest rate subtracts inflation from the 10-year yield", () => {
  assert.equal(realInterestRate(4.56, 3.7), 4.56 - 3.7)
  assert.equal(realInterestRate("bad", 2), null)
  assert.equal(realInterestRate(4, Number.NaN), null)
})

test("summary stats skip partial years and ignore non-finite rates", () => {
  const rows = [
    { year: 2023, rate: 4.1 },
    { year: 2024, rate: 2.9 },
    { year: 2025, rate: 2.63 },
    { year: 2026, rate: 3.7 },
    { year: 2027, rate: Number.NaN },
  ]
  assert.equal(latestFullYear([2023, 2024, 2025, 2026], 2026), 2025)
  assert.deepEqual(peakRate(rows.filter((row) => Number.isFinite(row.rate))), { year: 2023, rate: 4.1 })
  assert.equal(averageRate(rows)?.toFixed(2), "3.33")
  assert.equal(dataThroughLabel(2026, "November 2026"), "Data through: 2026 (November 2026)")
})

test("subscription price history carries forward and rebases from launch", () => {
  const annual = annualLastPrice([
    { year: 2011, month: 9, price: 7.99 },
    { year: 2014, month: 5, price: 8.99 },
    { year: 2019, month: 1, price: 12.99 },
  ])
  assert.equal(annual.find((row) => row.year === 2012)?.value, 7.99)
  assert.equal(annual.find((row) => row.year === 2014)?.value, 8.99)
  const rebased = rebaseSeries(annual, 2011)
  assert.equal(rebased[0]?.value, 100)
  assert.equal(rebased.find((row) => row.year === 2019)?.value.toFixed(1), ((12.99 / 7.99) * 100).toFixed(1))
})

test("composite subscription index averages only finite rebased series", () => {
  const composite = averageIndexedSeries([
    [
      { year: 2015, value: 100 },
      { year: 2016, value: 110 },
    ],
    [
      { year: 2015, value: 100 },
      { year: 2016, value: 90 },
    ],
  ])
  assert.equal(composite.find((row) => row.year === 2016)?.value, 100)
})

test("measure files expose finite year-over-year changes for core vs headline", () => {
  const core = readJson<{ data: Record<string, { year_over_year_change: number | null }> }>(
    "measures/usd-core_cpi.json",
  )
  const headline = readJson<{ data: Record<string, { year_over_year_change: number | null }> }>(
    "measures/usd-cpi.json",
  )
  assert.equal(Number.isFinite(core.data["2025"].year_over_year_change), true)
  assert.equal(Number.isFinite(headline.data["2025"].year_over_year_change), true)
})

test("UK CPI, RPI, and CPIH share overlapping years from 1988", () => {
  const cpi = readJson<{ data: Record<string, { index_value: number }> }>("measures/gbp-cpi.json")
  const rpi = readJson<{ data: Record<string, { index_value: number }> }>("measures/gbp-rpi.json")
  const cpih = readJson<{ data: Record<string, { index_value: number }> }>("measures/gbp-cpih.json")
  const cpiRebased = rebaseRecord(
    Object.fromEntries(Object.entries(cpi.data).map(([year, row]) => [year, row.index_value])),
    1988,
  )
  const rpiRebased = rebaseRecord(
    Object.fromEntries(Object.entries(rpi.data).map(([year, row]) => [year, row.index_value])),
    1988,
  )
  const cpihRebased = rebaseRecord(
    Object.fromEntries(Object.entries(cpih.data).map(([year, row]) => [year, row.index_value])),
    1988,
  )
  assert.equal(cpiRebased[1988], 100)
  assert.equal(rpiRebased[1988], 100)
  assert.equal(cpihRebased[1988], 100)
  assert.ok(rpiRebased[2025] > cpiRebased[2025])
})

test("sorted year entries drop non-numeric keys", () => {
  const rows = sortedYearEntries({ "2000": 10, nope: 4, "2001": Number.NaN, "2002": 12 })
  assert.deepEqual(rows, [
    { year: 2000, value: 10 },
    { year: 2002, value: 12 },
  ])
})
