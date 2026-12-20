"use client"

import { useMemo, useState } from "react"
import { CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, XAxis, YAxis } from "recharts"
import { Tooltip } from "@/components/loose-tooltip"
import {
  CURRENCY_META,
  annualRatesFromFactors,
  dataThroughLabel,
  filterByYearRange,
  formatFixed,
  formatPercent,
  mergeYearMaps,
  parseYear,
  realInterestRate,
  toFiniteNumber,
} from "@/lib/charts/chart-transforms"
import { ChartError, ChartExplainer, ChartFrame, ChartPlot, ChartSkeleton, PillButton, StatCard } from "./chart-frame"
import { useChartJson } from "./use-chart-json"

interface InterestVsInflationChartProps {
  startDate: string
  endDate: string
}

const ECONOMIES = [
  { id: "USA", label: "United States", flag: "🇺🇸", currency: "USD", bondKey: null },
  { id: "GBR", label: "United Kingdom", flag: "🇬🇧", currency: "GBP", bondKey: "GBR" },
  { id: "EUZ", label: "Eurozone", flag: "🇪🇺", currency: "EUR", bondKey: "EUZ" },
  { id: "CAN", label: "Canada", flag: "🇨🇦", currency: "CAD", bondKey: "CAN" },
  { id: "AUS", label: "Australia", flag: "🇦🇺", currency: "AUD", bondKey: "AUS" },
  { id: "JPN", label: "Japan", flag: "🇯🇵", currency: "JPY", bondKey: "JPN" },
  { id: "CHE", label: "Switzerland", flag: "🇨🇭", currency: "CHF", bondKey: "CHE" },
  { id: "NZL", label: "New Zealand", flag: "🇳🇿", currency: "NZD", bondKey: "NZL" },
] as const

const URLS = [
  "/data/bond-yields.json",
  "/data/international-bond-yields.json",
  ...CURRENCY_META.map((currency) => `/data/${currency.file}`),
]

export default function InterestVsInflationChart({ startDate, endDate }: InterestVsInflationChartProps) {
  const { data, error, loading } = useChartJson<any>(URLS)
  const [economy, setEconomy] = useState<(typeof ECONOMIES)[number]["id"]>("USA")

  const startYear = Number.parseInt(startDate, 10)
  const endYear = Number.parseInt(endDate, 10)
  const selected = ECONOMIES.find((item) => item.id === economy) ?? ECONOMIES[0]

  const built = useMemo(() => {
    if (!data) return null
    const [usBonds, intlBonds, ...currencyFiles] = data
    const currencyFile = currencyFiles[CURRENCY_META.findIndex((item) => item.code === selected.currency)]
    const inflationRates = annualRatesFromFactors(currencyFile?.data)
    const inflationMap = Object.fromEntries(inflationRates.map((row) => [row.year, row.rate]))

    const yieldMap: Record<number, number> = {}
    if (selected.id === "USA") {
      for (const row of usBonds?.data ?? []) {
        const year = parseYear(row.year)
        const value = toFiniteNumber(row.yield)
        if (year !== null && value !== null) yieldMap[year] = value
      }
    } else {
      for (const row of intlBonds?.countries?.[selected.bondKey ?? ""]?.data ?? []) {
        const year = parseYear(row.year)
        const value = toFiniteNumber(row.value)
        if (year !== null && value !== null) yieldMap[year] = value
      }
    }

    const realMap: Record<number, number> = {}
    for (const year of Object.keys(yieldMap).map(Number)) {
      const real = realInterestRate(yieldMap[year], inflationMap[year])
      if (real !== null) realMap[year] = real
    }

    const rows = mergeYearMaps({
      yield: yieldMap,
      inflation: inflationMap,
      real: realMap,
    })

    const yieldYears = Object.keys(yieldMap).map(Number)
    const inflationYears = inflationRates.map((row) => row.year)
    return {
      rows,
      yieldThrough: yieldYears.length ? Math.max(...yieldYears) : null,
      inflationThrough: inflationYears.length ? Math.max(...inflationYears) : null,
      periodLabel: currencyFile?.seriesMeta?.latestPeriodLabel ?? null,
    }
  }, [data, selected])

  const chartRows = useMemo(() => {
    if (!built) return []
    return filterByYearRange(built.rows, startYear, endYear)
  }, [built, startYear, endYear])

  if (loading) return <ChartSkeleton />
  if (error || !built) return <ChartError message="Interest rate and inflation data is temporarily unavailable." />

  const last = [...chartRows].reverse().find((row) => Number.isFinite(row.real as number))

  return (
    <ChartFrame
      chartId="interest-vs-inflation-chart"
      title={`Interest Rates vs Inflation (${startDate}-${endDate})`}
      subtitle="10-year government bond yield, annual inflation, and the real interest rate (yield − inflation)"
      filename="interest-rates-vs-inflation"
    >
      <div className="flex flex-wrap gap-2 mb-4">
        {ECONOMIES.map((item) => (
          <PillButton
            key={item.id}
            active={economy === item.id}
            onClick={() => setEconomy(item.id)}
            color="#2563eb"
          >
            <span>{item.flag}</span>
            {item.label}
          </PillButton>
        ))}
      </div>
      <ChartPlot>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartRows}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="year" />
            <YAxis tickFormatter={(value) => `${formatFixed(value, 0)}%`} />
            <Tooltip formatter={(value: unknown, name: string) => [`${formatPercent(value, 2)}`, name]} />
            <Legend />
            <ReferenceLine y={0} stroke="#9ca3af" />
            <Line type="monotone" dataKey="yield" stroke="#3b82f6" strokeWidth={2} name="10-year yield" dot={false} />
            <Line type="monotone" dataKey="inflation" stroke="#ef4444" strokeWidth={2} name="Inflation rate" dot={false} />
            <Line
              type="monotone"
              dataKey="real"
              stroke="#8b5cf6"
              strokeWidth={3}
              name="Real interest rate"
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </ChartPlot>
      <ChartExplainer
        dataThrough={dataThroughLabel(
          built.yieldThrough,
          built.periodLabel
            ? `inflation ${built.periodLabel}`
            : built.inflationThrough
              ? `inflation through ${built.inflationThrough}`
              : null,
        )}
        stats={
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <StatCard label="10-year yield" value={formatPercent(last?.yield, 2)} hint={selected.label} tone="blue" />
            <StatCard label="Inflation" value={formatPercent(last?.inflation, 2)} hint="Annual CPI change" tone="red" />
            <StatCard
              label="Real rate"
              value={formatPercent(last?.real, 2)}
              hint="Yield minus inflation; negative means cash loses purchasing power"
              tone="purple"
            />
          </div>
        }
      >
        The real interest rate is the 10-year government yield minus that year’s inflation rate. When the purple line
        is below zero, bondholders are not being fully compensated for rising prices. US yields start in 1928;
        international series start in 1990. Use All Data in the date controls to see the full history.
      </ChartExplainer>
    </ChartFrame>
  )
}
