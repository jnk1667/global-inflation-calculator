#!/usr/bin/env node
/**
 * Refresh the eight currency CPI series and the matching measure files.
 *
 *   pnpm data:update
 *
 * Every request is a public file or a keyless API. No FRED, BLS, Eurostat,
 * or statistics-office key is required. Run it from the repository root.
 *
 * Full calendar years are the average of the published monthly or quarterly
 * index observations (the official annual average). Where the agency also
 * publishes that annual average, the published figure is used. The current
 * calendar year is not a forecast and is not annualised: its value is the
 * latest published index, which is how the BLS CPI inflation calculator
 * represents "today". That year is flagged partial, not projected. 2025 is
 * a completed year of actual data. US CPI-U has no October 2025 index
 * (BLS did not publish that month); the 2025 average uses the 11 published
 * months.
 *
 * Scheduling is intentionally not wired up. A later change can run this
 * command once a month, after the US CPI release (usually the second week
 * of the following month; the November 2026 release was 10 December 2026
 * and the next is 13 January 2027), from a GitHub Action that commits the
 * JSON and opens a pull request. A Vercel Cron has nowhere to write the
 * committed JSON, so a git-based Action is the fit.
 */

import { execFileSync } from "node:child_process"
import { readFileSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const USER_AGENT = "globalinflationcalculator-data-update/1.0 (+https://www.globalinflationcalculator.com)"
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
]
const ONS_MONTH = {
  JAN: 1,
  FEB: 2,
  MAR: 3,
  APR: 4,
  MAY: 5,
  JUN: 6,
  JUL: 7,
  AUG: 8,
  SEP: 9,
  OCT: 10,
  NOV: 11,
  DEC: 12,
}

const fetchedAt = new Date().toISOString()
const calendarYear = new Date().getUTCFullYear()

function roundTo(value, digits) {
  const factor = 10 ** digits
  return Math.round((value + Number.EPSILON) * factor) / factor
}

