"use client"

import { useMemo, useState } from "react"
import { CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, XAxis, YAxis } from "recharts"
import { Tooltip } from "@/components/loose-tooltip"
import {
  dataThroughLabel,
  filterByYearRange,
  formatFixed,
  formatPercent,
  mergeYearMaps,
  parseYear,
  rebaseRecord,
  toFiniteNumber,
} from "@/lib/charts/chart-transforms"
import { ChartError, ChartExplainer, ChartFrame, ChartPlot, ChartSkeleton, PillButton, StatCard } from "./chart-frame"
import { useChartJson } from "./use-chart-json"

interface UkInflationMeasuresChartProps {
  startDate: string
  endDate: string
}

const URLS = ["/data/measures/gbp-cpi.json", "/data/measures/gbp-rpi.json", "/data/measures/gbp-cpih.json"]

function measureRates(file: any): Record<number, number> {
  const out: Record<number, number> = {}
  for (const [yearKey, row] of Object.entries<any>(file?.data ?? {})) {
    const year = parseYear(yearKey)
    const rate = toFiniteNumber(row?.year_over_year_change)
    if (year !== null && rate !== null) out[year] = rate
  }
  return out
}

function measureIndex(file: any): Record<string, number> {
  const out: Record<string, number> = {}
  for (const [yearKey, row] of Object.entries<any>(file?.data ?? {})) {
    const value = toFiniteNumber(row?.index_value)
    if (value !== null) out[yearKey] = value
  }
  return out
}

export default function UkInflationMeasuresChart({ startDate, endDate }: UkInflationMeasuresChartProps) {
  const { data, error, loading } = useChartJson<any>(URLS)
  const [mode, setMode] = useState<"rates" | "cumulative">("rates")

  const startYear = Number.parseInt(startDate, 10)
  const endYear = Number.parseInt(endDate, 10)

  const built = useMemo(() => {
    if (!data) return null
    const [cpi, rpi, cpih] = data
    const rateRows = mergeYearMaps({
      cpi: measureRates(cpi),
      rpi: measureRates(rpi),
      cpih: measureRates(cpih),
    })
    const cumulativeRows = mergeYearMaps({
      cpi: rebaseRecord(measureIndex(cpi), 1988),
      rpi: rebaseRecord(measureIndex(rpi), 1988),
      cpih: rebaseRecord(measureIndex(cpih), 1988),
    })
    const latestYear = parseYear(cpi?.latest_year)
    const latestPeriod = cpi?.data?.[String(latestYear)]?.latest_period ?? cpi?.latest_year
    return { rateRows, cumulativeRows, latestYear, latestPeriod }
  }, [data])

  const chartRows = useMemo(() => {
    if (!built) return []
    const source = mode === "rates" ? built.rateRows : built.cumulativeRows
    return filterByYearRange(source, startYear, endYear)
  }, [built, mode, startYear, endYear])

  if (loading) return <ChartSkeleton />
  if (error || !built) return <ChartError message="UK inflation measures are temporarily unavailable." />

  const lastRates = [...built.rateRows].reverse().find((row) => Number.isFinite(row.cpi as number))
  const lastCum = [...built.cumulativeRows].reverse().find((row) => Number.isFinite(row.rpi as number))
  const rpiGap =
    lastCum && Number.isFinite(lastCum.rpi as number) && Number.isFinite(lastCum.cpi as number)
      ? (lastCum.rpi as number) - (lastCum.cpi as number)
      : null

  return (
    <ChartFrame
      chartId="uk-inflation-measures-chart"
      title={`UK CPI vs RPI vs CPIH (${startDate}-${endDate})`}
      subtitle="Official UK inflation measures: annual rates and the cumulative gap since 1988"
      filename="uk-cpi-rpi-cpih"
    >
      <div className="flex flex-wrap gap-2 mb-4">
        <PillButton active={mode === "rates"} onClick={() => setMode("rates")} color="#3b82f6">
          Annual rates
        </PillButton>
        <PillButton active={mode === "cumulative"} onClick={() => setMode("cumulative")} color="#8b5cf6">
          Cumulative index (1988 = 100)
        </PillButton>
      </div>
      <ChartPlot>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartRows}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="year" />
            <YAxis tickFormatter={(value) => (mode === "rates" ? `${formatFixed(value, 0)}%` : formatFixed(value, 0))} />
            <Tooltip
              formatter={(value: unknown, name: string) => [
                mode === "rates" ? formatPercent(value, 2) : formatFixed(value, 1),
                name,
              ]}
            />
            <Legend />
            {mode === "rates" ? <ReferenceLine y={0} stroke="#9ca3af" /> : null}
            <Line type="monotone" dataKey="cpi" stroke="#3b82f6" strokeWidth={3} name="CPI" dot={false} connectNulls />
            <Line type="monotone" dataKey="cpih" stroke="#8b5cf6" strokeWidth={2} name="CPIH" dot={false} connectNulls />
            <Line type="monotone" dataKey="rpi" stroke="#ef4444" strokeWidth={2} name="RPI" dot={false} connectNulls />
          </LineChart>
        </ResponsiveContainer>
      </ChartPlot>
      <ChartExplainer
        dataThrough={dataThroughLabel(built.latestYear, built.latestPeriod ? String(built.latestPeriod) : "ONS")}
        stats={
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <StatCard label="CPI" value={formatPercent(lastRates?.cpi, 2)} hint="Latest annual rate" tone="blue" />
            <StatCard label="CPIH" value={formatPercent(lastRates?.cpih, 2)} hint="CPI including owner-occupiers' housing" tone="purple" />
            <StatCard
              label="RPI vs CPI gap"
              value={rpiGap === null ? "N/A" : `${rpiGap >= 0 ? "+" : ""}${formatFixed(rpiGap, 1)}`}
              hint="Cumulative index points since 1988 = 100"
              tone="red"
            />
          </div>
        }
      >
        CPI is the Bank of England’s target measure. CPIH adds owner-occupiers’ housing costs and is the ONS lead
        measure. RPI is the older retail prices index and usually runs higher because of its formula and coverage.
        Switch to the cumulative view to see how that formula gap compounds after rebasing all three series to 1988 =
        100. CPI and CPIH start in 1988; RPI is available from 1987.
      </ChartExplainer>
    </ChartFrame>
  )
}
