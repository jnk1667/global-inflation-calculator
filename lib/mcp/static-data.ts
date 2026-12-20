import citiesFile from "../../public/data/cost-of-living/cities-complete.json"
import housingFile from "../../public/data/housing-affordability.json"
import pppFile from "../../public/data/worldbank-ppp.json"
import bigMacFile from "../../public/data/big-mac-index.json"
import energyIntl from "../../public/data/energy-prices-international.json"
import educationUsd from "../../public/data/education-inflation.json"
import educationGbp from "../../public/data/ons-uk-education-cpi.json"
import educationEur from "../../public/data/eurostat-hicp-education.json"
import educationCad from "../../public/data/canada-education-cpi.json"
import educationAud from "../../public/data/abs-education-cpi.json"
import educationChf from "../../public/data/education-cpi-international.json"
import educationJpy from "../../public/data/japan-education-cpi.json"
import educationNzd from "../../public/data/nz-education-cpi.json"
import faostat from "../../public/data/faostat-food-cpi.json"
import subscriptionFile from "../../public/data/subscription-inflation.json"
import dateflationCpi from "../../public/data/dateflation-cpi-indices.json"
import sp500File from "../../public/data/sp500-returns.json"
import bondFile from "../../public/data/bond-yields.json"
import bisFile from "../../public/data/bis-property-prices.json"
import pceFile from "../../public/data/pce-inflation.json"
import corePceFile from "../../public/data/core-pce-inflation.json"
import healthcareFile from "../../public/data/healthcare-inflation.json"
import healthcareDeep from "../../public/data/healthcare-deep-dive.json"
import energyUs from "../../public/data/energy-inflation.json"
import wagesFile from "../../public/data/wages-vs-inflation.json"
import assetFile from "../../public/data/asset-inflation.json"
import insuranceUs from "../../public/data/insurance-calculator.json"
import { seriesFor } from "@/lib/mcp/catalog"
import { type CurrencyCode } from "@/lib/mcp/currencies"
import { seriesValueOrNearest } from "@/lib/calc/finance"
import type { RegionalCity } from "@/lib/calc/calculators"

export const CITIES = (citiesFile as { cities: RegionalCity[] }).cities

export function cityByCode(code: string): RegionalCity | undefined {
  return CITIES.find((city) => city.code === code)
}

export function listCitySummaries() {
  return CITIES.map((city) => ({
    code: city.code,
    name: city.name,
    country: city.country,
    currency: city.currency,
  }))
}

interface HousingRow {
  year: string
  approximateHomePrice: number
  medianIncome: number
  priceToIncomeRatio: number
}

export function housingYear(year: number): HousingRow | undefined {
  return (housingFile as HousingRow[]).find((row) => Number(row.year) === year)
}

export function housingYears(): number[] {
  return (housingFile as HousingRow[]).map((row) => Number(row.year))
}

export function cpiIndex(code: CurrencyCode, year: number): number | null {
  return seriesValueOrNearest(seriesFor(code).indexes, year)?.value ?? null
}

interface WorldBankCountryFile {
  iso3: string
  name: string
  currency: string
  currencySymbol: string
  latest: {
    year: number | null
    gdpPpp: number | null
    privatePpp: number | null
    gdpPli: number | null
    privatePli: number | null
    fx: number | null
  }
  series: {
    gdpPpp: Record<string, number>
    privatePpp: Record<string, number>
    gdpPli: Record<string, number>
    privatePli: Record<string, number>
    fx: Record<string, number>
  }
}

const PPP = pppFile as {
  metadata: { source: string; license: string; attribution: string; latestYear: number; countryCount: number }
  countries: Record<string, WorldBankCountryFile>
}

const BIG_MAC = bigMacFile as {
  metadata: { latestDate: string; attribution: string; license: string; countryCount: number }
  countries: Record<string, { name: string; latest: { impliedPpp: number | null; dollarEx: number | null; usdRaw: number | null; date: string } | null }>
}

export const PPP_COUNTRIES = Object.keys(PPP.countries)

