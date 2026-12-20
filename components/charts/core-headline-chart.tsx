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
  toFiniteNumber,
} from "@/lib/charts/chart-transforms"
import { ChartError, ChartExplainer, ChartFrame, ChartPlot, ChartSkeleton, PillButton, StatCard } from "./chart-frame"
import { useChartJson } from "./use-chart-json"

interface CoreHeadlineChartProps {
  startDate: string
  endDate: string
}

const MEASURES = [
  { id: "headline", label: "Headline CPI", color: "#ef4444", file: "usd-cpi.json", group: "core" },
  { id: "coreCpi", label: "Core CPI", color: "#3b82f6", file: "usd-core_cpi.json", group: "core" },
  { id: "pce", label: "PCE", color: "#f97316", file: "usd-pce.json", group: "core" },
  { id: "corePce", label: "Core PCE", color: "#8b5cf6", file: "usd-core_pce.json", group: "core" },
  { id: "ppi", label: "PPI", color: "#16a34a", file: "usd-ppi.json", group: "all" },
  { id: "chained", label: "Chained CPI", color: "#0891b2", file: "usd-chained_cpi.json", group: "all" },
] as const

const URLS = MEASURES.map((measure) => `/data/measures/${measure.file}`)

function ratesFromMeasure(file: any): Record<number, number> {
  const data = file?.data ?? {}
  const out: Record<number, number> = {}
  for (const [yearKey, row] of Object.entries<any>(data)) {
    const year = parseYear(yearKey)
    const rate = toFiniteNumber(row?.year_over_year_change)
    if (year !== null && rate !== null) out[year] = rate
  }
  return out
}

export default function CoreHeadlineChart({ startDate, endDate }: CoreHeadlineChartProps) {
  const { data, error, loading } = useChartJson<any>(URLS)
  const [mode, setMode] = useState<"core" | "all">("core")

  const startYear = Number.parseInt(startDate, 10)
  const endYear = Number.parseInt(endDate, 10)

  const built = useMemo(() => {
    if (!data) return null
    const maps: Record<string, Record<number, number>> = {}
    MEASURES.forEach((measure, index) => {
      maps[measure.id] = ratesFromMeasure(data[index])
    })
    const latestYear = parseYear(data[0]?.latest_year)
    const latestPeriod = data[0]?.data?.[String(latestYear)]?.latest_period ?? data[0]?.latest_year
    return { rows: mergeYearMaps(maps), latestYear, latestPeriod }
  }, [data])

  const chartRows = useMemo(() => {
    if (!built) return []
    return filterByYearRange(built.rows, startYear, endYear)
  }, [built, startYear, endYear])

  const visible = MEASURES.filter((measure) => mode === "all" || measure.group === "core")

  if (loading) return <ChartSkeleton />
  if (error || !built) return <ChartError message="Core and headline inflation measures are temporarily unavailable." />

  const last = [...chartRows].reverse().find((row) => Number.isFinite(row.headline as number))
  const gap =
    last && Number.isFinite(last.headline as number) && Number.isFinite(last.coreCpi as number)
      ? (last.headline as number) - (last.coreCpi as number)
      : null

  return (
    <ChartFrame
      chartId="core-headline-chart"
      title={`Core vs Headline Inflation (${startDate}-${endDate})`}
      subtitle="Annual US inflation rates for Headline CPI, Core CPI, PCE, Core PCE, PPI, and Chained CPI"
      filename="core-vs-headline-inflation"
    >
      <div className="flex flex-wrap gap-2 mb-4">
        <PillButton active={mode === "core"} onClick={() => setMode("core")} color="#3b82f6">
          Core vs Headline
        </PillButton>
        <PillButton active={mode === "all"} onClick={() => setMode("all")} color="#8b5cf6">
          All measures
        </PillButton>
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
            {visible.map((measure) => (
              <Line
                key={measure.id}
                type="monotone"
                dataKey={measure.id}
                stroke={measure.color}
                strokeWidth={measure.id === "headline" ? 3 : 2}
                name={measure.label}
                dot={false}
                connectNulls
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </ChartPlot>
      <ChartExplainer
        dataThrough={dataThroughLabel(built.latestYear, built.latestPeriod ? String(built.latestPeriod) : "BLS / BEA")}
        stats={
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <StatCard label="Headline CPI" value={formatPercent(last?.headline, 2)} hint="Latest plotted year" tone="red" />
            <StatCard label="Core CPI" value={formatPercent(last?.coreCpi, 2)} hint="Excludes food and energy" tone="blue" />
            <StatCard
              label="Headline − core"
              value={gap === null ? "N/A" : `${gap >= 0 ? "+" : ""}${formatFixed(gap, 2)} pp`}
              hint="Positive when food and energy lift headline inflation"
              tone="orange"
            />
          </div>
        }
      >
        Core measures strip out food and energy so the underlying trend is easier to see. PCE is the Federal Reserve’s
        preferred gauge; PPI tracks producer prices and often leads consumer prices. Switch to All measures to add PPI
        and Chained CPI. The current year uses the latest published monthly index, not a full-year average.
      </ChartExplainer>
    </ChartFrame>
  )
}