async function fetchText(url, options = {}) {
  let lastError
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const response = await fetch(url, {
        ...options,
        headers: { "User-Agent": USER_AGENT, Accept: "*/*", ...(options.headers || {}) },
        signal: AbortSignal.timeout(options.timeoutMs || 120000),
      })
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} for ${url}`)
      }
      return await response.text()
    } catch (error) {
      lastError = error
      if (attempt < 3) await new Promise((resolve) => setTimeout(resolve, 1000 * attempt))
    }
  }
  throw lastError
}

async function fetchJson(url, options) {
  return JSON.parse(await fetchText(url, options))
}

function readJson(relativePath) {
  return JSON.parse(readFileSync(path.join(ROOT, relativePath), "utf8"))
}

function writeJson(relativePath, value) {
  writeFileSync(path.join(ROOT, relativePath), `${JSON.stringify(value, null, 2)}\n`)
}

function monthPeriod(year, month) {
  return `${year}-${String(month).padStart(2, "0")}`
}

function periodLabel(point) {
  if (point.frequency === "quarterly") return `Q${point.sub} ${point.year}`
  return `${MONTHS[point.sub - 1]} ${point.year}`
}

/**
 * Turn monthly or quarterly observations into one index per calendar year.
 * points: {year, sub, value, period, frequency}
 */
function buildAnnual(points, { publishedAnnual = null } = {}) {
  const sorted = [...points].sort((a, b) => a.period.localeCompare(b.period))
  const byYear = new Map()
  for (const point of sorted) {
    if (!byYear.has(point.year)) byYear.set(point.year, [])
    byYear.get(point.year).push(point)
  }

  const indexByYear = {}
  const gaps = []
  let partial = null
  const latestPoint = sorted[sorted.length - 1]

  for (const year of [...byYear.keys()].sort((a, b) => a - b)) {
    const observations = byYear.get(year).sort((a, b) => a.sub - b.sub)
    const frequency = observations[0].frequency
    const expected = frequency === "quarterly" ? 4 : 12
    const present = new Set(observations.map((point) => point.sub))
    const incomplete = observations.length < expected
    const latestInYear = observations[observations.length - 1]
    if (year === calendarYear && incomplete) {
      indexByYear[year] = latestInYear.value
      partial = latestInYear
    } else if (publishedAnnual && publishedAnnual[year] != null && year < calendarYear) {
      indexByYear[year] = publishedAnnual[year]
    } else {
      indexByYear[year] = observations.reduce((sum, point) => sum + point.value, 0) / observations.length
    }
    // Months after the latest release are not gaps. A missing month before that release is.
    const lastSub = year === calendarYear && incomplete ? latestInYear.sub : expected
    for (let sub = 1; sub <= lastSub; sub++) {
      if (!present.has(sub)) {
        gaps.push(frequency === "quarterly" ? `${year}-Q${sub}` : monthPeriod(year, sub))
      }
    }
  }

  const previous = latestPoint
    ? sorted.find((point) => point.year === latestPoint.year - 1 && point.sub === latestPoint.sub)
    : null
  const annualRate = previous ? (latestPoint.value / previous.value - 1) * 100 : null

  return { indexByYear, gaps, partial, latestPoint, annualRate }
}

function applyFactors(existing, indexByYear) {
  const officialYears = Object.keys(indexByYear)
    .map(Number)
    .sort((a, b) => a - b)
  const splice = officialYears[0]
  const old = existing.data || {}
  const fileYears = Object.keys(old)
    .map(Number)
    .filter((year) => Number.isFinite(year))
  const fileStart = Math.min(...fileYears)
  const data = {}

  if (old[String(splice)] == null) {
    if (indexByYear[fileStart] == null) {
      throw new Error(`Cannot link ${existing.currency || "series"}: official data starts at ${splice}, file at ${fileStart}`)
    }
    const anchor = Number(old[String(fileStart)])
    for (const year of officialYears) {
      if (year < fileStart) continue
      data[String(year)] = roundTo((indexByYear[year] / indexByYear[fileStart]) * anchor, 6)
    }
  } else {
    const anchor = Number(old[String(splice)])
    for (const [year, value] of Object.entries(old)) {
      if (Number(year) < splice) data[year] = value
    }
    for (const year of officialYears) {
      data[String(year)] = roundTo((indexByYear[year] / indexByYear[splice]) * anchor, 6)
    }
  }

  const sorted = {}
  for (const year of Object.keys(data).sort((a, b) => Number(a) - Number(b))) sorted[year] = data[year]
  return sorted
}

function writeCurrencyFile(relativePath, built, profile) {
  const existing = readJson(relativePath)
  const data = applyFactors(existing, built.indexByYear)
  const years = Object.keys(data).map(Number)
  existing.data = data
  existing.earliest = Math.min(...years)
  existing.latest = Math.max(...years)
  if ("endYear" in existing) existing.endYear = existing.latest
  if ("startYear" in existing) existing.startYear = existing.earliest
  existing.lastUpdated = fetchedAt
  existing.source = profile.source
  existing.seriesMeta = {
    frequency: built.latestPoint.frequency,
    indexBase: profile.indexBase,
    latestPeriod: built.latestPoint.period,
    latestPeriodLabel: periodLabel(built.latestPoint),
    latestIndex: roundTo(built.latestPoint.value, 4),
    partialYear: built.partial ? built.partial.year : null,
    partialMethod: built.partial ? "latest_published_period" : null,
    annualRatePercent: built.displayRate,
    gaps: built.gaps.filter((gap) => gap.startsWith(String(calendarYear - 1)) || gap.startsWith(String(calendarYear))),
    methodology:
      "Completed years use the average of published index observations (or the agency's published annual average when one is released). The current year uses the latest published index, not a forecast and not an annualised rate. Factors before the official series starts are the previous file, ratio-linked at the first official year.",
    sourceUrl: profile.sourceUrl,
  }
  writeJson(relativePath, existing)
  return existing
}

function writeMeasureFile(relativePath, built, profile) {
  const existing = readJson(relativePath)
  const years = Object.keys(built.indexByYear)
    .map(Number)
    .sort((a, b) => a - b)
  const first = years[0]
  const firstIndex = built.indexByYear[first]
  const data = {}
  for (const year of years) {
    const index = built.indexByYear[year]
    const prior = built.indexByYear[year - 1]
    const isPartial = built.partial && year === built.partial.year
    const yoy = isPartial
      ? built.displayRate
      : prior
        ? roundTo((index / prior - 1) * 100, 2)
        : null
    const entry = {
      index_value: roundTo(index, 4),
      inflation_factor: roundTo(index / firstIndex, 6),
      year_over_year_change: yoy,
    }
    if (isPartial) {
      entry.is_partial = true
      entry.is_projection = false
      entry.partial_method = "latest_published_period"
      entry.latest_period = built.partial.period
      entry.notes = `Latest published ${periodLabel(built.partial)} index. Not a full-year average and not a forecast.`
    }
    data[String(year)] = entry
  }

  existing.data = data
  existing.source = profile.source
  existing.last_updated = fetchedAt
  const earliestType = typeof existing.earliest_year
  existing.earliest_year = earliestType === "number" ? first : String(first)
  existing.latest_year = typeof existing.latest_year === "number" ? years[years.length - 1] : String(years[years.length - 1])
  existing.total_years = years.length
  if ("base_year" in existing) existing.base_year = first
  if ("base_value" in existing) existing.base_value = roundTo(firstIndex, 4)
  writeJson(relativePath, existing)
}

function writeSimpleFactorFile(relativePath, built) {
  const existing = readJson(relativePath)
  const data = applyFactors({ currency: path.basename(relativePath), data: existing.data }, built.indexByYear)
  existing.data = data
  existing.lastUpdated = fetchedAt
  const years = Object.keys(data).map(Number)
  if ("baseYear" in existing) existing.baseYear = Math.min(...years)
  if ("latest" in existing) existing.latest = Math.max(...years)
  writeJson(relativePath, existing)
}

function parseFred(csv) {
  const lines = csv.trim().split(/\r?\n/).slice(1)
  const points = []
  for (const line of lines) {
    const [date, raw] = line.split(",")
    if (!date || !raw || raw === ".") continue
    const [year, month] = date.split("-").map(Number)
    points.push({
      year,
      sub: month,
      period: monthPeriod(year, month),
      value: Number(raw),
      frequency: "monthly",
    })
  }
  return points
}

function asQuarterly(points) {
  return points.map((point) => {
    const quarter = Math.floor((point.sub - 1) / 3) + 1
    return { ...point, sub: quarter, period: `${point.year}-Q${quarter}`, frequency: "quarterly" }
  })
}

async function fetchFred(seriesId) {
  const csv = await fetchText(`https://fred.stlouisfed.org/graph/fredgraph.csv?id=${seriesId}`)
  const points = parseFred(csv)
  if (points.length < 12) throw new Error(`FRED ${seriesId} returned ${points.length} points`)
  return points
}

