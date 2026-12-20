import worldbankFile from "@/public/data/worldbank-ppp.json"
import bigMacFile from "@/public/data/big-mac-index.json"
import oecdFile from "@/public/data/oecd-ppp.json"
import citiesFile from "@/public/data/cost-of-living/cities-complete.json"
import faostatFile from "@/public/data/faostat-food-cpi.json"
import bisFile from "@/public/data/bis-property-prices.json"
import energyFile from "@/public/data/energy-prices-international.json"
import {
  CPI_CURRENCY_BY_ISO3,
  POPULAR_PPP_COUNTRIES,
  latestValue,
  pppConvert,
  valueForYear,
  type PppMode,
  type YearValue,
} from "@/lib/calc/ppp"

export interface WorldBankCountry {
  iso3: string
  iso2: string
  name: string
  region: string
  incomeLevel: string
  flag: string
  currency: string
  currencySymbol: string
  latest: {
    year: number | null
    gdpPpp: number | null
    gdpPppYear: number | null
    privatePpp: number | null
    privatePppYear: number | null
    gdpPli: number | null
    gdpPliYear: number | null
    privatePli: number | null
    privatePliYear: number | null
    fx: number | null
    fxYear: number | null
    gdpPerCapitaPpp: number | null
    gdpPerCapitaPppYear: number | null
  }
  series: {
    gdpPpp: Record<string, number>
    privatePpp: Record<string, number>
    gdpPli: Record<string, number>
    privatePli: Record<string, number>
    fx: Record<string, number>
    gdpPerCapitaPpp: Record<string, number>
  }
}

export interface WorldBankPppFile {
  metadata: {
    source: string
    sourceUrl: string
    license: string
    licenseUrl: string
    attribution: string
    generatedAt: string
    latestYear: number
    startYear: number
    endYear: number
    countryCount: number
    notes: string
  }
  countries: Record<string, WorldBankCountry>
}

export interface BigMacCountry {
  iso3: string
  name: string
  currency: string
  latestDate: string | null
  latest: {
    date: string
    localPrice: number | null
    dollarEx: number | null
    dollarPrice: number | null
    usdRaw: number | null
    usdAdjusted: number | null
    impliedPpp: number | null
  } | null
}

export interface BigMacFile {
  metadata: {
    source: string
    license: string
    attribution: string
    generatedAt: string
    latestDate: string
    countryCount: number
  }
  countries: Record<string, BigMacCountry>
}

export const WORLD_BANK_PPP = worldbankFile as WorldBankPppFile
export const BIG_MAC_INDEX = bigMacFile as BigMacFile
export const OECD_PPP = oecdFile as unknown as {
  _meta: { source: string; snapshotDate: string; measure: string; note: string }
  data: Record<string, { name: string; currency: string; pppRates: Record<string, number> }>
}

export function worldBankCountry(iso3: string): WorldBankCountry | undefined {
  return WORLD_BANK_PPP.countries[iso3]
}

export function listWorldBankCountries(): WorldBankCountry[] {
  return Object.values(WORLD_BANK_PPP.countries).sort((a, b) => a.name.localeCompare(b.name))
}

export function popularThenRest(countries: WorldBankCountry[]): { popular: WorldBankCountry[]; rest: WorldBankCountry[] } {
  const byCode = new Map(countries.map((country) => [country.iso3, country]))
  const popular = POPULAR_PPP_COUNTRIES.map((code) => byCode.get(code)).filter((country): country is WorldBankCountry => Boolean(country))
  const popularSet = new Set(popular.map((country) => country.iso3))
  const rest = countries.filter((country) => !popularSet.has(country.iso3))
  return { popular, rest }
}

export function pppSeries(country: WorldBankCountry, mode: PppMode): Record<string, number> {
  return mode === "salary" ? country.series.privatePpp : country.series.gdpPpp
}

export function pliSeries(country: WorldBankCountry, mode: PppMode): Record<string, number> {
  return mode === "salary" ? country.series.privatePli : country.series.gdpPli
}

export function factorForYear(country: WorldBankCountry, mode: PppMode, year: number): YearValue | null {
  return valueForYear(pppSeries(country, mode), year)
}