export function pppCountry(code: string): WorldBankCountryFile | undefined {
  return PPP.countries[code.toUpperCase()]
}

export function pppRate(country: string, year: number, mode: "salary" | "gdp" = "gdp"): { year: number; rate: number } | null {
  const row = pppCountry(country)
  if (!row) return null
  const series = mode === "salary" ? row.series.privatePpp : row.series.gdpPpp
  const exact = series[String(year)]
  if (typeof exact === "number" && Number.isFinite(exact) && exact !== 0) return { year, rate: exact }
  const years = Object.keys(series).map(Number).filter((value) => Number.isInteger(value)).sort((a, b) => a - b)
  if (years.length === 0) return null
  const earlier = [...years].reverse().find((candidate) => candidate <= year)
  const chosen = earlier ?? years[years.length - 1]
  const rate = series[String(chosen)]
  if (typeof rate !== "number" || !Number.isFinite(rate) || rate === 0) return null
  return { year: chosen, rate }
}

export function pppFx(country: string, year: number): { year: number; rate: number } | null {
  const row = pppCountry(country)
  if (!row) return null
  const series = row.series.fx
  const exact = series[String(year)]
  if (typeof exact === "number" && Number.isFinite(exact) && exact !== 0) return { year, rate: exact }
  const years = Object.keys(series).map(Number).filter((value) => Number.isInteger(value)).sort((a, b) => a - b)
  if (years.length === 0) return null
  const earlier = [...years].reverse().find((candidate) => candidate <= year)
  const chosen = earlier ?? years[years.length - 1]
  const rate = series[String(chosen)]
  if (typeof rate !== "number" || !Number.isFinite(rate) || rate === 0) return null
  return { year: chosen, rate }
}

export function pppPli(country: string, year: number, mode: "salary" | "gdp" = "salary"): { year: number; value: number } | null {
  const row = pppCountry(country)
  if (!row) return null
  const series = mode === "salary" ? row.series.privatePli : row.series.gdpPli
  const found = pppRateFromSeries(series, year)
  return found ? { year: found.year, value: found.rate } : null
}

function pppRateFromSeries(series: Record<string, number>, year: number): { year: number; rate: number } | null {
  const exact = series[String(year)]
  if (typeof exact === "number" && Number.isFinite(exact) && exact !== 0) return { year, rate: exact }
  const years = Object.keys(series).map(Number).filter((value) => Number.isInteger(value)).sort((a, b) => a - b)
  if (years.length === 0) return null
  const earlier = [...years].reverse().find((candidate) => candidate <= year)
  const chosen = earlier ?? years[years.length - 1]
  const rate = series[String(chosen)]
  if (typeof rate !== "number" || !Number.isFinite(rate) || rate === 0) return null
  return { year: chosen, rate }
}

export function pppSource(): string {
  return `${PPP.metadata.source} (${PPP.metadata.license})`
}

export function pppAttribution(): string {
  return PPP.metadata.attribution
}

export function pppLatestYear(): number {
  return PPP.metadata.latestYear
}

export function pppCountryCount(): number {
  return PPP.metadata.countryCount
}

export function bigMacLatest(country: string) {
  return BIG_MAC.countries[country.toUpperCase()] ?? null
}

export function bigMacMeta() {
  return BIG_MAC.metadata
}

export function listSaasCountries() {
  return Object.values(PPP.countries).filter((country) => country.latest.privatePpp)
}

type YearMap = Record<string, number>

function asYearMap(raw: unknown): YearMap {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {}
  const out: YearMap = {}
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!Number.isNaN(Number(key)) && typeof value === "number") out[key] = value
  }
  return out
}