function parseOns(csv) {
  const lines = csv.trim().split(/\r?\n/)
  const title = lines[0]?.split('","')[1]?.replace(/"$/, "") || ""
  const annual = {}
  const monthly = []
  let releaseDate = ""
  let nextRelease = ""
  for (const line of lines) {
    const match = line.match(/^"([^"]*)","?([^"]*)"?$/)
    if (!match) continue
    const label = match[1]
    const raw = match[2]
    if (label === "Release date") releaseDate = raw
    if (label === "Next release") nextRelease = raw
    if (!raw || Number.isNaN(Number(raw))) continue
    if (/^\d{4}$/.test(label)) {
      annual[Number(label)] = Number(raw)
      continue
    }
    const monthMatch = label.match(/^(\d{4}) ([A-Z]{3})$/)
    if (monthMatch && ONS_MONTH[monthMatch[2]]) {
      const year = Number(monthMatch[1])
      const sub = ONS_MONTH[monthMatch[2]]
      monthly.push({ year, sub, period: monthPeriod(year, sub), value: Number(raw), frequency: "monthly" })
    }
  }
  return { title, annual, monthly, releaseDate, nextRelease }
}

async function fetchOns(cdid) {
  const csv = await fetchText(
    `https://www.ons.gov.uk/generator?format=csv&uri=/economy/inflationandpriceindices/timeseries/${cdid.toLowerCase()}/mm23`,
  )
  return parseOns(csv)
}

function parseEurostat(payload) {
  const timeDimension = payload.id[payload.id.length - 1]
  const timeIndex = payload.dimension[timeDimension].category.index
  const ordered = Object.entries(timeIndex).sort((a, b) => a[1] - b[1])
  const points = []
  for (const [label, index] of ordered) {
    const raw = payload.value[String(index)]
    if (raw == null || raw === ":") continue
    const match = String(label).match(/^(\d{4})-(\d{2})$/)
    if (!match) continue
    points.push({
      year: Number(match[1]),
      sub: Number(match[2]),
      period: `${match[1]}-${match[2]}`,
      value: Number(raw),
      frequency: "monthly",
    })
  }
  return { updated: payload.updated, points }
}

async function fetchEurostat(coicop, unit) {
  const url =
    "https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/prc_hicp_minr?format=JSON&lang=EN" +
    `&geo=EA&unit=${unit}&coicop18=${encodeURIComponent(coicop)}`
  const payload = await fetchJson(url)
  return parseEurostat(payload)
}

function parseAbs(csv) {
  const lines = csv.trim().split(/\r?\n/)
  const header = splitCsv(lines[0])
  const periodIndex = header.indexOf("TIME_PERIOD")
  const valueIndex = header.indexOf("OBS_VALUE")
  const baseIndex = header.indexOf("BASE_PERIOD")
  const points = []
  let indexBase = ""
  for (const line of lines.slice(1)) {
    const cells = splitCsv(line)
    const period = cells[periodIndex]
    const raw = cells[valueIndex]
    if (!period || !raw) continue
    if (!indexBase && baseIndex >= 0) indexBase = cells[baseIndex] || ""
    const quarter = period.match(/^(\d{4})-Q([1-4])$/)
    const month = period.match(/^(\d{4})-(\d{2})$/)
    if (quarter) {
      points.push({
        year: Number(quarter[1]),
        sub: Number(quarter[2]),
        period,
        value: Number(raw),
        frequency: "quarterly",
      })
    } else if (month) {
      points.push({
        year: Number(month[1]),
        sub: Number(month[2]),
        period,
        value: Number(raw),
        frequency: "monthly",
      })
    }
  }
  return { points, indexBase }
}

function splitCsv(line) {
  const cells = []
  let current = ""
  let quoted = false
  for (const char of line) {
    if (char === '"') {
      quoted = !quoted
    } else if (char === "," && !quoted) {
      cells.push(current)
      current = ""
    } else {
      current += char
    }
  }
  cells.push(current)
  return cells
}

async function fetchAbs(frequency, startPeriod) {
  const key = `1.10001.10.50.${frequency}`
  const url =
    `https://data.api.abs.gov.au/rest/data/ABS,CPI,2.0.0/${key}` +
    `?startPeriod=${startPeriod}&format=csvfilewithlabels`
  return parseAbs(await fetchText(url))
}

async function fetchStatCan(vectorId) {
  const payload = await fetchJson("https://www150.statcan.gc.ca/t1/wds/rest/getDataFromVectorsAndLatestNPeriods", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify([{ vectorId, latestN: 1400 }]),
    timeoutMs: 120000,
  })
  const points = []
  for (const row of payload[0].object.vectorDataPoint) {
    if (row.value == null || !Number.isFinite(Number(row.value))) continue
    const [year, month] = row.refPer.split("-").map(Number)
    points.push({
      year,
      sub: month,
      period: monthPeriod(year, month),
      value: Number(row.value),
      frequency: "monthly",
    })
  }
  return points
}

