"use client"

import { useMemo, useState } from "react"
import { Bar, BarChart, CartesianGrid, Cell, Legend, ReferenceLine, ResponsiveContainer, XAxis, YAxis } from "recharts"
import { Tooltip } from "@/components/loose-tooltip"
import {
  CURRENCY_META,
  annualRatesFromFactors,
  averageRate,
  dataThroughLabel,
  filterByYearRange,
  formatFixed,
  formatPercent,
  latestFullYear,
  peakRate,
  toFiniteNumber,
  type CurrencyCode,
} from "@/lib/charts/chart-transforms"
import { ChartError, ChartExplainer, ChartFrame, ChartPlot, ChartSkeleton, PillButton, StatCard } from "./chart-frame"
import { useChartJson } from "./use-chart-json"

interface CurrencyFile {
  currency?: string
  latest?: number
  data?: Record<string, number>
  seriesMeta?: {
    latestPeriodLabel?: string
    partialYear?: number
  }
}

interface AnnualInflationChartProps {
  startDate: string
  endDate: string
}

const URLS = CURRENCY_META.map((currency) => `/data/${currency.file}`)

export default function AnnualInflationChart({ startDate, endDate }: AnnualInflationChartProps) {
  const { data, error, loading } = useChartJson<CurrencyFile>(URLS)
  const [currency, setCurrency] = useState<CurrencyCode>("USD")

  const startYear = Number.parseInt(startDate, 10)
  const endYear = Number.parseInt(endDate, 10)
  const selectedMeta = CURRENCY_META.find((item) => item.code === currency) ?? CURRENCY_META[0]
  const selectedFile = data?.[CURRENCY_META.findIndex((item) => item.code === currency)] ?? null

  const rates = useMemo(() => annualRatesFromFactors(selectedFile?.data), [selectedFile])
  const filtered = useMemo(
    () => filterByYearRange(rates, startYear, endYear),
    [rates, startYear, endYear],
  )

  const partialYear = selectedFile?.seriesMeta?.partialYear ?? selectedFile?.latest ?? null
  const fullYear = latestFullYear(
    filtered.map((row) => row.year),
    partialYear,
  )
  const latestFull = filtered.find((row) => row.year === fullYear) ?? null
  const peak = peakRate(filtered.filter((row) => row.year !== partialYear || fullYear === partialYear))
  const periodAvg = averageRate(filtered.filter((row) => row.year !== partialYear || filtered.length === 1))
  const dataThrough = dataThroughLabel(
    selectedFile?.latest ?? latestFullYear(rates.map((row) => row.year), null),
    selectedFile?.seriesMeta?.latestPeriodLabel ?? null,
  )

  if (loading) return <ChartSkeleton />
  if (error || !data) return <ChartError message="Annual inflation rates are temporarily unavailable." />

  return (
    <ChartFrame
      chartId="annual-inflation-rate-chart"
      title={`Annual Inflation Rate by Year (${startDate}-${endDate})`}
      subtitle="Each year's inflation rate for the selected currency, using official CPI index changes"
      filename="annual-inflation-rate-by-year"
    >
      <div className="flex flex-wrap gap-2 mb-4">
        {CURRENCY_META.map((item) => (
          <PillButton
            key={item.code}
            active={currency === item.code}
            onClick={() => setCurrency(item.code)}
            color={item.color}
          >
            <span>{item.flag}</span>
            {item.code}
          </PillButton>
        ))}
      </div>
      <ChartPlot>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={filtered}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="year" />
            <YAxis tickFormatter={(value) => `${formatFixed(value, 0)}%`} />
            <Tooltip
              formatter={(value: unknown) => [`${formatPercent(value, 2)}`, `${selectedMeta.code} inflation`]}
            />
            <Legend />
            <ReferenceLine y={0} stroke="#9ca3af" />
            <Bar dataKey="rate" name={`${selectedMeta.name} annual inflation`} radius={[4, 4, 0, 0]}>
              {filtered.map((row) => (
                <Cell
                  key={row.year}
                  fill={(toFiniteNumber(row.rate) ?? 0) < 0 ? "#64748b" : selectedMeta.color}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartPlot>
      <ChartExplainer
        dataThrough={dataThrough}
        stats={
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <StatCard
              label="Latest full-year rate"
              value={formatPercent(latestFull?.rate, 2)}
              hint={latestFull ? `${selectedMeta.code} ${latestFull.year}` : "No full year in range"}
              tone="red"
            />
            <StatCard
              label="Peak year"
              value={peak ? `${peak.year}` : "N/A"}
              hint={peak ? formatPercent(peak.rate, 2) : "No finite rates"}
              tone="orange"
            />
            <StatCard
              label="Period average"
              value={formatPercent(periodAvg, 2)}
              hint={`${startDate}–${endDate}, excluding a partial current year when present`}
              tone="blue"
            />
          </div>
        }
      >
        Bars show the year-over-year change in the official consumer price index for {selectedMeta.name}. Colored
        bars are inflation; slate bars are years when prices fell. The current calendar year uses the latest published
        index and is labeled as partial in the data-through note.
      </ChartExplainer>
    </ChartFrame>
  )
}