export function educationCpi(code: CurrencyCode): YearMap {
  if (code === "USD") {
    const out: YearMap = {}
    for (const row of (educationUsd as { data: { year: number; educationCPI: number }[] }).data) {
      out[String(row.year)] = row.educationCPI
    }
    return out
  }
  if (code === "GBP") return asYearMap((educationGbp as { series: { D7C5: { annualAvg: YearMap } } }).series.D7C5.annualAvg)
  if (code === "EUR") return asYearMap((educationEur as { countries: { EU27_2020: { annualIndex: YearMap } } }).countries.EU27_2020.annualIndex)
  if (code === "CAD") return asYearMap((educationCad as { education: { annual: YearMap } }).education.annual)
  if (code === "AUD") return asYearMap((educationAud as { nationalSeries: { totalEducation: { annual: YearMap } } }).nationalSeries.totalEducation.annual)
  if (code === "CHF") return asYearMap((educationChf as { countries: { CHE: { annualAvg: YearMap } } }).countries.CHE.annualAvg)
  if (code === "JPY") return asYearMap((educationJpy as { education: { annual: YearMap } }).education.annual)
  return asYearMap((educationNzd as { education: { annual: YearMap } }).education.annual)
}

export function energyCountry(code: CurrencyCode) {
  return (energyIntl as { countries: Record<string, Record<string, YearMap | string>> }).countries[code]
}

const FAO_ISO3: Record<CurrencyCode, string> = {
  USD: "USA", GBP: "GBR", EUR: "DEU", CAD: "CAN", AUD: "AUS", CHF: "CHE", JPY: "JPN", NZD: "NZL",
}

export function faoIndex(code: CurrencyCode, kind: "foodCpiIndex" | "generalCpiIndex", year: number): number | null {
  const country = (faostat as { data: Record<string, Record<string, YearMap>> }).data[FAO_ISO3[code]]
  const series = country?.[kind]
  if (!series) return null
  return seriesValueOrNearest(series, year)?.value ?? null
}

interface PricePoint { year: number; month: number; price: number }
interface Tier { tierId: string; priceHistory: PricePoint[] }
interface ServiceCountry { tiers: Tier[] }
interface Service { id: string; name: string; countries: Record<string, ServiceCountry> }

export function subscriptionPrice(serviceId: string, tierId: string, currency: CurrencyCode, year: number): number | null {
  const service = (subscriptionFile as { services: Service[] }).services.find((item) => item.id === serviceId)
  const country = service?.countries[currency]
  const tier = country?.tiers.find((item) => item.tierId === tierId) ?? country?.tiers[0]
  if (!tier) return null
  const sorted = [...tier.priceHistory].sort((a, b) => a.year - b.year || a.month - b.month)
  if (sorted.length === 0 || year < sorted[0].year) return null
  let last = sorted[0].price
  for (const point of sorted) {
    if (point.year <= year) last = point.price
    else break
  }
  return last
}

export function subscriptionCpi(currency: CurrencyCode, year: number): number | null {
  const rows = (subscriptionFile as { cpiBaselines: Record<string, { data: { year: number; cpi: number }[] }> }).cpiBaselines[currency]?.data
  if (!rows?.length) return null
  const exact = rows.find((row) => row.year === year)
  if (exact) return exact.cpi
  const earlier = [...rows].reverse().find((row) => row.year <= year)
  return (earlier ?? rows[rows.length - 1]).cpi
}

export function listSubscriptionServices(currency: CurrencyCode) {
  return (subscriptionFile as { services: Service[] }).services
    .filter((service) => service.countries[currency])
    .map((service) => ({
      id: service.id,
      name: service.name,
      tiers: service.countries[currency].tiers.map((tier) => tier.tierId),
    }))
}

export function dateflationIndex(currency: string, year: number): number | null {
  const series = (dateflationCpi as Record<string, { data?: { year: number; index: number }[] }>)[currency]?.data
  if (!series) return null
  const exact = series.find((row) => row.year === year)
  if (exact) return exact.index
  return series[series.length - 1]?.index ?? null
}

