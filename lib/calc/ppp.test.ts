import assert from "node:assert/strict"
import test from "node:test"
import {
  DEFAULT_PPP_FROM_COUNTRY,
  DEFAULT_PPP_TO_COUNTRY,
  FEATURED_PPP_PAIRS,
  inflateAmount,
  localizeSaasPrice,
  marketConvert,
  POPULAR_PPP_COUNTRIES,
  pppConvert,
  roundSaasPrice,
  valuationVsUsdPct,
  valueForYear,
} from "./ppp"
import { WORLD_BANK_PPP, convertWithWorldBank, factorForYear } from "@/lib/ppp/dataset"
import { buildPppFaqs } from "@/lib/ppp/faqs"

test("World Bank 2025 sanity checks match official WDI values", () => {
  const india = WORLD_BANK_PPP.countries.IND
  const swiss = WORLD_BANK_PPP.countries.CHE
  const japan = WORLD_BANK_PPP.countries.JPN
  const usa = WORLD_BANK_PPP.countries.USA
  assert.ok(WORLD_BANK_PPP.metadata.countryCount >= 200)
  assert.equal(WORLD_BANK_PPP.metadata.license, "CC-BY 4.0")
  assert.ok(Math.abs((india.latest.gdpPpp ?? 0) - 19.95) < 0.05)
  assert.ok(Math.abs((india.latest.gdpPli ?? 0) - 22.6) < 0.2)
  assert.ok(Math.abs((india.latest.fx ?? 0) - 87.16) < 0.05)
  assert.ok(Math.abs((swiss.latest.gdpPpp ?? 0) - 0.93) < 0.01)
  assert.ok(Math.abs((swiss.latest.gdpPli ?? 0) - 112) < 0.2)
  assert.ok(Math.abs((japan.latest.gdpPli ?? 0) - 64.9) < 0.2)
  assert.equal(usa.latest.gdpPpp, 1)
  assert.equal(usa.latest.gdpPli, 100)
})

test("PPP conversion never invents a factor of 1 for a missing country", () => {
  assert.equal(convertWithWorldBank(100, "USA", "ZZZ", 2025, "salary"), null)
  const missing = valueForYear(undefined, 2025)
  assert.equal(missing, null)
})

test("missing years use the country's latest available published year", () => {
  const series = { "2018": 10, "2020": 12, "2022": 14 }
  const exact = valueForYear(series, 2020)
  assert.deepEqual(exact, { year: 2020, value: 12, requestedYear: 2020, usedFallbackYear: false })
  const earlier = valueForYear(series, 2021)
  assert.equal(earlier?.year, 2020)
  assert.equal(earlier?.usedFallbackYear, true)
  const latest = valueForYear(series, 2025)
  assert.equal(latest?.year, 2022)
  assert.equal(latest?.value, 14)
  const beforeStart = valueForYear(series, 1990)
  assert.equal(beforeStart?.year, 2022)
})

test("PPP defaults and featured pairs lead with United States to United Kingdom", () => {
  assert.equal(DEFAULT_PPP_FROM_COUNTRY, "USA")
  assert.equal(DEFAULT_PPP_TO_COUNTRY, "GBR")
  assert.equal(FEATURED_PPP_PAIRS[0]?.from, "USA")
  assert.equal(FEATURED_PPP_PAIRS[0]?.to, "GBR")
  assert.equal(POPULAR_PPP_COUNTRIES[0], "USA")
  assert.equal(POPULAR_PPP_COUNTRIES[1], "GBR")
  assert.ok(WORLD_BANK_PPP.countries.IND)
  assert.ok(POPULAR_PPP_COUNTRIES.includes("IND"))
})

test("PPP FAQs use United States, United Kingdom, and G7 examples", () => {
  const faqs = buildPppFaqs()
  assert.ok(faqs.length >= 6)
  for (const faq of faqs) {
    const text = `${faq.question} ${faq.answer}`
    assert.equal(/India|INR|₹|rupee/i.test(text), false, text)
  }
  assert.equal(faqs.some((faq) => /United Kingdom/.test(faq.question) || /United Kingdom/.test(faq.answer)), true)
})

test("salary and GDP modes use different World Bank factors", () => {
  const salary = convertWithWorldBank(100000, "USA", "GBR", 2025, "salary")
  const gdp = convertWithWorldBank(100000, "USA", "GBR", 2025, "gdp")
  assert.ok(salary && gdp)
  assert.notEqual(salary?.converted, gdp?.converted)
  assert.ok((salary?.converted ?? 0) > 60000 && (salary?.converted ?? 0) < 80000)
  const india = convertWithWorldBank(100000, "USA", "IND", 2025, "salary")
  assert.ok(Math.abs((india?.converted ?? 0) - 1_983_891.6) < 2)
  const swiss = factorForYear(WORLD_BANK_PPP.countries.CHE, "gdp", 2025)
  assert.ok(swiss && Math.abs(swiss.value - 0.930746) < 0.0001)
})

test("market conversion and valuation use official exchange rates", () => {
  const india = WORLD_BANK_PPP.countries.IND
  const market = marketConvert(100000, 1, india.latest.fx ?? 0)
  assert.ok(Math.abs(market - 8_715_844.8) < 2)
  const valuation = valuationVsUsdPct(india.latest.gdpPpp ?? 0, india.latest.fx ?? 0)
  assert.ok(valuation !== null && valuation < -70)
})

test("SaaS regional pricing rounds with charm, whole, and raw styles", () => {
  assert.equal(roundSaasPrice(29, "USD", "charm"), 29.99)
  assert.equal(roundSaasPrice(29.4, "USD", "whole"), 29)
  assert.equal(roundSaasPrice(29.456, "USD", "raw"), 29.46)
  assert.equal(roundSaasPrice(1234.2, "JPY", "raw"), 1234)
  assert.equal(roundSaasPrice(1234.2, "JPY", "whole"), 1234)
  const india = localizeSaasPrice(29, WORLD_BANK_PPP.countries.IND.latest.privatePpp ?? 0, "INR", "charm")
  assert.ok(india > 500 && india < 700)
  assert.equal(Number.isInteger(india) || india.toFixed(2).endsWith(".99"), true)
})

test("inflation combo uses CPI ratios before PPP conversion", () => {
  const inflated = inflateAmount(60000, 23.981484, 32.574334)
  assert.ok(inflated > 80000 && inflated < 83000)
  const converted = pppConvert(inflated, 1, WORLD_BANK_PPP.countries.GBR.latest.privatePpp ?? 0)
  assert.ok(converted > 50000 && converted < 70000)
})