export function convertWithWorldBank(
  amount: number,
  fromIso3: string,
  toIso3: string,
  year: number,
  mode: PppMode,
): {
  converted: number
  from: YearValue
  to: YearValue
  fromCountry: WorldBankCountry
  toCountry: WorldBankCountry
} | null {
  const fromCountry = worldBankCountry(fromIso3)
  const toCountry = worldBankCountry(toIso3)
  if (!fromCountry || !toCountry) return null
  const from = factorForYear(fromCountry, mode, year)
  const to = factorForYear(toCountry, mode, year)
  if (!from || !to) return null
  return {
    converted: pppConvert(amount, from.value, to.value),
    from,
    to,
    fromCountry,
    toCountry,
  }
}

export function rankingRows(year: number, mode: PppMode) {
  return listWorldBankCountries()
    .map((country) => {
      const ppp = factorForYear(country, mode, year)
      const pli = valueForYear(pliSeries(country, mode), year)
      const fx = valueForYear(country.series.fx, year)
      const gdpPpp = valueForYear(country.series.gdpPpp, year)
      const privatePpp = valueForYear(country.series.privatePpp, year)
      if (!ppp) return null
      const salaryEq = privatePpp ? pppConvert(100000, 1, privatePpp.value) : null
      return {
        iso3: country.iso3,
        name: country.name,
        currency: country.currency,
        symbol: country.currencySymbol,
        region: country.region,
        year: ppp.year,
        householdPpp: privatePpp?.value ?? null,
        gdpPpp: gdpPpp?.value ?? null,
        fx: fx?.value ?? null,
        fxYear: fx?.year ?? null,
        pli: pli?.value ?? null,
        pliYear: pli?.year ?? null,
        salaryEquivalent: salaryEq,
        gdpPerCapitaPpp: latestValue(country.series.gdpPerCapitaPpp)?.value ?? country.latest.gdpPerCapitaPpp,
      }
    })
    .filter((row): row is NonNullable<typeof row> => row !== null)
}

const CITY_COUNTRY_NAME: Record<string, string> = {
  USA: "United States",
  GBR: "United Kingdom",
  DEU: "Germany",
  FRA: "France",
  JPN: "Japan",
  CAN: "Canada",
  AUS: "Australia",
  CHE: "Switzerland",
  NZL: "New Zealand",
}

export function categoryContext(iso3: string) {
  const countryName = CITY_COUNTRY_NAME[iso3]
  const cities = (citiesFile as { cities: { name: string; country: string; metrics: { overall_cost_index: number; food_monthly: number; housing_rent_monthly: number } }[] }).cities
  const city = countryName ? cities.find((item) => item.country === countryName) : undefined
  const fao = (faostatFile as { data: Record<string, { foodCpiIndex?: Record<string, number>; generalCpiIndex?: Record<string, number> }> }).data[iso3]
  const foodLatest = fao?.foodCpiIndex ? latestValue(fao.foodCpiIndex) : null
  const generalLatest = fao?.generalCpiIndex ? latestValue(fao.generalCpiIndex) : null
  const bisCode = iso3 === "USA" ? "US" : iso3 === "GBR" ? "GB" : iso3 === "DEU" ? "DE" : iso3 === "JPN" ? "JP" : iso3 === "CAN" ? "CA" : iso3 === "AUS" ? "AU" : iso3 === "CHE" ? "CH" : iso3 === "FRA" ? "FR" : null
  const bis = bisCode
    ? (bisFile as { nominalSeries: { country: string; data: Record<string, number> }[]; lastUpdated: string }).nominalSeries.find((series) => series.country === bisCode)
    : undefined
  const bisLatest = bis ? latestValue(bis.data) : null
  const cpiCurrency = CPI_CURRENCY_BY_ISO3[iso3]
  const energy = cpiCurrency
    ? (energyFile as { countries: Record<string, { energyCPI?: Record<string, number>; name: string }>; lastUpdated: string }).countries[cpiCurrency]
    : undefined
  const energyLatest = energy?.energyCPI ? latestValue(energy.energyCPI) : null
  return {
    city: city
      ? {
          name: city.name,
          overallCostIndex: city.metrics.overall_cost_index,
          foodMonthly: city.metrics.food_monthly,
          housingRentMonthly: city.metrics.housing_rent_monthly,
        }
      : null,
    foodCpi: foodLatest,
    generalCpi: generalLatest,
    propertyIndex: bisLatest,
    energyCpi: energyLatest,
  }
}

export function oecdSnapshotLabel(): string {
  return OECD_PPP._meta.snapshotDate
}