const FALLBACK_GOLD: Record<number, number> = {
  2000: -5.4, 2001: 2.5, 2002: 24.7, 2003: 19.6, 2004: 5.2, 2005: 8.7, 2006: 22.8, 2007: 31.1, 2008: 5.8, 2009: 24.0,
  2010: 29.6, 2011: 10.2, 2012: 7.0, 2013: -28.3, 2014: -1.5, 2015: -10.4, 2016: 8.6, 2017: 13.1, 2018: -1.9, 2019: 18.4,
  2020: 25.1, 2021: -3.6, 2022: -0.3, 2023: 13.1, 2024: 27.2, 2025: 27.2, 2026: 27.5,
}
const FALLBACK_BITCOIN: Record<number, number> = {
  2013: 5507.0, 2014: -58.0, 2015: 35.0, 2016: 125.0, 2017: 1318.0, 2018: -72.6, 2019: 87.2, 2020: 302.8, 2021: 59.8, 2022: -64.3, 2023: 155.8, 2024: 121.4, 2025: 40.0, 2026: 3.2,
}
const FALLBACK_SAVINGS: Record<number, number> = {
  2000: 5.8, 2001: 3.6, 2002: 1.7, 2003: 1.0, 2004: 1.5, 2005: 3.2, 2006: 4.9, 2007: 5.0, 2008: 1.6, 2009: 0.5,
  2010: 0.3, 2011: 0.3, 2012: 0.2, 2013: 0.2, 2014: 0.2, 2015: 0.2, 2016: 0.3, 2017: 0.5, 2018: 1.7, 2019: 2.1,
  2020: 0.5, 2021: 0.6, 2022: 3.5, 2023: 4.8, 2024: 4.5, 2025: 4.2, 2026: 4.0,
}
const FALLBACK_HOUSING: Record<number, number> = {
  2000: 9.5, 2001: 7.8, 2002: 8.5, 2003: 10.2, 2004: 11.3, 2005: 12.4, 2006: 1.8, 2007: -3.5, 2008: -9.1, 2009: -3.1,
  2010: -2.5, 2011: -3.0, 2012: 5.9, 2013: 11.2, 2014: 5.6, 2015: 5.9, 2016: 5.1, 2017: 6.3, 2018: 4.6, 2019: 5.0,
  2020: 10.8, 2021: 18.8, 2022: 5.4, 2023: 4.5, 2024: 5.1, 2025: 3.8, 2026: 2.4,
}

function annualFromIndex(indexData: Record<string, number>): Record<number, number> {
  const years = Object.keys(indexData).map(Number).sort((a, b) => a - b)
  const returns: Record<number, number> = {}
  for (let i = 1; i < years.length; i++) {
    const prev = indexData[String(years[i - 1])]
    const curr = indexData[String(years[i])]
    if (prev) returns[years[i]] = Math.round(((curr / prev) - 1) * 10000) / 100
  }
  return returns
}

export function investmentRaceInputs(currency: CurrencyCode) {
  const sp500: Record<number, number> = {}
  for (const row of (sp500File as { data: { year: number; return: number }[] }).data) {
    if (row.year >= 2000 && row.year <= 2026) sp500[row.year] = row.return
  }
  const bonds: Record<number, number> = {}
  const bondRows = (bondFile as { data: { year: number; yield: number }[] }).data
  for (let i = 1; i < bondRows.length; i++) {
    const year = bondRows[i].year
    if (year < 2000 || year > 2026) continue
    const coupon = bondRows[i - 1].yield
    const priceReturn = -8 * (bondRows[i].yield - bondRows[i - 1].yield)
    bonds[year] = Math.round((coupon + priceReturn) * 100) / 100
  }
  const bisCountry: Record<CurrencyCode, string> = { USD: "US", GBP: "GB", EUR: "DE", CAD: "CA", AUD: "AU", CHF: "CH", JPY: "JP", NZD: "AU" }
  const housingSeries = (bisFile as { nominalSeries: { country: string; data: Record<string, number> }[] }).nominalSeries.find(
    (series) => series.country === bisCountry[currency],
  )
  const housing = housingSeries ? annualFromIndex(housingSeries.data) : FALLBACK_HOUSING
  const cpi = annualFromIndex(seriesFor(currency).indexes)
  return {
    assets: {
      sp500: { startYear: 2000, returns: Object.keys(sp500).length ? sp500 : {} },
      gold: { startYear: 2000, returns: FALLBACK_GOLD },
      bitcoin: { startYear: 2013, returns: FALLBACK_BITCOIN },
      housing: { startYear: 2000, returns: Object.keys(housing).length ? housing : FALLBACK_HOUSING },
      bonds: { startYear: 2000, returns: bonds },
      savings: { startYear: 2000, returns: FALLBACK_SAVINGS },
    },
    cpi,
  }
}

