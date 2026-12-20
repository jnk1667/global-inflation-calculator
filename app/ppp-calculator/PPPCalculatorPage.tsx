"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  ArrowRightLeft,
  BarChart3,
  BookOpen,
  Calculator,
  Copy,
  Download,
  Globe,
  Info,
  Link2,
  TrendingUp,
} from "lucide-react"
import Link from "next/link"
import MarkdownRenderer from "@/components/markdown-renderer"
import ErrorBoundary from "@/components/error-boundary"
import { supabase } from "@/lib/supabase"
import { getCachedContent } from "@/lib/cached-content"
import { dataLastUpdatedDateLabel, dataThroughLine } from "@/lib/data-coverage"
import { ChartFrame, ChartPlot, StatCard } from "@/components/charts/chart-frame"
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Legend, ResponsiveContainer } from "recharts"
import { Tooltip } from "@/components/loose-tooltip"
import {
  CPI_CURRENCY_BY_ISO3,
  DEFAULT_PPP_FROM_COUNTRY,
  DEFAULT_PPP_TO_COUNTRY,
  FEATURED_PPP_PAIRS,
  POPULAR_PPP_COUNTRIES,
  formatMoney,
  formatPct,
  formatPppNumber,
  inflateAmount,
  localizeSaasPrice,
  marketConvert,
  pppConvert,
  valuationVsUsdPct,
  valueForYear,
  type PppMode,
  type SaasRounding,
} from "@/lib/calc/ppp"
import type { BigMacFile, WorldBankCountry, WorldBankPppFile } from "@/lib/ppp/dataset"

const DEFAULT_PPP_ESSAY = `## What Is Purchasing Power Parity?

Imagine you earn $100,000 a year in New York. Your friend earns the equivalent in London. Who is actually better off? The answer is not as straightforward as comparing the numbers, because the same amount of money buys very different things depending on where you live. That is the problem Purchasing Power Parity (PPP) was designed to solve.

PPP compares the real value of money across countries. Instead of converting currencies with today's exchange rate, PPP asks how much you would need to spend in each country to buy the same basket of goods and services.

## Exchange Rates vs. Purchasing Power

When you convert currencies using a market exchange rate, you are measuring what one currency trades for relative to another on financial markets. This rate is influenced by interest rates, investor sentiment, trade flows, and speculation, not by whether a coffee costs $3 in Chicago or £4 in London.

PPP focuses on the cost of goods and services in each country. If a basket that costs $100 in the United States costs £70 in the United Kingdom, then for real purchasing power £70 = $100, regardless of what the exchange rate says.

## How the Calculation Works

Each country is assigned a PPP factor: how many units of local currency buy the same amount as 1 US dollar does in the United States.

**The formula is:**
*Local equivalent = Your amount × (Target country PPP ÷ Source country PPP)*

For example, converting $100,000 to UK purchasing power equivalent uses the published household PPP factors for the selected year. The result is a national-average standard-of-living equivalent, not a market-exchange-rate conversion.

## Why This Matters in Real Life

**Relocating for work.** If you are offered a salary abroad, a PPP conversion tells you whether the offer actually maintains your standard of living.

**Remote work.** Earning a salary set in one economy while living in another can change your real quality of life once local prices are taken into account.

**Comparing salaries across countries.** Two job offers with different headline numbers can be compared once you account for local purchasing power.

**Understanding global economics.** Economists compare the size of economies with PPP-adjusted figures rather than raw exchange rates.

## What PPP Does Not Capture

PPP is a useful lens, but it has limits:

- It uses national averages. London and rural Wales have different costs of living, but both sit under the same UK PPP factor.
- It assumes goods are equivalent. A standard meal may differ in quality or availability across countries.
- It does not fully reflect access to public services such as healthcare or subsidised housing.
- It is updated periodically, not in real time.

*Last updated: ${dataLastUpdatedDateLabel}. ${dataThroughLine("USD")}*`

function sanitizePppEssay(content: string): string {
  return content
    .split("\n")
    .filter((line) => line.trim() !== "---")
    .join("\n")
    .replace(/Last updated:\s*March 2026/gi, `Last updated: ${dataLastUpdatedDateLabel}`)
    .replace(/Last Updated:\s*March 2026/gi, `Last updated: ${dataLastUpdatedDateLabel}`)
}

type SortKey = "name" | "pli" | "householdPpp" | "gdpPpp" | "fx" | "salaryEquivalent"