async function fetchJapan(indicatorCode) {
  const url =
    "https://dashboard.e-stat.go.jp/api/1.0/Json/getData?Lang=EN" +
    `&IndicatorCode=${indicatorCode}&RegionCode=00000`
  const payload = await fetchJson(url, { timeoutMs: 120000 })
  const rows = payload.GET_STATS.STATISTICAL_DATA.DATA_INF.DATA_OBJ
  const points = []
  for (const row of rows) {
    const value = row.VALUE
    if (value["@cycle"] !== "1" || value["@isSeasonal"] !== "1") continue
    const match = String(value["@time"]).match(/^(\d{4})(\d{2})00$/)
    if (!match) continue
    const year = Number(match[1])
    const sub = Number(match[2])
    if (sub < 1 || sub > 12) continue
    points.push({
      year,
      sub,
      period: monthPeriod(year, sub),
      value: Number(value.$),
      frequency: "monthly",
    })
  }
  const unique = new Map()
  for (const point of points) unique.set(point.period, point)
  return [...unique.values()]
}

function parseNz(csv) {
  const lines = csv.trim().split(/\r?\n/)
  const header = splitCsv(lines[0])
  const seriesIndex = header.indexOf("Series_reference")
  const periodIndex = header.indexOf("Period")
  const valueIndex = header.indexOf("Data_value")
  const points = []
  for (const line of lines.slice(1)) {
    const cells = splitCsv(line)
    if (cells[seriesIndex] !== "CPIQ.SE9A") continue
    const match = cells[periodIndex]?.match(/^(\d{4})\.(03|06|09|12)$/)
    if (!match) continue
    const quarter = { "03": 1, "06": 2, "09": 3, 12: 4 }[match[2]]
    const value = Number(cells[valueIndex])
    if (!Number.isFinite(value) || value <= 0) continue
    points.push({
      year: Number(match[1]),
      sub: quarter,
      period: `${match[1]}-Q${quarter}`,
      value,
      frequency: "quarterly",
    })
  }
  return points
}

async function fetchSwiss() {
  const file = path.join(tmpdir(), `lik25b25-${Date.now()}.xlsx`)
  const bytes = await fetch(await swissWorkbookUrl(), {
    headers: { "User-Agent": USER_AGENT },
    signal: AbortSignal.timeout(120000),
  })
  if (!bytes.ok) throw new Error(`Swiss CPI workbook HTTP ${bytes.status}`)
  writeFileSync(file, Buffer.from(await bytes.arrayBuffer()))
  const json = execFileSync("python3", [path.join(ROOT, "scripts", "read-swiss-cpi.py"), file], {
    encoding: "utf8",
    maxBuffer: 20 * 1024 * 1024,
  })
  return JSON.parse(json).map((point) => {
    const [year, month] = point.period.split("-").map(Number)
    return { year, sub: month, period: point.period, value: point.value, frequency: "monthly" }
  })
}