export function indexSummary(series: Record<string, number>, fromYear: number, toYear: number) {
  const start = seriesValueOrNearest(series, fromYear)
  const end = seriesValueOrNearest(series, toYear)
  if (!start || !end || end.year <= start.year) return null
  const years = end.year - start.year
  return {
    from_year: start.year,
    to_year: end.year,
    total_percent: ((end.value / start.value) - 1) * 100,
    cagr_percent: (Math.pow(end.value / start.value, 1 / years) - 1) * 100,
  }
}

export function chartSummaries(fromYear: number, toYear: number, currency: CurrencyCode) {
  const pce = indexSummary((pceFile as { data: Record<string, number> }).data, fromYear, toYear)
  const corePce = indexSummary((corePceFile as { data: Record<string, number> }).data, fromYear, toYear)
  const cpi = indexSummary(seriesFor(currency).indexes, fromYear, toYear)
  const healthcareRows = (healthcareFile as { data: { year: number; healthcareInflation: number; generalInflation: number }[] }).data.filter(
    (row) => row.year >= fromYear && row.year <= toYear,
  )
  const avg = (values: number[]) => (values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null)
  const energyStats = (energyUs as { statistics: Record<string, string> }).statistics
  const wageStats = (wagesFile as { statistics: Record<string, unknown>; data: { year: number; realWage: number; purchasingPower: number }[] })
  const wageStart = wageStats.data.find((row) => row.year === fromYear) ?? wageStats.data[0]
  const wageEnd = [...wageStats.data].reverse().find((row) => row.year <= toYear) ?? wageStats.data[wageStats.data.length - 1]
  return {
    currency,
    from_year: fromYear,
    to_year: toYear,
    cpi,
    pce,
    core_pce: corePce,
    healthcare: {
      average_healthcare_inflation: avg(healthcareRows.map((row) => row.healthcareInflation)),
      average_general_inflation: avg(healthcareRows.map((row) => row.generalInflation)),
      deep_dive: (healthcareDeep as { statistics: Record<string, string> }).statistics,
    },
    energy: energyStats,
    wages: {
      statistics: wageStats.statistics,
      start_real_wage: wageStart?.realWage ?? null,
      end_real_wage: wageEnd?.realWage ?? null,
      start_purchasing_power: wageStart?.purchasingPower ?? null,
      end_purchasing_power: wageEnd?.purchasingPower ?? null,
    },
    assets: (assetFile as { statistics: Record<string, string> }).statistics,
    education: (educationUsd as { statistics: Record<string, string | number> }).statistics,
  }
}

export function insuranceRegionMultiplier(currency: CurrencyCode, region: string): number {
  if (currency === "USD") {
    const variations = (insuranceUs as { statePremiumVariations?: { nationalAverage: number; data: Record<string, number> } }).statePremiumVariations
    if (variations?.data[region] && variations.nationalAverage) return variations.data[region] / variations.nationalAverage
    return 1
  }
  const fallback: Record<string, number> = {
    Germany: 1, France: 0.95, Italy: 0.85, Spain: 0.8, Netherlands: 1.05, Belgium: 0.95,
    England: 1.1, Scotland: 1, Wales: 0.95, "Northern Ireland": 0.9,
    Zurich: 1.6, Geneva: 1.55, Bern: 1.45, Basel: 1.5, Lausanne: 1.52, Lucerne: 1.48,
    Tokyo: 1.15, Osaka: 1.05, Kyoto: 1, Hokkaido: 0.95, Fukuoka: 1.08, Nagoya: 1.1,
    Auckland: 1.05, Wellington: 1, Christchurch: 0.95, Hamilton: 0.9, Dunedin: 0.92, Tauranga: 0.98,
  }
  return fallback[region] ?? 1
}
