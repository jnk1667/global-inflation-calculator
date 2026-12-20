#!/usr/bin/env node
/**
 * Refresh World Bank WDI PPP series and The Economist Big Mac Index snapshots.
 *
 *   node scripts/update-ppp-data.mjs
 *
 * Sources (free open licenses, no API key):
 *   - World Bank WDI API v2, CC-BY 4.0
 *   - The Economist big-mac-data, MIT
 *
 * Writes compact JSON under public/data/ for CDN-cached static serving.
 * Does not scrape Numbeo and does not use IMF PPPEX as the primary PPP source.
 */

import { writeFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { CURRENCY_BY_ISO3 } from "./ppp-currency-map.mjs"

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const USER_AGENT = "globalinflationcalculator-ppp-update/1.0 (+https://www.globalinflationcalculator.com)"
const WB_BASE = "https://api.worldbank.org/v2"
const BIG_MAC_CSV = "https://raw.githubusercontent.com/TheEconomist/big-mac-data/master/output-data/big-mac-full-index.csv"
const START_YEAR = 1990
const END_YEAR = 2025

const INDICATORS = {
  gdpPpp: { code: "PA.NUS.PPP", label: "PPP conversion factor, GDP (LCU per international $)", digits: 6 },
  privatePpp: { code: "PA.NUS.PRVT.PP", label: "PPP conversion factor, private consumption (LCU per international $)", digits: 6 },
  gdpPli: { code: "PA.NUS.GDP.PLI", label: "Price level index, GDP (United States = 100)", digits: 4 },
  privatePli: { code: "PA.NUS.PRVT.PLI", label: "Price level index, household consumption (United States = 100)", digits: 4 },
  fx: { code: "PA.NUS.FCRF", label: "Official exchange rate (LCU per US$, period average)", digits: 6 },
  gdpPerCapitaPpp: { code: "NY.GDP.PCAP.PP.CD", label: "GDP per capita, PPP (current international $)", digits: 2 },
}

async function fetchJson(url) {
  let lastError
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const response = await fetch(url, {
        headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
        signal: AbortSignal.timeout(120000),
      })
      if (!response.ok) throw new Error(`${response.status} ${response.statusText} for ${url}`)
      return await response.json()
    } catch (error) {
      lastError = error
      await new Promise((resolve) => setTimeout(resolve, 500 * 2 ** (attempt - 1)))
    }
  }
  throw lastError
}

async function fetchText(url) {
  let lastError
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const response = await fetch(url, {
        headers: { "User-Agent": USER_AGENT, Accept: "text/csv,*/*" },
        signal: AbortSignal.timeout(120000),
      })
      if (!response.ok) throw new Error(`${response.status} ${response.statusText} for ${url}`)
      return await response.text()
    } catch (error) {
      lastError = error
      await new Promise((resolve) => setTimeout(resolve, 500 * 2 ** (attempt - 1)))
    }
  }
  throw lastError
}

async function fetchWorldBankPages(pathname) {
  const rows = []
  let page = 1
  let pages = 1
  do {
    const url = `${WB_BASE}${pathname}${pathname.includes("?") ? "&" : "?"}format=json&per_page=20000&page=${page}`
    const payload = await fetchJson(url)
    if (!Array.isArray(payload) || payload.length < 2) {
      throw new Error(`Unexpected World Bank payload for ${url}`)
    }
    const meta = payload[0] || {}
    pages = Number(meta.pages) || 1
    const batch = Array.isArray(payload[1]) ? payload[1] : []
    rows.push(...batch)
    page += 1
  } while (page <= pages)
  return rows
}

function roundTo(value, digits) {
  if (value === null || value === undefined || value === "") return null
  const numeric = Number(value)
  if (!Number.isFinite(numeric)) return null
  const factor = 10 ** digits
  return Math.round((numeric + Number.EPSILON) * factor) / factor
}

function latestYearValue(series) {
  const years = Object.keys(series)
    .map(Number)
    .filter((year) => Number.isFinite(year))
    .sort((a, b) => b - a)
  for (const year of years) {
    const value = series[String(year)]
    if (typeof value === "number" && Number.isFinite(value)) return { year, value }
  }
  return null
}