async function swissWorkbookUrl() {
  const payload = await fetchJson(
    "https://ckan.opendata.swiss/api/3/action/package_search?q=LIK25B25&rows=5",
  )
  for (const item of payload.result.results) {
    if (!String(item.name).includes("lik-dezember")) continue
    for (const resource of item.resources) {
      const name = typeof resource.name === "string" ? resource.name : resource.name?.en || ""
      if (resource.format === "XLS" && name.startsWith("CPI (december")) return resource.url
    }
  }
  throw new Error("Could not find the English FSO LIK25B25 workbook")
}

function withDisplayRate(built, officialRate) {
  const rounded = built.annualRate == null ? null : roundTo(built.annualRate, 1)
  built.displayRate = officialRate == null ? rounded : officialRate
  return built
}

function statusFrom(profile, built, file) {
  const partial = Boolean(built.partial)
  const label = periodLabel(built.partial || built.latestPoint)
  return {
    source: profile.source,
    sourceUrl: profile.sourceUrl,
    lastFetch: fetchedAt,
    status: "active",
    latestPeriod: label,
    periodEnd: (built.partial || built.latestPoint).period,
    annualRate: built.displayRate == null ? null : `${built.displayRate.toFixed(1)}%`,
    partial,
    partialMethod: partial ? "latest_published_period" : null,
    partialNote: partial
      ? `${built.partial.year} uses the ${label} index, not a full-year average or a forecast.`
      : null,
    frequency: built.latestPoint.frequency,
    indexLevel: roundTo((built.partial || built.latestPoint).value, 4),
    indexBase: profile.indexBase,
    earliestYear: file.earliest,
    latestYear: file.latest,
    note: profile.note || null,
  }
}

async function tryEurostatMeasure(measure, codes) {
  for (const code of codes) {
    try {
      const parsed = await fetchEurostat(code, "I15")
      if (parsed.points.length > 100) {
        const built = withDisplayRate(buildAnnual(parsed.points), null)
        writeMeasureFile(`public/data/measures/eur-${measure}.json`, built, {
          source: "Eurostat",
          sourceUrl: "https://ec.europa.eu/eurostat/web/hicp",
        })
        console.log(`   eur ${measure} (${code}): ${parsed.points.at(-1).period}`)
        return
      }
    } catch (error) {
      console.log(`   eur ${measure} ${code} skipped: ${error.message}`)
    }
  }
  console.log(`   eur ${measure} left unchanged`)
}