function downloadFile(filename: string, contents: string, type: string) {
  const blob = new Blob([contents], { type })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

function CountrySelect({
  id,
  label,
  value,
  onChange,
  countries,
}: {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  countries: WorldBankCountry[]
}) {
  const [query, setQuery] = useState("")
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const list = needle
      ? countries.filter(
          (country) =>
            country.name.toLowerCase().includes(needle) ||
            country.iso3.toLowerCase().includes(needle) ||
            country.currency.toLowerCase().includes(needle),
        )
      : countries
    const popular = POPULAR_PPP_COUNTRIES.map((code) => list.find((country) => country.iso3 === code)).filter(
      (country): country is WorldBankCountry => Boolean(country),
    )
    const popularSet = new Set(popular.map((country) => country.iso3))
    const rest = list.filter((country) => !popularSet.has(country.iso3)).sort((a, b) => a.name.localeCompare(b.name))
    return { popular, rest }
  }, [countries, query])

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search country or currency"
        aria-label={`Search ${label.toLowerCase()}`}
      />
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={id}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="max-h-72">
          {filtered.popular.length > 0 && (
            <SelectGroup>
              <SelectLabel>Popular</SelectLabel>
              {filtered.popular.map((country) => (
                <SelectItem key={country.iso3} value={country.iso3}>
                  {country.flag} {country.name}
                </SelectItem>
              ))}
            </SelectGroup>
          )}
          <SelectGroup>
            <SelectLabel>All economies</SelectLabel>
            {filtered.rest.map((country) => (
              <SelectItem key={country.iso3} value={country.iso3}>
                {country.flag} {country.name}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </div>
  )
}

export default function PPPCalculatorPage() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const [amount, setAmount] = useState(searchParams.get("amount") || "100000")
  const [fromCountry, setFromCountry] = useState((searchParams.get("from") || DEFAULT_PPP_FROM_COUNTRY).toUpperCase())
  const [toCountry, setToCountry] = useState((searchParams.get("to") || DEFAULT_PPP_TO_COUNTRY).toUpperCase())
  const [selectedYear, setSelectedYear] = useState(Number(searchParams.get("year") || 2025))
  const [mode, setMode] = useState<PppMode>(searchParams.get("mode") === "gdp" ? "gdp" : "salary")
  const [blogEssay, setBlogEssay] = useState(DEFAULT_PPP_ESSAY)
  const [dataset, setDataset] = useState<WorldBankPppFile | null>(null)
  const [bigMac, setBigMac] = useState<BigMacFile | null>(null)
  const [oecd, setOecd] = useState<{ snapshotDate: string; data: Record<string, { pppRates: Record<string, number>; countryName: string }> } | null>(null)
  const [dataError, setDataError] = useState<string | null>(null)
  const [cpiFrom, setCpiFrom] = useState<Record<string, number> | null>(null)
  const [comboYear, setComboYear] = useState(2015)
  const [comboAmount, setComboAmount] = useState("60000")
  const [tableQuery, setTableQuery] = useState("")
  const [sortKey, setSortKey] = useState<SortKey>("pli")
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc")
  const [saasPrice, setSaasPrice] = useState("29")
  const [saasRounding, setSaasRounding] = useState<SaasRounding>("charm")
  const [copied, setCopied] = useState<string | null>(null)
  const [categoryFiles, setCategoryFiles] = useState<{
    cities?: { cities: { name: string; country: string; metrics: { overall_cost_index: number; food_monthly: number; housing_rent_monthly: number } }[] }
    faostat?: { data: Record<string, { foodCpiIndex?: Record<string, number> }> }
    bis?: { nominalSeries: { country: string; countryName: string; data: Record<string, number> }[] }
    energy?: { countries: Record<string, { energyCPI?: Record<string, number> }> }
  }>({})

  useEffect(() => {
    const from = searchParams.get("from")
    const to = searchParams.get("to")
    const nextAmount = searchParams.get("amount")
    const year = searchParams.get("year")
    const nextMode = searchParams.get("mode")
    if (from) setFromCountry(from.toUpperCase())
    if (to) setToCountry(to.toUpperCase())
    if (nextAmount) setAmount(nextAmount)
    if (year && Number.isFinite(Number(year))) setSelectedYear(Number(year))
    if (nextMode === "gdp" || nextMode === "salary") setMode(nextMode)
  }, [searchParams])

  useEffect(() => {
    const load = async () => {
      try {
        const [wb, mac, oecdRes] = await Promise.all([
          fetch("/data/worldbank-ppp.json"),
          fetch("/data/big-mac-index.json"),
          fetch("/data/oecd-ppp.json"),
        ])
        if (!wb.ok) throw new Error("World Bank PPP data could not be loaded.")
        setDataset(await wb.json())
        if (mac.ok) setBigMac(await mac.json())
        if (oecdRes.ok) {
          const json = await oecdRes.json()
          setOecd({ snapshotDate: json._meta?.snapshotDate ?? "unknown", data: json.data ?? {} })
        }
        const [cities, faostat, bis, energy] = await Promise.all([
          fetch("/data/cost-of-living/cities-complete.json").then((res) => (res.ok ? res.json() : null)),
          fetch("/data/faostat-food-cpi.json").then((res) => (res.ok ? res.json() : null)),
          fetch("/data/bis-property-prices.json").then((res) => (res.ok ? res.json() : null)),
          fetch("/data/energy-prices-international.json").then((res) => (res.ok ? res.json() : null)),
        ])
        setCategoryFiles({ cities, faostat, bis, energy })
      } catch (error) {
        setDataError(error instanceof Error ? error.message : "PPP data could not be loaded.")
      }
    }
    load()
  }, [])

  useEffect(() => {
    const loadBlogContent = async () => {
      try {
        const content = await getCachedContent("ppp_calculator_essay_content", async () => {
          const { data, error } = await supabase.from("seo_content").select("content").eq("id", "ppp_calculator_essay").single()
          if (error || !data?.content) return DEFAULT_PPP_ESSAY
          return sanitizePppEssay(data.content)
        })
        setBlogEssay(sanitizePppEssay(content))
      } catch {
        setBlogEssay(DEFAULT_PPP_ESSAY)
      }
    }
    loadBlogContent()
  }, [])

  const countries = useMemo(() => (dataset ? Object.values(dataset.countries) : []), [dataset])
  const fromInfo = dataset?.countries[fromCountry]
  const toInfo = dataset?.countries[toCountry]
  const latestYear = dataset?.metadata.latestYear ?? 2025

  useEffect(() => {
    const currency = CPI_CURRENCY_BY_ISO3[fromCountry]
    if (!currency) {
      setCpiFrom(null)
      return
    }
    const file = `/data/${currency.toLowerCase()}-inflation.json`
    fetch(file)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => setCpiFrom(json?.data ?? null))
      .catch(() => setCpiFrom(null))
  }, [fromCountry])

  const conversion = useMemo(() => {
    if (!fromInfo || !toInfo) return null
    const numAmount = parseFloat(amount)
    if (!Number.isFinite(numAmount) || numAmount <= 0) return null
    const fromPpp = valueForYear(mode === "salary" ? fromInfo.series.privatePpp : fromInfo.series.gdpPpp, selectedYear)
    const toPpp = valueForYear(mode === "salary" ? toInfo.series.privatePpp : toInfo.series.gdpPpp, selectedYear)
    const fromFx = valueForYear(fromInfo.series.fx, selectedYear)
    const toFx = valueForYear(toInfo.series.fx, selectedYear)
    const toPli = valueForYear(mode === "salary" ? toInfo.series.privatePli : toInfo.series.gdpPli, selectedYear)
    const fromPli = valueForYear(mode === "salary" ? fromInfo.series.privatePli : fromInfo.series.gdpPli, selectedYear)
    if (!fromPpp || !toPpp) return null
    const pppAmount = pppConvert(numAmount, fromPpp.value, toPpp.value)
    const marketAmount = fromFx && toFx ? marketConvert(numAmount, fromFx.value, toFx.value) : null
    const valuation = toPpp && toFx && fromFx ? valuationVsUsdPct(toPpp.value / fromPpp.value, toFx.value / fromFx.value) : null
    return { numAmount, fromPpp, toPpp, fromFx, toFx, toPli, fromPli, pppAmount, marketAmount, valuation }
  }, [amount, fromInfo, toInfo, mode, selectedYear])

  const shareUrl = useMemo(() => {
    const params = new URLSearchParams({
      from: fromCountry,
      to: toCountry,
      amount: String(parseFloat(amount) || 0),
      year: String(selectedYear),
      mode,
    })
    return `https://www.globalinflationcalculator.com/ppp-calculator?${params.toString()}`
  }, [amount, fromCountry, toCountry, selectedYear, mode])

  const syncUrl = useCallback(() => {
    const params = new URLSearchParams({
      from: fromCountry,
      to: toCountry,
      amount: String(parseFloat(amount) || 0),
      year: String(selectedYear),
      mode,
    })
    router.replace(`${pathname}?${params.toString()}`, { scroll: false })
  }, [amount, fromCountry, toCountry, selectedYear, mode, pathname, router])

  useEffect(() => {
    if (!dataset) return
    syncUrl()
  }, [dataset, syncUrl])

  const copyText = async (label: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(label)
      setTimeout(() => setCopied(null), 2000)
    } catch {
      setCopied(null)
    }
  }

  const ranking = useMemo(() => {
    if (!dataset) return []
    const rows = Object.values(dataset.countries)
      .map((country) => {
        const household = valueForYear(country.series.privatePpp, selectedYear)
        const gdp = valueForYear(country.series.gdpPpp, selectedYear)
        const fx = valueForYear(country.series.fx, selectedYear)
        const pli = valueForYear(mode === "salary" ? country.series.privatePli : country.series.gdpPli, selectedYear)
        if (!household && !gdp) return null
        return {
          iso3: country.iso3,
          name: country.name,
          flag: country.flag,
          currency: country.currency,
          symbol: country.currencySymbol,
          year: (mode === "salary" ? household : gdp)?.year ?? country.latest.year,
          householdPpp: household?.value ?? null,
          gdpPpp: gdp?.value ?? null,
          fx: fx?.value ?? null,
          pli: pli?.value ?? null,
          salaryEquivalent: household ? pppConvert(100000, 1, household.value) : null,
        }
      })
      .filter((row): row is NonNullable<typeof row> => row !== null)
    const needle = tableQuery.trim().toLowerCase()
    const filtered = needle
      ? rows.filter((row) => row.name.toLowerCase().includes(needle) || row.iso3.toLowerCase().includes(needle) || row.currency.toLowerCase().includes(needle))
      : rows
    return filtered.sort((a, b) => {
      const left = a[sortKey]
      const right = b[sortKey]
      if (typeof left === "string" && typeof right === "string") {
        return sortDir === "asc" ? left.localeCompare(right) : right.localeCompare(left)
      }
      const ln = typeof left === "number" ? left : Number.POSITIVE_INFINITY
      const rn = typeof right === "number" ? right : Number.POSITIVE_INFINITY
      return sortDir === "asc" ? ln - rn : rn - ln
    })
  }, [dataset, selectedYear, mode, tableQuery, sortKey, sortDir])

  const saasRows = useMemo(() => {
    if (!dataset) return []
    const base = parseFloat(saasPrice)
    if (!Number.isFinite(base) || base <= 0) return []
    return Object.values(dataset.countries)
      .map((country) => {
        const ppp = valueForYear(country.series.privatePpp, selectedYear)
        const pli = valueForYear(country.series.privatePli, selectedYear)
        if (!ppp) return null
        return {
          iso3: country.iso3,
          name: country.name,
          currency: country.currency,
          symbol: country.currencySymbol,
          year: ppp.year,
          pli: pli?.value ?? null,
          localPrice: localizeSaasPrice(base, ppp.value, country.currency, saasRounding),
        }
      })
      .filter((row): row is NonNullable<typeof row> => row !== null)
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [dataset, saasPrice, selectedYear, saasRounding])

  const historyChart = useMemo(() => {
    if (!toInfo) return []
    const years = Array.from({ length: latestYear - 1990 + 1 }, (_, i) => 1990 + i)
    return years
      .map((year) => {
        const ppp = valueForYear(mode === "salary" ? toInfo.series.privatePpp : toInfo.series.gdpPpp, year)
        const fx = valueForYear(toInfo.series.fx, year)
        const pli = valueForYear(mode === "salary" ? toInfo.series.privatePli : toInfo.series.gdpPli, year)
        if (!ppp || ppp.year !== year) return null
        return {
          year: String(year),
          ppp: ppp.value,
          fx: fx?.year === year ? fx.value : null,
          pli: pli?.year === year ? pli.value : null,
        }
      })
      .filter((row): row is NonNullable<typeof row> => row !== null)
  }, [toInfo, mode, latestYear])

  const combo = useMemo(() => {
    if (!fromInfo || !toInfo || !cpiFrom) return null
    const start = cpiFrom[String(comboYear)]
    const endYear = Math.max(...Object.keys(cpiFrom).map(Number))
    const end = cpiFrom[String(endYear)]
    const amountThen = parseFloat(comboAmount)
    if (!start || !end || !Number.isFinite(amountThen)) return null
    const inflated = inflateAmount(amountThen, start, end)
    const fromPpp = valueForYear(fromInfo.series.privatePpp, latestYear)
    const toPpp = valueForYear(toInfo.series.privatePpp, latestYear)
    if (!fromPpp || !toPpp) return null
    return {
      endYear,
      inflated,
      converted: pppConvert(inflated, fromPpp.value, toPpp.value),
      fromYearUsed: fromPpp.year,
      toYearUsed: toPpp.year,
    }
  }, [fromInfo, toInfo, cpiFrom, comboYear, comboAmount, latestYear])

  const bigMacRows = useMemo(() => {
    if (!bigMac || !dataset) return []
    return Object.values(bigMac.countries)
      .map((row) => {
        const wb = dataset.countries[row.iso3]
        return {
          ...row,
          worldBankPpp: wb?.latest.gdpPpp ?? wb?.latest.privatePpp ?? null,
          worldBankFx: wb?.latest.fx ?? null,
          worldBankYear: wb?.latest.year ?? null,
        }
      })
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [bigMac, dataset])

  const years = Array.from({ length: latestYear - 1990 + 1 }, (_, i) => 1990 + i)
  const resultText =
    conversion && fromInfo && toInfo
      ? `${formatMoney(conversion.numAmount, fromInfo.currency, fromInfo.currencySymbol)} in ${fromInfo.name} (${conversion.fromPpp.year}) = ${formatMoney(conversion.pppAmount, toInfo.currency, toInfo.currencySymbol)} purchasing-power equivalent in ${toInfo.name} (${conversion.toPpp.year}, ${mode === "salary" ? "household PPP" : "GDP PPP"}).`
      : ""

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((dir) => (dir === "asc" ? "desc" : "asc"))
    else {
      setSortKey(key)
      setSortDir(key === "name" ? "asc" : "asc")
    }
  }

  return (
    <ErrorBoundary>
      <main>
            <Card className="shadow-2xl border-0 bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm mb-8" id="ppp-calculator-hero">
              <CardHeader>
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div>
                    <CardTitle className="flex items-center gap-2 text-xl sm:text-2xl">
                      <Calculator className="h-5 w-5 sm:h-6 sm:w-6 text-blue-600" />
                      PPP Calculator
                    </CardTitle>
                    <CardDescription className="mt-1">
                      Salary / cost-of-living equivalence or GDP PPP, with the published data year shown on every result
                    </CardDescription>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline" className="text-xs border-blue-300 text-blue-700 dark:border-blue-600 dark:text-blue-300">
                      World Bank WDI {latestYear}
                    </Badge>
                    <Badge variant="outline" className="text-xs">
                      CC-BY 4.0
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                {dataError && (
                  <Alert className="border-red-200 bg-red-50 dark:bg-red-950 dark:border-red-800">
                    <Info className="h-4 w-4 text-red-600" />
                    <AlertDescription className="text-sm text-red-700 dark:text-red-300">{dataError}</AlertDescription>
                  </Alert>
                )}

                <Tabs value={mode} onValueChange={(value) => setMode(value as PppMode)}>
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="salary">Salary / Cost of Living</TabsTrigger>
                    <TabsTrigger value="gdp">GDP / Macro PPP</TabsTrigger>
                  </TabsList>
                </Tabs>

                <div className="space-y-2">
                  <Label htmlFor="amount">Amount</Label>
                  <Input id="amount" type="number" value={amount} onChange={(event) => setAmount(event.target.value)} className="text-lg" placeholder="100000" />
                </div>

                <div className="space-y-2">
                  <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Quick comparisons</p>
                  <div className="flex flex-wrap gap-2">
                    {FEATURED_PPP_PAIRS.map((pair) => {
                      const active = fromCountry === pair.from && toCountry === pair.to
                      return (
                        <Button
                          key={`${pair.from}-${pair.to}`}
                          type="button"
                          variant={active ? "default" : "outline"}
                          size="sm"
                          onClick={() => {
                            setFromCountry(pair.from)
                            setToCountry(pair.to)
                          }}
                        >
                          {pair.label}
                        </Button>
                      )
                    })}
                  </div>
                </div>

                <div className="grid md:grid-cols-3 gap-4">
                  <CountrySelect id="from-country" label="From Country" value={fromCountry} onChange={setFromCountry} countries={countries} />
                  <CountrySelect id="to-country" label="To Country" value={toCountry} onChange={setToCountry} countries={countries} />
                  <div className="space-y-2">
                    <Label htmlFor="year">Year</Label>
                    <Select value={String(selectedYear)} onValueChange={(value) => setSelectedYear(Number(value))}>
                      <SelectTrigger id="year">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="max-h-72">
                        {years.map((year) => (
                          <SelectItem key={year} value={String(year)}>
                            {year}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {conversion && fromInfo && toInfo && (
                  <div className="space-y-4">
                    <Alert className="bg-blue-50 dark:bg-blue-950 border-blue-200 dark:border-blue-800">
                      <ArrowRightLeft className="h-4 w-4" />
                      <AlertDescription className="text-base font-semibold">
                        {fromInfo.flag} {formatMoney(conversion.numAmount, fromInfo.currency, fromInfo.currencySymbol)} in {fromInfo.name} ={" "}
                        <span className="text-2xl text-blue-700 dark:text-blue-300">
                          {formatMoney(conversion.pppAmount, toInfo.currency, toInfo.currencySymbol)}
                        </span>{" "}
                        purchasing power equivalent in {toInfo.name}
                      </AlertDescription>
                    </Alert>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Data year: {fromInfo.name} {conversion.fromPpp.year}
                      {conversion.fromPpp.usedFallbackYear ? ` (requested ${selectedYear})` : ""}; {toInfo.name} {conversion.toPpp.year}
                      {conversion.toPpp.usedFallbackYear ? ` (requested ${selectedYear})` : ""}. Mode: {mode === "salary" ? "household consumption PPP" : "GDP PPP"}.
                    </p>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      <StatCard
                        label="PPP equivalent"
                        value={formatMoney(conversion.pppAmount, toInfo.currency, toInfo.currencySymbol)}
                        hint={`${mode === "salary" ? "Household" : "GDP"} PPP ${conversion.toPpp.year}`}
                        tone="blue"
                      />
                      <StatCard
                        label="Market FX conversion"
                        value={conversion.marketAmount != null ? formatMoney(conversion.marketAmount, toInfo.currency, toInfo.currencySymbol) : "Unavailable"}
                        hint={conversion.toFx ? `Official rate ${conversion.toFx.year}` : "No FX observation"}
                        tone="orange"
                      />
                      <StatCard
                        label="Price Level Index"
                        value={conversion.toPli ? formatPppNumber(conversion.toPli.value, 1) : "Unavailable"}
                        hint="United States = 100"
                        tone="purple"
                      />
                      <StatCard
                        label="Vs market FX"
                        value={conversion.valuation != null ? formatPct(conversion.valuation) : "Unavailable"}
                        hint={conversion.valuation != null && conversion.valuation < 0 ? "Local currency undervalued vs USD" : "Local currency overvalued vs USD"}
                        tone={conversion.valuation != null && conversion.valuation < 0 ? "green" : "red"}
                      />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button type="button" variant="outline" size="sm" onClick={() => copyText("result", resultText)}>
                        <Copy className="h-4 w-4 mr-2" />
                        {copied === "result" ? "Copied" : "Copy Result"}
                      </Button>
                      <Button type="button" variant="outline" size="sm" onClick={() => copyText("share", shareUrl)}>
                        <Link2 className="h-4 w-4 mr-2" />
                        {copied === "share" ? "Copied" : "Copy Share Link"}
                      </Button>
                      <Button type="button" variant="outline" size="sm" asChild>
                        <Link href="/salary-calculator">Salary Calculator</Link>
                      </Button>
                      <Button type="button" variant="outline" size="sm" asChild>
                        <Link href="/charts">Charts</Link>
                      </Button>
                    </div>
                  </div>
                )}

                {!conversion && dataset && (
                  <Alert>
                    <Info className="h-4 w-4" />
                    <AlertDescription>
                      PPP factors are not published for this country pair. Choose another economy with World Bank coverage. Missing values are never replaced with 1.
                    </AlertDescription>
                  </Alert>
                )}
              </CardContent>
            </Card>

            <Tabs defaultValue="history" className="mb-8">
              <TabsList className="grid w-full grid-cols-2 md:grid-cols-4 gap-1 h-auto">
                <TabsTrigger value="history">History + Inflation</TabsTrigger>
                <TabsTrigger value="ranking">Price Level Ranking</TabsTrigger>
                <TabsTrigger value="saas">SaaS Pricing</TabsTrigger>
                <TabsTrigger value="bigmac">Big Mac Cross-Check</TabsTrigger>
              </TabsList>

              <TabsContent value="history" className="space-y-8 mt-6">
                <div id="ppp-history-combo">
                  <ChartFrame
                    chartId="ppp-history-chart"
                    title={`Historical PPP, exchange rate, and PLI: ${toInfo?.name ?? "selected country"}`}
                    subtitle="World Bank annual series from 1990. PPP factor and official exchange rate are local currency per US dollar; PLI uses United States = 100."
                    filename="ppp-historical-chart"
                  >
                    <ChartPlot>
                      {historyChart.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={historyChart} margin={{ top: 4, right: 12, bottom: 4, left: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="opacity-10" />
                            <XAxis dataKey="year" tickFormatter={(value) => `'${String(value).slice(2)}`} tick={{ fontSize: 11 }} interval={4} />
                            <YAxis yAxisId="left" tick={{ fontSize: 11 }} width={60} />
                            <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11 }} width={40} />
                            <Tooltip />
                            <Legend />
                            <Line yAxisId="left" type="monotone" dataKey="ppp" name="PPP factor" stroke="#2563eb" strokeWidth={2} dot={false} />
                            <Line yAxisId="left" type="monotone" dataKey="fx" name="Market FX" stroke="#ea580c" strokeWidth={2} dot={false} />
                            <Line yAxisId="right" type="monotone" dataKey="pli" name="PLI" stroke="#9333ea" strokeWidth={2} dot={false} />
                          </LineChart>
                        </ResponsiveContainer>
                      ) : (
                        <p className="text-sm text-gray-500">Historical PPP data is unavailable for this country.</p>
                      )}
                    </ChartPlot>
                  </ChartFrame>
                </div>

                <Card className="shadow-xl border-0 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <TrendingUp className="h-5 w-5 text-blue-600" />
                      PPP + Inflation Combo
                    </CardTitle>
                    <CardDescription>
                      Inflate a past salary with this site&apos;s CPI series, then convert with {latestYear} household PPP.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="combo-amount">Salary in {fromInfo?.name ?? "source country"}</Label>
                        <Input id="combo-amount" type="number" value={comboAmount} onChange={(event) => setComboAmount(event.target.value)} />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="combo-year">Salary year</Label>
                        <Select value={String(comboYear)} onValueChange={(value) => setComboYear(Number(value))}>
                          <SelectTrigger id="combo-year">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {[1990, 2000, 2010, 2015, 2020, 2024, 2025].map((year) => (
                              <SelectItem key={year} value={String(year)}>
                                {year}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    {combo && fromInfo && toInfo ? (
                      <Alert className="bg-purple-50 dark:bg-purple-950 border-purple-200 dark:border-purple-800">
                        <Info className="h-4 w-4" />
                        <AlertDescription>
                          {formatMoney(parseFloat(comboAmount) || 0, fromInfo.currency, fromInfo.currencySymbol)} in {comboYear} equals{" "}
                          {formatMoney(combo.inflated, fromInfo.currency, fromInfo.currencySymbol)} in {combo.endYear} after CPI inflation, which matches{" "}
                          <strong>{formatMoney(combo.converted, toInfo.currency, toInfo.currencySymbol)}</strong> in {toInfo.name} at {combo.toYearUsed} household PPP.
                        </AlertDescription>
                      </Alert>
                    ) : (
                      <p className="text-sm text-gray-500">
                        Inflation adjustment is available when the source country maps to one of this site&apos;s CPI currencies (USD, GBP, EUR, CAD, AUD, CHF, JPY, NZD).
                      </p>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="ranking" className="mt-6" id="ppp-ranking-table">
                <Card className="shadow-xl border-0 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Globe className="h-5 w-5 text-blue-600" />
                      Global Price Level & PPP Ranking
                    </CardTitle>
                    <CardDescription>
                      {ranking.length} economies with published World Bank factors. Search, sort, and download the table.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex flex-col sm:flex-row gap-2">
                      <Input value={tableQuery} onChange={(event) => setTableQuery(event.target.value)} placeholder="Search ranking table" />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          downloadFile(
                            "ppp-ranking.csv",
                            ["country,iso3,currency,year,household_ppp,gdp_ppp,fx,pli,salary_equivalent_100k", ...ranking.map((row) => [row.name, row.iso3, row.currency, row.year, row.householdPpp, row.gdpPpp, row.fx, row.pli, row.salaryEquivalent].join(","))].join("\n"),
                            "text/csv",
                          )
                        }
                      >
                        <Download className="h-4 w-4 mr-2" />
                        CSV
                      </Button>
                      <Button type="button" variant="outline" size="sm" onClick={() => downloadFile("ppp-ranking.json", JSON.stringify(ranking, null, 2), "application/json")}>
                        <Download className="h-4 w-4 mr-2" />
                        JSON
                      </Button>
                    </div>
                    <div className="overflow-x-auto max-h-[32rem]">
                      <table className="w-full text-sm border-collapse">
                        <thead>
                          <tr className="bg-gray-100 dark:bg-gray-800">
                            <th className="text-left p-3 font-semibold cursor-pointer" onClick={() => toggleSort("name")}>Country</th>
                            <th className="text-right p-3 font-semibold cursor-pointer" onClick={() => toggleSort("householdPpp")}>Household PPP</th>
                            <th className="text-right p-3 font-semibold cursor-pointer" onClick={() => toggleSort("gdpPpp")}>GDP PPP</th>
                            <th className="text-right p-3 font-semibold cursor-pointer" onClick={() => toggleSort("fx")}>Market FX</th>
                            <th className="text-right p-3 font-semibold cursor-pointer" onClick={() => toggleSort("pli")}>PLI</th>
                            <th className="text-right p-3 font-semibold cursor-pointer" onClick={() => toggleSort("salaryEquivalent")}>$100k salary eq.</th>
                          </tr>
                        </thead>
                        <tbody>
                          {ranking.map((row, idx) => (
                            <tr key={row.iso3} className={`border-t border-gray-200 dark:border-gray-700 ${idx % 2 === 0 ? "bg-white dark:bg-gray-900" : "bg-gray-50 dark:bg-gray-800/50"}`}>
                              <td className="p-3 font-medium">{row.flag} {row.name} <span className="text-xs text-gray-400">{row.year}</span></td>
                              <td className="p-3 text-right font-mono">{row.householdPpp != null ? formatPppNumber(row.householdPpp, 4) : "—"}</td>
                              <td className="p-3 text-right font-mono">{row.gdpPpp != null ? formatPppNumber(row.gdpPpp, 4) : "—"}</td>
                              <td className="p-3 text-right font-mono">{row.fx != null ? formatPppNumber(row.fx, 4) : "—"}</td>
                              <td className="p-3 text-right font-mono">{row.pli != null ? formatPppNumber(row.pli, 1) : "—"}</td>
                              <td className="p-3 text-right font-mono">{row.salaryEquivalent != null ? formatMoney(row.salaryEquivalent, row.currency, row.symbol) : "—"}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="saas" className="mt-6" id="ppp-saas-pricing">
                <Card className="shadow-xl border-0 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm">
                  <CardHeader>
                    <CardTitle>SaaS / App Regional Pricing Table</CardTitle>
                    <CardDescription>
                      Localize a US base price with household PPP across {saasRows.length} economies. Copy or export the table.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="saas-price">US base price</Label>
                        <Input id="saas-price" type="number" value={saasPrice} onChange={(event) => setSaasPrice(event.target.value)} />
                      </div>
                      <div className="space-y-2">
                        <Label>Rounding</Label>
                        <Select value={saasRounding} onValueChange={(value) => setSaasRounding(value as SaasRounding)}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="charm">Charm (.99)</SelectItem>
                            <SelectItem value="whole">Nearest whole unit</SelectItem>
                            <SelectItem value="raw">Raw</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button type="button" variant="outline" size="sm" onClick={() => copyText("saas", saasRows.map((row) => `${row.name}\t${row.symbol}${row.localPrice}`).join("\n"))}>
                        <Copy className="h-4 w-4 mr-2" />
                        {copied === "saas" ? "Copied" : "Copy"}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          downloadFile(
                            "saas-regional-pricing.csv",
                            ["country,iso3,currency,year,pli,local_price", ...saasRows.map((row) => [row.name, row.iso3, row.currency, row.year, row.pli, row.localPrice].join(","))].join("\n"),
                            "text/csv",
                          )
                        }
                      >
                        CSV Export
                      </Button>
                      <Button type="button" variant="outline" size="sm" onClick={() => downloadFile("saas-regional-pricing.json", JSON.stringify(saasRows, null, 2), "application/json")}>
                        JSON Export
                      </Button>
                    </div>
                    <div className="overflow-x-auto max-h-[32rem]">
                      <table className="w-full text-sm border-collapse">
                        <thead>
                          <tr className="bg-gray-100 dark:bg-gray-800">
                            <th className="text-left p-3 font-semibold">Country</th>
                            <th className="text-right p-3 font-semibold">Household PLI</th>
                            <th className="text-right p-3 font-semibold">Local price</th>
                            <th className="text-right p-3 font-semibold">Data year</th>
                          </tr>
                        </thead>
                        <tbody>
                          {saasRows.map((row, idx) => (
                            <tr key={row.iso3} className={`border-t border-gray-200 dark:border-gray-700 ${idx % 2 === 0 ? "bg-white dark:bg-gray-900" : "bg-gray-50 dark:bg-gray-800/50"}`}>
                              <td className="p-3">{row.name}</td>
                              <td className="p-3 text-right font-mono">{row.pli != null ? formatPppNumber(row.pli, 1) : "—"}</td>
                              <td className="p-3 text-right font-mono">{formatMoney(row.localPrice, row.currency, row.symbol)}</td>
                              <td className="p-3 text-right">{row.year}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="bigmac" className="mt-6" id="ppp-big-mac">
                <Card className="shadow-xl border-0 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm">
                  <CardHeader>
                    <CardTitle>Big Mac Index Cross-Check</CardTitle>
                    <CardDescription>
                      The Economist implied PPP versus World Bank official PPP and market FX. Latest release {bigMac?.metadata.latestDate ?? "—"}. MIT license.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="overflow-x-auto max-h-[32rem]">
                      <table className="w-full text-sm border-collapse">
                        <thead>
                          <tr className="bg-gray-100 dark:bg-gray-800">
                            <th className="text-left p-3 font-semibold">Country</th>
                            <th className="text-right p-3 font-semibold">Big Mac PPP</th>
                            <th className="text-right p-3 font-semibold">World Bank PPP</th>
                            <th className="text-right p-3 font-semibold">Market FX</th>
                            <th className="text-right p-3 font-semibold">USD valuation</th>
                          </tr>
                        </thead>
                        <tbody>
                          {bigMacRows.map((row, idx) => (
                            <tr key={row.iso3} className={`border-t border-gray-200 dark:border-gray-700 ${idx % 2 === 0 ? "bg-white dark:bg-gray-900" : "bg-gray-50 dark:bg-gray-800/50"}`}>
                              <td className="p-3">{row.name}</td>
                              <td className="p-3 text-right font-mono">{row.latest?.impliedPpp != null ? formatPppNumber(row.latest.impliedPpp, 4) : "—"}</td>
                              <td className="p-3 text-right font-mono">{row.worldBankPpp != null ? formatPppNumber(row.worldBankPpp, 4) : "—"}</td>
                              <td className="p-3 text-right font-mono">{row.latest?.dollarEx != null ? formatPppNumber(row.latest.dollarEx, 4) : row.worldBankFx != null ? formatPppNumber(row.worldBankFx, 4) : "—"}</td>
                              <td className="p-3 text-right font-mono">{row.latest?.usdRaw != null ? formatPct(row.latest.usdRaw * 100) : "—"}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <p className="text-xs text-gray-500 mt-3">{bigMac?.metadata.attribution}</p>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>

            <Card className="shadow-xl border-0 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm mb-8">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-green-600" />
                  Household vs GDP Price Levels
                </CardTitle>
                <CardDescription>
                  Real World Bank household consumption PLI versus GDP PLI for the selected countries. Category context uses existing city, food CPI, property, and energy files when those series cover the country.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {fromInfo && toInfo && (
                  <div className="grid md:grid-cols-2 gap-4">
                    {[fromInfo, toInfo].map((country) => {
                      const household = valueForYear(country.series.privatePli, selectedYear)
                      const gdp = valueForYear(country.series.gdpPli, selectedYear)
                      const city = categoryFiles.cities?.cities.find((item) => item.country === country.name || (country.iso3 === "USA" && item.country === "United States") || (country.iso3 === "GBR" && item.country === "United Kingdom") || (country.iso3 === "KOR" && item.country === "South Korea"))
                      const food = categoryFiles.faostat?.data[country.iso3]?.foodCpiIndex
                      const foodLatest = food ? valueForYear(food, selectedYear) : null
                      const bisCode = country.iso3 === "USA" ? "US" : country.iso3 === "GBR" ? "GB" : country.iso3 === "DEU" ? "DE" : country.iso3 === "JPN" ? "JP" : country.iso3 === "CAN" ? "CA" : country.iso3 === "AUS" ? "AU" : country.iso3 === "CHE" ? "CH" : country.iso3 === "FRA" ? "FR" : null
                      const bis = bisCode ? categoryFiles.bis?.nominalSeries.find((series) => series.country === bisCode) : undefined
                      const bisLatest = bis ? valueForYear(bis.data, selectedYear) : null
                      const energyCurrency = CPI_CURRENCY_BY_ISO3[country.iso3]
                      const energy = energyCurrency ? categoryFiles.energy?.countries[energyCurrency]?.energyCPI : undefined
                      const energyLatest = energy ? valueForYear(energy, selectedYear) : null
                      return (
                        <div key={country.iso3} className="p-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 space-y-3">
                          <p className="font-semibold mb-2">{country.flag} {country.name}</p>
                          <div className="grid grid-cols-2 gap-3">
                            <StatCard label="Household PLI" value={household ? formatPppNumber(household.value, 1) : "Unavailable"} hint={household ? String(household.year) : "No observation"} tone="blue" />
                            <StatCard label="GDP PLI" value={gdp ? formatPppNumber(gdp.value, 1) : "Unavailable"} hint={gdp ? String(gdp.year) : "No observation"} tone="purple" />
                          </div>
                          <ul className="text-xs text-gray-600 dark:text-gray-400 space-y-1">
                            {city ? <li>City cost index ({city.name}): {city.metrics.overall_cost_index} · food ${city.metrics.food_monthly}/mo · rent ${city.metrics.housing_rent_monthly}/mo</li> : null}
                            {foodLatest ? <li>FAOSTAT food CPI: {formatPppNumber(foodLatest.value, 1)} ({foodLatest.year})</li> : null}
                            {bisLatest ? <li>BIS residential property index: {formatPppNumber(bisLatest.value, 1)} ({bisLatest.year})</li> : null}
                            {energyLatest ? <li>Energy CPI: {formatPppNumber(energyLatest.value, 1)} ({energyLatest.year})</li> : null}
                            {!city && !foodLatest && !bisLatest && !energyLatest ? <li>No additional city, food, property, or energy series is stored for this economy.</li> : null}
                          </ul>
                        </div>
                      )
                    })}
                  </div>
                )}
                {oecd && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-semibold">OECD PPP snapshot comparison</h3>
                      <Badge variant="outline">OECD snapshot {oecd.snapshotDate}</Badge>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm border-collapse">
                        <thead>
                          <tr className="bg-gray-100 dark:bg-gray-800">
                            <th className="text-left p-3 font-semibold">Country</th>
                            <th className="text-right p-3 font-semibold">OECD PPP</th>
                            <th className="text-right p-3 font-semibold">World Bank GDP PPP</th>
                          </tr>
                        </thead>
                        <tbody>
                          {["USA", "GBR", "DEU", "JPN", "CAN", "AUS", "CHE", "FRA"].map((iso3) => {
                            const oecdRates = oecd.data[iso3]?.pppRates ?? {}
                            const oecdYears = Object.keys(oecdRates).map(Number).sort((a, b) => b - a)
                            const oecdYear = oecdYears[0]
                            const oecdVal = oecdYear ? oecdRates[String(oecdYear)] : null
                            const wb = dataset?.countries[iso3]?.latest.gdpPpp ?? null
                            return (
                              <tr key={iso3} className="border-t border-gray-200 dark:border-gray-700">
                                <td className="p-3">{dataset?.countries[iso3]?.name ?? iso3}</td>
                                <td className="p-3 text-right font-mono">{oecdVal != null ? `${oecdVal.toFixed(3)} (${oecdYear})` : "—"}</td>
                                <td className="p-3 text-right font-mono">{wb != null ? wb.toFixed(3) : "—"}</td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="mt-12">
              <Card className="shadow-xl border-0 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BookOpen className="h-5 w-5 text-blue-600" />
                    Understanding Purchasing Power Parity
                  </CardTitle>
                </CardHeader>
                <CardContent className="prose prose-gray dark:prose-invert max-w-none">
                  <MarkdownRenderer content={blogEssay} />
                </CardContent>
              </Card>
            </div>

            <div className="mt-12" id="ppp-methodology">
              <Card className="shadow-xl border-0 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Info className="h-5 w-5 text-blue-600" />
                    Methodology & Data Sources
                  </CardTitle>
                  <CardDescription>World Bank WDI CC-BY 4.0, Economist Big Mac Index MIT, and site CPI series</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid md:grid-cols-2 gap-6">
                    <div>
                      <h3 className="text-lg font-semibold mb-3">Primary Data Sources</h3>
                      <div className="space-y-3 text-sm">
                        <div className="flex items-start gap-2">
                          <Globe className="h-4 w-4 text-blue-600 mt-0.5 shrink-0" />
                          <div>
                            <strong>World Bank World Development Indicators:</strong> Household consumption PPP
                            (PA.NUS.PRVT.PP), GDP PPP (PA.NUS.PPP), price level indexes (PA.NUS.PRVT.PLI and
                            PA.NUS.GDP.PLI), and official exchange rates (PA.NUS.FCRF) for {dataset?.metadata.countryCount ?? 216} economies
                            from 1990 through {latestYear}. Licensed CC-BY 4.0.
                          </div>
                        </div>
                        <div className="flex items-start gap-2">
                          <BarChart3 className="h-4 w-4 text-blue-600 mt-0.5 shrink-0" />
                          <div>
                            <strong>The Economist Big Mac Index:</strong> Local Big Mac prices, dollar prices, and
                            implied PPP for {bigMac?.metadata.countryCount ?? 56} countries. Latest release{" "}
                            {bigMac?.metadata.latestDate ?? "—"}. Licensed MIT.
                          </div>
                        </div>
                        <div className="flex items-start gap-2">
                          <TrendingUp className="h-4 w-4 text-blue-600 mt-0.5 shrink-0" />
                          <div>
                            <strong>Site CPI series and OECD snapshot:</strong> The inflation combo uses this
                            site&apos;s official CPI files for USD, GBP, EUR, CAD, AUD, CHF, JPY, and NZD. OECD PPP
                            figures are a dated static snapshot from {oecd?.snapshotDate ?? "2026-04-29"}.
                          </div>
                        </div>
                      </div>
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold mb-3">Calculation Methodology</h3>
                      <div className="space-y-4 text-sm text-gray-600 dark:text-gray-400">
                        <div>
                          <strong className="text-gray-900 dark:text-gray-100">Household and GDP PPP conversion</strong>
                          <code className="block mt-1 p-2 bg-gray-100 dark:bg-gray-700 rounded text-xs">
                            Equivalent = Amount × (Target PPP ÷ Source PPP)
                          </code>
                          <p className="mt-1">
                            Salary / cost-of-living mode uses household consumption PPP (PA.NUS.PRVT.PP). GDP / macro
                            mode uses PA.NUS.PPP. United States PPP factors are 1.0.
                          </p>
                        </div>
                        <div>
                          <strong className="text-gray-900 dark:text-gray-100">Price Level Index and valuation vs market FX</strong>
                          <code className="block mt-1 p-2 bg-gray-100 dark:bg-gray-700 rounded text-xs">
                            PLI = (PPP ÷ Market FX) × 100
                          </code>
                          <code className="block mt-1 p-2 bg-gray-100 dark:bg-gray-700 rounded text-xs">
                            Valuation (%) = ((PPP − Market FX) ÷ Market FX) × 100
                          </code>
                          <p className="mt-1">
                            Published World Bank PLI uses United States = 100. The calculator shows the published
                            household or GDP PLI for the selected mode. Valuation uses the same ratio form as the
                            formula above, applied to the selected country pair: a negative result means the target
                            currency is undervalued versus the source currency at market rates.
                          </p>
                        </div>
                        <div>
                          <strong className="text-gray-900 dark:text-gray-100">Historical PPP + inflation combo</strong>
                          <code className="block mt-1 p-2 bg-gray-100 dark:bg-gray-700 rounded text-xs">
                            Inflated amount = Past amount × (Latest CPI ÷ CPI in salary year)
                          </code>
                          <code className="block mt-1 p-2 bg-gray-100 dark:bg-gray-700 rounded text-xs">
                            PPP equivalent = Inflated amount × (Target household PPP ÷ Source household PPP)
                          </code>
                          <p className="mt-1">
                            The combo first adjusts the source-country salary for CPI inflation to the latest published
                            CPI year, then converts that inflated amount with {latestYear} household PPP.
                          </p>
                        </div>
                        <div>
                          <strong className="text-gray-900 dark:text-gray-100">SaaS / app regional pricing</strong>
                          <code className="block mt-1 p-2 bg-gray-100 dark:bg-gray-700 rounded text-xs">
                            Local price = US base price × household PPP
                          </code>
                          <p className="mt-1">
                            The US base price is scaled by each economy&apos;s World Bank household PPP factor, then
                            rounded with the selected style: charm (.99), nearest whole unit, or raw. Household PLI is
                            shown beside each local price as context.
                          </p>
                        </div>
                        <div>
                          <strong className="text-gray-900 dark:text-gray-100">Big Mac Index cross-check</strong>
                          <code className="block mt-1 p-2 bg-gray-100 dark:bg-gray-700 rounded text-xs">
                            Implied Big Mac PPP = Local Big Mac Price ÷ US Big Mac Price
                          </code>
                          <p className="mt-1">
                            The table compares Economist implied PPP with World Bank GDP PPP and the market exchange
                            rate. USD valuation is the Economist raw dollar valuation versus the US dollar.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
                    <h3 className="text-lg font-semibold mb-2">Data Coverage, Fallback, and Attribution</h3>
                    <ul className="text-sm text-gray-600 dark:text-gray-400 space-y-1 list-disc list-inside">
                      <li>World Bank coverage is {dataset?.metadata.countryCount ?? 216} economies with annual observations from 1990 through {latestYear}, licensed CC-BY 4.0.</li>
                      <li>If a requested year is unpublished, the calculator uses that country&apos;s latest available observation and prints the year. It never substitutes a PPP factor of 1.</li>
                      <li>The Big Mac cross-check covers {bigMac?.metadata.countryCount ?? 56} countries from The Economist dataset, licensed MIT.</li>
                      <li>OECD PPP figures, when shown, are a dated static snapshot from {oecd?.snapshotDate ?? "2026-04-29"}.</li>
                      <li>PPP rates differ from market exchange rates because they account for local price levels.</li>
                    </ul>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-3">
                      Related tools: <Link href="/salary-calculator" className="text-blue-600 hover:underline">Salary Calculator</Link>
                      {" · "}
                      <Link href="/charts" className="text-blue-600 hover:underline">Charts</Link>
                      {" · "}
                      <Link href="/salary-calculator/regional-cost-of-living" className="text-blue-600 hover:underline">Regional Cost of Living</Link>
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>

      </main>
    </ErrorBoundary>
  )
}
