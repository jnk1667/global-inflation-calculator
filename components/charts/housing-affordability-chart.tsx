"use client"

import { useMemo, useState } from "react"
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from "recharts"
import { Tooltip } from "@/components/loose-tooltip"
import {
  dataThroughLabel,
  filterByYearRange,
  formatFixed,
  parseYear,
  rebaseSeries,
  toFiniteNumber,
} from "@/lib/charts/chart-transforms"
import { ChartError, ChartExplainer, ChartFrame, ChartPlot, ChartSkeleton, PillButton, StatCard } from "./chart-frame"
import { useChartJson } from "./use-chart-json"

interface HousingAffordabilityChartProps {
  startDate: string
  endDate: string
}

const URLS = ["/data/housing-affordability.json", "/data/bis-property-prices.json"]

const BIS_COUNTRIES = [
  { code: "US", name: "United States", flag: "🇺🇸", color: "#2563eb" },
  { code: "GB", name: "United Kingdom", flag: "🇬🇧", color: "#16a34a" },
  { code: "DE", name: "Germany", flag: "🇩🇪", color: "#d97706" },
  { code: "JP", name: "Japan", flag: "🇯🇵", color: "#dc2626" },
  { code: "CA", name: "Canada", flag: "🇨🇦", color: "#7c3aed" },
  { code: "AU", name: "Australia", flag: "🇦🇺", color: "#0891b2" },
  { code: "CH", name: "Switzerland", flag: "🇨🇭", color: "#be185d" },
  { code: "FR", name: "France", flag: "🇫🇷", color: "#0f766e" },
]