async function main() {
  console.log(`CPI refresh ${fetchedAt}`)
  const summaries = []

  console.log("USD  FRED CPIAUCNS (BLS CPI-U, not seasonally adjusted)")
  const usdPoints = await fetchFred("CPIAUCNS")
  const usdBuilt = withDisplayRate(buildAnnual(usdPoints), null)
  let blsNovember = null
  try {
    const bls = await fetchJson("https://api.bls.gov/publicAPI/v1/timeseries/data/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ seriesid: ["CUUR0000SA0"], startyear: String(calendarYear), endyear: String(calendarYear) }),
    })
    const latest = bls.Results.series[0].data.find((row) => row.latest === "true" || row.period === `M${String(usdBuilt.latestPoint.sub).padStart(2, "0")}`)
    blsNovember = latest ? Number(latest.value) : null
    if (blsNovember != null && Math.abs(blsNovember - usdBuilt.latestPoint.value) > 0.02) {
      throw new Error(`FRED ${usdBuilt.latestPoint.value} disagrees with BLS ${blsNovember}`)
    }
  } catch (error) {
    console.log(`   BLS cross-check warning: ${error.message}`)
  }
  const usdProfile = {
    source: "US Bureau of Labor Statistics",
    sourceUrl: "https://www.bls.gov/cpi/",
    indexBase: "1982-84=100",
    note: blsNovember == null ? null : `BLS CUUR0000SA0 latest index ${blsNovember}.`,
  }
  const usdFile = writeCurrencyFile("public/data/usd-inflation.json", usdBuilt, usdProfile)
  writeMeasureFile("public/data/measures/usd-cpi.json", usdBuilt, usdProfile)
  summaries.push(["USD", statusFrom(usdProfile, usdBuilt, usdFile)])

  const usMeasures = [
    ["core_cpi", "CPILFESL", "monthly", "US Bureau of Labor Statistics core CPI via FRED CPILFESL"],
    ["chained_cpi", "SUUR0000SA0", "monthly", "US Bureau of Labor Statistics C-CPI-U via FRED SUUR0000SA0"],
    ["pce", "PCEPI", "monthly", "Bureau of Economic Analysis PCE price index via FRED PCEPI"],
    ["core_pce", "PCEPILFE", "monthly", "Bureau of Economic Analysis core PCE via FRED PCEPILFE"],
    ["ppi", "PPIACO", "monthly", "US Bureau of Labor Statistics PPI via FRED PPIACO"],
    ["gdp_deflator", "GDPDEF", "quarterly", "Bureau of Economic Analysis GDP deflator via FRED GDPDEF"],
  ]
  for (const [measure, seriesId, frequency, source] of usMeasures) {
    try {
      let points = await fetchFred(seriesId)
      if (frequency === "quarterly") points = asQuarterly(points)
      const built = withDisplayRate(buildAnnual(points), null)
      const profile = { source, sourceUrl: `https://fred.stlouisfed.org/series/${seriesId}`, indexBase: "FRED" }
      writeMeasureFile(`public/data/measures/usd-${measure}.json`, built, profile)
      if (measure === "pce") writeSimpleFactorFile("public/data/pce-inflation.json", built)
      if (measure === "core_pce") writeSimpleFactorFile("public/data/core-pce-inflation.json", built)
      console.log(`   usd ${measure}: ${built.latestPoint.period} ${built.displayRate}%`)
    } catch (error) {
      console.log(`   usd ${measure} left unchanged: ${error.message}`)
    }
  }

  console.log("GBP  ONS CPI D7BT")
  const onsCpi = await fetchOns("d7bt")
  const onsRate = await fetchOns("d7g7")
  const gbpBuilt = withDisplayRate(buildAnnual(onsCpi.monthly, { publishedAnnual: onsCpi.annual }), null)
  const latestRate = onsRate.monthly.find((point) => point.period === gbpBuilt.latestPoint.period)
  if (latestRate) gbpBuilt.displayRate = latestRate.value
  const gbpProfile = {
    source: "UK Office for National Statistics (ONS)",
    sourceUrl: "https://www.ons.gov.uk/economy/inflationandpriceindices",
    indexBase: "2015=100",
    note: `ONS release ${onsCpi.releaseDate}; next release ${onsCpi.nextRelease}.`,
  }
  const gbpFile = writeCurrencyFile("public/data/gbp-inflation.json", gbpBuilt, gbpProfile)
  writeMeasureFile("public/data/measures/gbp-cpi.json", gbpBuilt, gbpProfile)
  summaries.push(["GBP", statusFrom(gbpProfile, gbpBuilt, gbpFile)])
  for (const [measure, cdid, titlePattern] of [
    ["cpih", "l522", /CPIH INDEX/i],
    ["rpi", "chaw", /RPI|Retail Prices Index/i],
    ["core_cpi", "dko8", /excluding|food, energy, alcohol and tobacco/i],
  ]) {
    try {
      const parsed = await fetchOns(cdid)
      if (!titlePattern.test(parsed.title) || parsed.monthly.length < 24) {
        console.log(`   gbp ${measure} skipped (${parsed.title || "no title"})`)
        continue
      }
      const built = withDisplayRate(buildAnnual(parsed.monthly, { publishedAnnual: parsed.annual }), null)
      writeMeasureFile(`public/data/measures/gbp-${measure}.json`, built, gbpProfile)
      console.log(`   gbp ${measure}: ${built.latestPoint.period}`)
    } catch (error) {
      console.log(`   gbp ${measure} left unchanged: ${error.message}`)
    }
  }

  console.log("EUR  Eurostat HICP prc_hicp_minr")
  const hicp = await fetchEurostat("TOTAL", "I15")
  const hicpRates = await fetchEurostat("TOTAL", "RCH_A")
  const eurBuilt = withDisplayRate(buildAnnual(hicp.points), null)
  const eurRate = hicpRates.points.find((point) => point.period === eurBuilt.latestPoint.period)
  if (eurRate) eurBuilt.displayRate = eurRate.value
  const laterRate = hicpRates.points.filter((point) => point.period > eurBuilt.latestPoint.period).at(-1)
  const eurProfile = {
    source: "Eurostat",
    sourceUrl: "https://ec.europa.eu/eurostat/web/hicp",
    indexBase: "2015=100",
    note: laterRate
      ? `Index published through ${eurBuilt.latestPoint.period}. Later flash annual rate ${laterRate.value}% for ${laterRate.period} (dataset updated ${hicp.updated}).`
      : `Eurostat dataset updated ${hicp.updated}.`,
  }
  const eurFile = writeCurrencyFile("public/data/eur-inflation.json", eurBuilt, eurProfile)
  writeMeasureFile("public/data/measures/eur-hicp.json", eurBuilt, eurProfile)
  summaries.push(["EUR", statusFrom(eurProfile, eurBuilt, eurFile)])
  await tryEurostatMeasure("core_hicp", ["TOT_X_NRG_FOOD", "TOT_X_NRG_FOOD_NP"])
  await tryEurostatMeasure("services_hicp", ["SERV"])
  await tryEurostatMeasure("goods_hicp", ["GOOD", "GD"])

  console.log("CAD  Statistics Canada vector v41690973")
  const cadPoints = await fetchStatCan(41690973)
  const cadBuilt = withDisplayRate(buildAnnual(cadPoints), null)
  const cadProfile = {
    source: "Statistics Canada",
    sourceUrl: "https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1810000401",
    indexBase: "2002=100",
  }
  const cadFile = writeCurrencyFile("public/data/cad-inflation.json", cadBuilt, cadProfile)
  writeMeasureFile("public/data/measures/cad-cpi.json", cadBuilt, cadProfile)
  summaries.push(["CAD", statusFrom(cadProfile, cadBuilt, cadFile)])

  console.log("AUD  ABS CPI quarterly history plus monthly index")
  const absQuarterly = await fetchAbs("Q", "1948-Q1")
  const absMonthly = await fetchAbs("M", "2020-01")
  const quarterlyBuilt = buildAnnual(absQuarterly.points)
  const monthlyBuilt = buildAnnual(absMonthly.points)
  const audIndex = { ...quarterlyBuilt.indexByYear }
  for (const [year, value] of Object.entries(monthlyBuilt.indexByYear)) {
    const numericYear = Number(year)
    const monthCount = absMonthly.points.filter((point) => point.year === numericYear).length
    if (numericYear === calendarYear || monthCount >= 12) audIndex[numericYear] = value
  }
  const audBuilt = withDisplayRate(
    {
      indexByYear: audIndex,
      gaps: monthlyBuilt.gaps,
      partial: monthlyBuilt.partial || quarterlyBuilt.partial,
      latestPoint: monthlyBuilt.latestPoint.period > quarterlyBuilt.latestPoint.period
        ? monthlyBuilt.latestPoint
        : quarterlyBuilt.latestPoint,
      annualRate: monthlyBuilt.annualRate ?? quarterlyBuilt.annualRate,
    },
    null,
  )
  const audProfile = {
    source: "Australian Bureau of Statistics",
    sourceUrl: "https://www.abs.gov.au/statistics/economy/price-indexes-and-inflation/consumer-price-index-australia",
    indexBase: absMonthly.indexBase || absQuarterly.indexBase || "ABS CPI index",
  }
  const audFile = writeCurrencyFile("public/data/aud-inflation.json", audBuilt, audProfile)
  writeMeasureFile("public/data/measures/aud-cpi.json", audBuilt, audProfile)
  summaries.push(["AUD", statusFrom(audProfile, audBuilt, audFile)])

  console.log("CHF  Swiss FSO LIK25B25")
  const chfPoints = await fetchSwiss()
  const chfBuilt = withDisplayRate(buildAnnual(chfPoints), null)
  const chfProfile = {
    source: "Swiss Federal Statistical Office",
    sourceUrl: "https://www.bfs.admin.ch/bfs/en/home/statistics/prices/consumer-price-index.html",
    indexBase: "December 2025=100",
  }
  const chfFile = writeCurrencyFile("public/data/chf-inflation.json", chfBuilt, chfProfile)
  writeMeasureFile("public/data/measures/chf-cpi.json", chfBuilt, chfProfile)
  summaries.push(["CHF", statusFrom(chfProfile, chfBuilt, chfFile)])

  console.log("JPY  Statistics Bureau of Japan via Statistics Dashboard")
  const jpyPoints = await fetchJapan("0703010601010090000")
  const jpyBuilt = withDisplayRate(buildAnnual(jpyPoints), null)
  try {
    const jpyRates = await fetchJapan("0703010601010030000")
    const official = jpyRates.find((point) => point.period === jpyBuilt.latestPoint.period)
    if (official) jpyBuilt.displayRate = official.value
  } catch (error) {
    console.log(`   Japan published rate unavailable, using the index ratio: ${error.message}`)
  }
  const jpyProfile = {
    source: "Statistics Bureau of Japan",
    sourceUrl: "https://www.stat.go.jp/english/data/cpi/index.html",
    indexBase: "2025=100",
  }
  const jpyFile = writeCurrencyFile("public/data/jpy-inflation.json", jpyBuilt, jpyProfile)
  writeMeasureFile("public/data/measures/jpy-cpi.json", jpyBuilt, jpyProfile)
  summaries.push(["JPY", statusFrom(jpyProfile, jpyBuilt, jpyFile)])

  console.log("NZD  Stats NZ CPIQ.SE9A")
  const nzCsv = await fetchText(
    "https://www.stats.govt.nz/assets/Uploads/Consumers-price-index/Consumers-price-index-September-2026-quarter/Download-data/consumers-price-index-september-2026-quarter-index-numbers.csv",
  )
  const nzdBuilt = withDisplayRate(buildAnnual(parseNz(nzCsv)), null)
  const nzdProfile = {
    source: "Stats NZ",
    sourceUrl:
      "https://www.stats.govt.nz/information-releases/consumers-price-index-september-2026-quarter/",
    indexBase: "June 2017 quarter=1000",
  }
  const nzdFile = writeCurrencyFile("public/data/nzd-inflation.json", nzdBuilt, nzdProfile)
  writeMeasureFile("public/data/measures/nzd-cpi.json", nzdBuilt, nzdProfile)
  summaries.push(["NZD", statusFrom(nzdProfile, nzdBuilt, nzdFile)])

  const lastUpdated = readJson("public/data/last-updated.json")
  lastUpdated.lastUpdate = fetchedAt
  lastUpdated.autoUpdateEnabled = false
  lastUpdated.nextScheduledUpdate = null
  lastUpdated.updateFrequency = "monthly, manual (pnpm data:update)"
  lastUpdated.currentMonth = MONTHS[new Date(fetchedAt).getUTCMonth()]
  lastUpdated.currentYear = calendarYear
  lastUpdated.scheduleNote =
    "No cron is configured. Run pnpm data:update after each month's CPI releases. A later change can run that command from a GitHub Action and open a pull request; the US CPI release that follows this refresh is 13 January 2027."
  lastUpdated.methodology = {
    fullYear:
      "Arithmetic mean of the published monthly or quarterly index observations. Where the agency publishes an annual average (ONS), that published average is used. A finished year with a month the agency never published, such as US CPI-U October 2025, averages the published months only.",
    partialYear:
      "The current calendar year stores the latest published index, not a year-to-date average and not an annualised or forecast rate. The BLS CPI inflation calculator uses the same choice for the current year. The year is actual partial data (is_partial), not a projection. 2025 is a completed year.",
  }
  lastUpdated.dataStatus = Object.fromEntries(summaries)
  writeJson("public/data/last-updated.json", lastUpdated)

  const usd2000 = usdBuilt.indexByYear[2000]
  const dollars = (100 * usdBuilt.latestPoint.value) / usd2000
  console.log("\nSPOT CHECKS")
  console.log(`USD ${usdBuilt.latestPoint.period} index ${usdBuilt.latestPoint.value} (BLS ${blsNovember ?? "n/a"})`)
  console.log(`USD 2000 annual average ${roundTo(usd2000, 3)}; $100 in 2000 -> latest month = $${roundTo(dollars, 2)}`)
  console.log(`USD 2025 annual average ${roundTo(usdBuilt.indexByYear[2025], 3)}; gaps ${usdBuilt.gaps.filter((gap) => gap.startsWith("2025")).join(", ") || "none"}`)
  console.log(`CHF 2024 factor ${chfFile.data["2024"]}  2025 factor ${chfFile.data["2025"]}  2026 factor ${chfFile.data["2026"]}`)
  for (const [code, status] of summaries) {
    console.log(`${code.padEnd(4)} ${status.latestPeriod.padEnd(16)} ${status.annualRate.padEnd(8)} ${status.source}`)
  }

  if (!(usd2000 > 170 && usd2000 < 175)) throw new Error(`Unexpected US CPI 2000 annual average ${usd2000}`)
  if (!(dollars > 185 && dollars < 210)) throw new Error(`$100 in 2000 looks inconsistent: $${dollars}`)
  if (chfFile.data["2024"] === chfFile.data["2025"]) throw new Error("CHF 2024 and 2025 factors are still identical")
  if (!usdFile.data["2025"] || !usdFile.data["2026"]) throw new Error("USD is missing 2025 or 2026")
  const usdMeasure = readJson("public/data/measures/usd-cpi.json")
  if (usdMeasure.data["2025"]?.is_projection) throw new Error("2025 is still marked as a projection")
  if (!usdMeasure.data["2026"]?.is_partial) throw new Error("2026 was not flagged as partial actual data")
  if (usdMeasure.data["2026"]?.is_projection) throw new Error("2026 is still marked as a projection")
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