function flagFromIso2(iso2) {
  if (!iso2 || iso2.length !== 2 || iso2 === "NA") return ""
  const chars = [...iso2.toUpperCase()]
  if (chars.some((char) => char < "A" || char > "Z")) return ""
  return String.fromCodePoint(...chars.map((char) => 127397 + char.charCodeAt(0)))
}

function parseCsv(text) {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((line) => line.trim())
  if (lines.length < 2) throw new Error("Big Mac CSV is empty")
  const headers = splitCsvLine(lines[0])
  return lines.slice(1).map((line) => {
    const cells = splitCsvLine(line)
    const row = {}
    headers.forEach((header, index) => {
      row[header] = cells[index] ?? ""
    })
    return row
  })
}

function splitCsvLine(line) {
  const cells = []
  let current = ""
  let quoted = false
  for (let i = 0; i < line.length; i++) {
    const char = line[i]
    if (quoted) {
      if (char === '"' && line[i + 1] === '"') {
        current += '"'
        i += 1
      } else if (char === '"') {
        quoted = false
      } else {
        current += char
      }
    } else if (char === '"') {
      quoted = true
    } else if (char === ",") {
      cells.push(current)
      current = ""
    } else {
      current += char
    }
  }
  cells.push(current)
  return cells
}

function assertSanity(countries) {
  const india = countries.IND
  const swiss = countries.CHE
  const japan = countries.JPN
  const usa = countries.USA
  const failures = []
  const near = (actual, expected, tolerance, label) => {
    if (typeof actual !== "number" || Math.abs(actual - expected) > tolerance) {
      failures.push(`${label}: expected ~${expected}, got ${actual}`)
    }
  }
  near(india?.latest?.gdpPpp, 19.95, 0.2, "India GDP PPP 2025")
  near(india?.latest?.gdpPli, 22.6, 0.4, "India GDP PLI 2025")
  near(india?.latest?.fx, 87.16, 0.5, "India FX 2025")
  near(swiss?.latest?.gdpPpp, 0.93, 0.03, "Switzerland GDP PPP 2025")
  near(swiss?.latest?.gdpPli, 112.0, 1.5, "Switzerland GDP PLI 2025")
  near(japan?.latest?.gdpPli, 64.9, 1.5, "Japan GDP PLI 2025")
  near(usa?.latest?.gdpPpp, 1.0, 0.001, "USA GDP PPP")
  near(usa?.latest?.gdpPli, 100, 0.01, "USA GDP PLI")
  if (Object.keys(countries).length < 200) {
    failures.push(`Expected 200+ countries, got ${Object.keys(countries).length}`)
  }
  if (failures.length) {
    throw new Error(`World Bank sanity checks failed:\n- ${failures.join("\n- ")}`)
  }
}