export default function HousingAffordabilityChart({ startDate, endDate }: HousingAffordabilityChartProps) {
  const { data, error, loading } = useChartJson<any>(URLS)
  const [view, setView] = useState<"us" | "international">("us")
  const [showReal, setShowReal] = useState(false)
  const [selected, setSelected] = useState<string[]>(["US", "GB", "AU", "CA", "DE"])

  const startYear = Number.parseInt(startDate, 10)
  const endYear = Number.parseInt(endDate, 10)

  const usRows = useMemo(() => {
    if (!data) return []
    const housing = Array.isArray(data[0]) ? data[0] : []
    const points = housing
      .map((row: any) => {
        const year = parseYear(row.year)
        const caseShiller = toFiniteNumber(row.caseShillerIndex)
        const income = toFiniteNumber(row.medianIncome)
        const ratio = toFiniteNumber(row.priceToIncomeRatio)
        if (year === null || caseShiller === null || income === null || ratio === null) return null
        return { year, caseShiller, income, ratio }
      })
      .filter(Boolean) as Array<{ year: number; caseShiller: number; income: number; ratio: number }>

    const visible = points.filter((row) => row.year >= startYear && row.year <= endYear)
    const baseYear = visible[0]?.year ?? points[0]?.year ?? 1987
    const priceRebased = rebaseSeries(
      points.map((row) => ({ year: row.year, value: row.caseShiller })),
      baseYear,
    )
    const incomeRebased = rebaseSeries(
      points.map((row) => ({ year: row.year, value: row.income })),
      baseYear,
    )
    const priceMap = Object.fromEntries(priceRebased.map((row) => [row.year, row.value]))
    const incomeMap = Object.fromEntries(incomeRebased.map((row) => [row.year, row.value]))

    return filterByYearRange(
      points.map((row) => ({
        year: row.year,
        homePrices: priceMap[row.year] ?? null,
        incomes: incomeMap[row.year] ?? null,
        priceToIncome: row.ratio,
      })),
      startYear,
      endYear,
    )
  }, [data, startYear, endYear])

  const intlRows = useMemo(() => {
    if (!data) return []
    const bis = data[1]
    const series = showReal ? bis?.realSeries : bis?.nominalSeries
    if (!Array.isArray(series)) return []
    const years = new Set<number>()
    for (const item of series) {
      Object.keys(item.data ?? {}).forEach((year) => {
        const parsed = parseYear(year)
        if (parsed !== null) years.add(parsed)
      })
    }
    return filterByYearRange(
      Array.from(years)
        .sort((a, b) => a - b)
        .map((year) => {
          const row: { year: number } & Record<string, number | null> = { year }
          for (const item of series) {
            row[item.country] = toFiniteNumber(item.data?.[String(year)])
          }
          return row
        }),
      startYear,
      endYear,
    )
  }, [data, showReal, startYear, endYear])

  if (loading) return <ChartSkeleton />
  if (error || !data) return <ChartError message="Housing affordability data is temporarily unavailable." />

  const latestUs = usRows[usRows.length - 1]
  const housingFile = Array.isArray(data[0]) ? data[0] : []
  const usThrough = parseYear(housingFile[housingFile.length - 1]?.year)
  const bisThrough = typeof data[1]?.latestDataPeriod === "string" ? data[1].latestDataPeriod : "2025"

  const toggleCountry = (code: string) => {
    setSelected((prev) => {
      if (prev.includes(code)) return prev.filter((item) => item !== code)
      if (prev.length >= 5) return prev
      return [...prev, code]
    })
  }

  return (
    <ChartFrame
      chartId="housing-affordability-chart"
      title={`House Prices vs Incomes (${startDate}-${endDate})`}
      subtitle="US Case-Shiller prices, median household income, and price-to-income, plus international BIS house prices"
      filename="house-prices-vs-incomes"
    >
      <div className="flex flex-wrap gap-2 mb-3">
        <PillButton active={view === "us"} onClick={() => setView("us")} color="#2563eb">
          United States
        </PillButton>
        <PillButton active={view === "international"} onClick={() => setView("international")} color="#0f766e">
          International
        </PillButton>
      </div>

      {view === "international" ? (
        <>
          <div className="flex flex-wrap gap-2 mb-3">
            <PillButton active={!showReal} onClick={() => setShowReal(false)} color="#2563eb">
              Nominal
            </PillButton>
            <PillButton active={showReal} onClick={() => setShowReal(true)} color="#7c3aed">
              Inflation-adjusted (real)
            </PillButton>
          </div>
          <div className="flex flex-wrap gap-2 mb-4">
            {BIS_COUNTRIES.map((country) => {
              const isSelected = selected.includes(country.code)
              const disabled = !isSelected && selected.length >= 5
              return (
                <PillButton
                  key={country.code}
                  active={isSelected}
                  disabled={disabled}
                  onClick={() => !disabled && toggleCountry(country.code)}
                  color={country.color}
                >
                  <span>{country.flag}</span>
                  {country.name}
                </PillButton>
              )
            })}
          </div>
        </>
      ) : null}

      <ChartPlot>
        <ResponsiveContainer width="100%" height="100%">
          {view === "us" ? (
            <LineChart data={usRows}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="year" />
              <YAxis yAxisId="index" />
              <YAxis yAxisId="ratio" orientation="right" />
              <Tooltip
                formatter={(value: unknown, name: string) => [
                  name === "Price-to-income ratio" ? formatFixed(value, 2) : formatFixed(value, 1),
                  name,
                ]}
              />
              <Legend />
              <Line
                yAxisId="index"
                type="monotone"
                dataKey="homePrices"
                stroke="#3b82f6"
                strokeWidth={2}
                name="Home prices (rebased)"
                dot={false}
              />
              <Line
                yAxisId="index"
                type="monotone"
                dataKey="incomes"
                stroke="#22c55e"
                strokeWidth={2}
                name="Median household income (rebased)"
                dot={false}
              />
              <Line
                yAxisId="ratio"
                type="monotone"
                dataKey="priceToIncome"
                stroke="#ef4444"
                strokeWidth={2}
                name="Price-to-income ratio"
                dot={false}
              />
            </LineChart>
          ) : (
            <LineChart data={intlRows}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="year" />
              <YAxis />
              <Tooltip formatter={(value: unknown, name: string) => [`${formatFixed(value, 1)}`, name]} />
              <Legend />
              {BIS_COUNTRIES.filter((country) => selected.includes(country.code)).map((country) => (
                <Line
                  key={country.code}
                  type="monotone"
                  dataKey={country.code}
                  stroke={country.color}
                  strokeWidth={2}
                  name={country.name}
                  dot={false}
                  connectNulls
                />
              ))}
            </LineChart>
          )}
        </ResponsiveContainer>
      </ChartPlot>
      <ChartExplainer
        dataThrough={
          view === "us"
            ? dataThroughLabel(usThrough, "Case-Shiller / Census income")
            : `Data through: ${bisThrough} (BIS residential property prices, 2010 = 100)`
        }
        stats={
          view === "us" ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <StatCard
                label="Home prices"
                value={formatFixed(latestUs?.homePrices, 1)}
                hint="Rebased to the first year in the selected range"
                tone="blue"
              />
              <StatCard
                label="Median income"
                value={formatFixed(latestUs?.incomes, 1)}
                hint="Rebased on the same start year"
                tone="green"
              />
              <StatCard
                label="Price-to-income"
                value={formatFixed(latestUs?.priceToIncome, 2)}
                hint="Approximate home price ÷ median household income"
                tone="red"
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <StatCard label="Countries shown" value={`${selected.length}`} hint="Maximum 5 for readability" tone="blue" />
              <StatCard
                label="View"
                value={showReal ? "Real" : "Nominal"}
                hint="Real series strip out consumer-price inflation"
                tone="purple"
              />
              <StatCard label="BIS base" value="2010 = 100" hint="Annual averages of quarterly data" tone="orange" />
            </div>
          )
        }
      >
        {view === "us"
          ? "US home prices and median household income are rebased to the first year in the selected date range so their growth can be compared directly. The red line is the price-to-income ratio: when it rises, houses are becoming less affordable relative to incomes."
          : "International lines use the BIS residential property price index. Toggle nominal versus inflation-adjusted prices and pick up to five countries. A reading of 180 means prices are 80% above the 2010 base."}
      </ChartExplainer>
    </ChartFrame>
  )
}