async function buildWorldBank() {
  console.log("Fetching World Bank country metadata…")
  const countryRows = await fetchWorldBankPages("/country")
  const economies = new Map()
  for (const row of countryRows) {
    const iso3 = row?.id
    const regionId = row?.region?.id
    if (!iso3 || iso3.length !== 3) continue
    if (regionId === "NA" || row?.region?.value === "Aggregates") continue
    economies.set(iso3, {
      iso3,
      iso2: row.iso2Code || "",
      name: row.name,
      region: String(row.region?.value || "").trim(),
      incomeLevel: String(row.incomeLevel?.value || "").trim(),
    })
  }
  console.log(`  ${economies.size} real economies after dropping aggregates`)

  const seriesByIndicator = {}
  for (const [key, indicator] of Object.entries(INDICATORS)) {
    console.log(`Fetching ${indicator.code}…`)
    const rows = await fetchWorldBankPages(`/country/all/indicator/${indicator.code}?date=${START_YEAR}:${END_YEAR}`)
    const byCountry = {}
    for (const row of rows) {
      const iso3 = row?.countryiso3code
      if (!iso3 || !economies.has(iso3)) continue
      const year = Number(row.date)
      if (!Number.isInteger(year) || year < START_YEAR || year > END_YEAR) continue
      const value = roundTo(row.value, indicator.digits)
      if (value === null) continue
      if (!byCountry[iso3]) byCountry[iso3] = {}
      byCountry[iso3][String(year)] = value
    }
    seriesByIndicator[key] = byCountry
    console.log(`  ${Object.keys(byCountry).length} countries with ${indicator.code}`)
  }

  const countries = {}
  let latestYear = START_YEAR
  for (const [iso3, meta] of [...economies.entries()].sort((a, b) => a[1].name.localeCompare(b[1].name))) {
    const series = {}
    let hasAny = false
    for (const key of Object.keys(INDICATORS)) {
      const values = seriesByIndicator[key][iso3] || {}
      series[key] = values
      if (Object.keys(values).length) hasAny = true
    }
    if (!hasAny) continue
    const latest = {}
    let countryLatestYear = null
    for (const key of Object.keys(INDICATORS)) {
      const found = latestYearValue(series[key])
      if (found) {
        latest[key] = found.value
        latest[`${key}Year`] = found.year
        if (countryLatestYear === null || found.year > countryLatestYear) countryLatestYear = found.year
        if (found.year > latestYear) latestYear = found.year
      } else {
        latest[key] = null
        latest[`${key}Year`] = null
      }
    }
    latest.year = countryLatestYear
    const currency = CURRENCY_BY_ISO3[iso3] || { code: "", symbol: "" }
    countries[iso3] = {
      iso3,
      iso2: meta.iso2,
      name: meta.name,
      region: meta.region,
      incomeLevel: meta.incomeLevel,
      flag: flagFromIso2(meta.iso2),
      currency: currency.code,
      currencySymbol: currency.symbol || currency.code,
      latest,
      series,
    }
  }

  assertSanity(countries)

  const payload = {
    metadata: {
      source: "World Bank World Development Indicators",
      sourceUrl: "https://data.worldbank.org",
      api: "https://api.worldbank.org/v2",
      license: "CC-BY 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
      attribution:
        "World Bank, World Development Indicators. PPP conversion factors, price level indexes, official exchange rates, and GDP per capita PPP. Licensed CC-BY 4.0.",
      generatedAt: new Date().toISOString(),
      latestYear,
      startYear: START_YEAR,
      endYear: END_YEAR,
      countryCount: Object.keys(countries).length,
      indicators: Object.fromEntries(
        Object.entries(INDICATORS).map(([key, indicator]) => [key, { code: indicator.code, label: indicator.label }]),
      ),
      notes:
        "Only World Bank economies are included; regional and income-group aggregates are excluded. Missing years are omitted rather than imputed. Household consumption PPP (PA.NUS.PRVT.PP) is the salary and cost-of-living default.",
    },
    countries,
  }

  const outPath = path.join(ROOT, "public/data/worldbank-ppp.json")
  writeFileSync(outPath, `${JSON.stringify(payload)}\n`)
  console.log(`Wrote ${outPath} (${payload.metadata.countryCount} countries, latestYear ${latestYear})`)
  return payload
}

async function buildBigMac() {
  console.log("Fetching Economist Big Mac Index CSV…")
  const csv = await fetchText(BIG_MAC_CSV)
  const rows = parseCsv(csv)
  const byCountry = {}
  let latestDate = ""
  for (const row of rows) {
    const iso3 = row.iso_a3
    const date = row.date
    if (!iso3 || !date) continue
    if (date > latestDate) latestDate = date
    if (!byCountry[iso3]) {
      byCountry[iso3] = {
        iso3,
        name: row.name,
        currency: row.currency_code,
        history: [],
      }
    }
    const localPrice = roundTo(row.local_price, 4)
    const dollarEx = roundTo(row.dollar_ex, 6)
    const dollarPrice = roundTo(row.dollar_price, 4)
    byCountry[iso3].history.push({
      date,
      localPrice,
      dollarEx,
      dollarPrice,
      usdRaw: roundTo(row.USD_raw, 5),
      usdAdjusted: roundTo(row.USD_adjusted, 5),
      gdpDollar: roundTo(row.GDP_bigmac, 2),
      impliedPpp: localPrice !== null && dollarPrice !== null && dollarEx !== null ? roundTo(localPrice / (dollarPrice || NaN), 6) : null,
    })
  }

  const usaLatest = Object.values(byCountry)
    .flatMap((country) => country.history)
    .find((point) => point.date === latestDate && point.localPrice)
  // USA is the base; implied PPP uses US local price from the same release.
  const usRow = rows.find((row) => row.iso_a3 === "USA" && row.date === latestDate)
  const usLocal = usRow ? Number(usRow.local_price) : null

  const countries = {}
  for (const [iso3, country] of Object.entries(byCountry).sort((a, b) => a[1].name.localeCompare(b[1].name))) {
    country.history.sort((a, b) => a.date.localeCompare(b.date))
    const latest = [...country.history].reverse().find((point) => point.date === latestDate) || country.history[country.history.length - 1]
    const impliedPpp =
      usLocal && latest?.localPrice ? roundTo(latest.localPrice / usLocal, 6) : latest?.impliedPpp ?? null
    countries[iso3] = {
      iso3,
      name: country.name,
      currency: country.currency,
      latestDate: latest?.date ?? null,
      latest: latest
        ? {
            date: latest.date,
            localPrice: latest.localPrice,
            dollarEx: latest.dollarEx,
            dollarPrice: latest.dollarPrice,
            usdRaw: latest.usdRaw,
            usdAdjusted: latest.usdAdjusted,
            impliedPpp,
          }
        : null,
      history: country.history.map((point) => ({
        date: point.date,
        localPrice: point.localPrice,
        dollarEx: point.dollarEx,
        dollarPrice: point.dollarPrice,
        usdRaw: point.usdRaw,
        impliedPpp: usLocal && point.localPrice && point.date === latestDate ? roundTo(point.localPrice / usLocal, 6) : point.impliedPpp,
      })),
    }
  }

  // Recompute implied PPP for every historical point using that date's US price.
  const usByDate = {}
  for (const row of rows) {
    if (row.iso_a3 === "USA") usByDate[row.date] = Number(row.local_price)
  }
  for (const country of Object.values(countries)) {
    for (const point of country.history) {
      const base = usByDate[point.date]
      point.impliedPpp = base && point.localPrice ? roundTo(point.localPrice / base, 6) : null
    }
    if (country.latest) {
      const base = usByDate[country.latest.date]
      country.latest.impliedPpp = base && country.latest.localPrice ? roundTo(country.latest.localPrice / base, 6) : null
    }
  }

  if (Object.keys(countries).length < 50) {
    throw new Error(`Expected ~54 Big Mac countries, got ${Object.keys(countries).length}`)
  }

  const payload = {
    metadata: {
      source: "The Economist Big Mac Index",
      sourceUrl: "https://github.com/TheEconomist/big-mac-data",
      csvUrl: BIG_MAC_CSV,
      license: "MIT",
      licenseUrl: "https://opensource.org/licenses/MIT",
      attribution:
        "The Economist, Big Mac Index. Historical local prices, dollar prices, and implied PPP. Licensed MIT via TheEconomist/big-mac-data.",
      generatedAt: new Date().toISOString(),
      latestDate,
      countryCount: Object.keys(countries).length,
      notes:
        "Implied PPP is the local Big Mac price divided by the United States local price on the same release date. usdRaw is the raw dollar valuation versus the US dollar (negative = undervalued).",
    },
    countries,
  }

  const outPath = path.join(ROOT, "public/data/big-mac-index.json")
  writeFileSync(outPath, `${JSON.stringify(payload)}\n`)
  console.log(`Wrote ${outPath} (${payload.metadata.countryCount} countries, latest ${latestDate})`)
  return payload
}

async function main() {
  await buildWorldBank()
  await buildBigMac()
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
