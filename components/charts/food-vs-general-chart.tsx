"use client"

import { useMemo, useState } from "react"
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, XAxis, YAxis } from "recharts"
import { Tooltip } from "@/components/loose-tooltip"
import {
  FAOSTAT_COUNTRIES,
  dataThroughLabel,
  filterByYearRange,
  formatFixed,
  latestYear,
  mergeYearMaps,
  pointsFromIndexArray,
  rebaseRecord,
  rebaseSeries,
  sortedYearEntries,
  yearValueMap,
} from "@/lib/charts/chart-transforms"
import { ChartError, ChartExplainer, ChartFrame, ChartPlot, ChartSkeleton, PillButton, StatCard } from "./chart-frame"
import { useChartJson } from "./use-chart-json"

interface FoodVsGeneralChartProps {
  startDate: string
  endDate: string
}

const URLS = ["/data/faostat-food-cpi.json", "/data/dining-out-inflation.json"]

export default function FoodVsGeneralChart({ startDate, endDate }: FoodVsGeneralChartProps) {
  const { data, error, loading } = useChartJson<any>(URLS)
  const [country, setCountry] = useState<(typeof FAOSTAT_COUNTRIES)[number]["iso3"]>("USA")
  const [showDining, setShowDining] = useState(true)

  const startYear = Number.parseInt(startDate, 10)
  const endYear = Number.parseInt(endDate, 10)
  const selected = FAOSTAT_COUNTRIES.find((item) => item.iso3 === country) ?? FAOSTAT_COUNTRIES[0]

  const built = useMemo(() => {
    if (!data) return null
    const [foodFile, diningFile] = data
    const countryData = foodFile?.data?.[country]
    const food = rebaseRecord(countryData?.foodCpiIndex, 2000)
    const general = rebaseRecord(countryData?.generalCpiIndex, 2000)
    const diningPoints = pointsFromIndexArray(diningFile?.diningIndex?.[selected.currency]?.data)
    const dining = yearValueMap(rebaseSeries(diningPoints, 2000))
    const rows = mergeYearMaps({
      food,
      general,
      dining,
    })
    return {
      rows,
      hasDining: diningPoints.length > 0 && Number.isFinite(dining[2000]),
      foodThrough: latestYear(sortedYearEntries(countryData?.foodCpiIndex)),
      diningThrough: latestYear(diningPoints),
    }
  }, [data, country, selected.currency])

  const chartRows = useMemo(() => {
    if (!built) return []
    return filterByYearRange(built.rows, startYear, endYear)
  }, [built, startYear, endYear])

  if (loading) return <ChartSkeleton />
  if (error || !built) return <ChartError message="Food and grocery inflation data is temporarily unavailable." />

  const last = [...chartRows].reverse().find((row) => Number.isFinite(row.food as number))
  const gap =
    last && Number.isFinite(last.food as number) && Number.isFinite(last.general as number)
      ? (last.food as number) - (last.general as number)
      : null

  return (
    <ChartFrame
      chartId="food-vs-general-chart"
      title={`Food & Grocery Inflation vs General Inflation (${startDate}-${endDate})`}
      subtitle="Grocery CPI compared with headline CPI across 9 countries, rebased to 2000 = 100"
      filename="food-grocery-vs-general-inflation"
    >
      <div className="flex flex-wrap gap-2 mb-3">
        {FAOSTAT_COUNTRIES.map((item) => (
          <PillButton
            key={item.iso3}
            active={country === item.iso3}
            onClick={() => setCountry(item.iso3)}
            color="#16a34a"
          >
            <span>{item.flag}</span>
            {item.name}
          </PillButton>
        ))}
      </div>
      {built.hasDining ? (
        <div className="flex flex-wrap gap-2 mb-4">
          <PillButton active={showDining} onClick={() => setShowDining((value) => !value)} color="#d97706">
            {showDining ? "Hide dining out" : "Show dining out"}
          </PillButton>
        </div>
      ) : null}
      <ChartPlot>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartRows}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="year" />
            <YAxis />
            <Tooltip formatter={(value: unknown, name: string) => [`${formatFixed(value, 1)}`, name]} />
            <Legend />
            <Line type="monotone" dataKey="food" stroke="#16a34a" strokeWidth={3} name="Food & grocery CPI" dot={false} />
            <Line
              type="monotone"
              dataKey="general"
              stroke="#3b82f6"
              strokeWidth={2}
              name="General CPI"
              dot={false}
            />
            {showDining && built.hasDining ? (
              <Line
                type="monotone"
                dataKey="dining"
                stroke="#d97706"
                strokeWidth={2}
                name="Dining out"
                dot={false}
                connectNulls
              />
            ) : null}
          </LineChart>
        </ResponsiveContainer>
      </ChartPlot>
      <ChartExplainer
        dataThrough={dataThroughLabel(
          built.foodThrough,
          built.diningThrough ? `dining-out series through ${built.diningThrough}` : "FAOSTAT / Stats NZ",
        )}
        stats={
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <StatCard label="Food index" value={formatFixed(last?.food, 1)} hint={`${selected.name}, 2000 = 100`} tone="green" />
            <StatCard label="General CPI" value={formatFixed(last?.general, 1)} hint="2000 = 100" tone="blue" />
            <StatCard
              label="Food vs general"
              value={gap === null ? "N/A" : `${gap >= 0 ? "+" : ""}${formatFixed(gap, 1)}`}
              hint="Index-point gap"
              tone="orange"
            />
          </div>
        }
      >
        FAOSTAT food and general CPI indexes are rebased to 2000 = 100 for {selected.name}. When dining-out CPI is
        available for the matching currency, the optional orange line shows restaurant inflation on the same base.
        Grocery prices often jump faster than headline inflation during commodity shocks, then lag when energy prices
        ease.
      </ChartExplainer>
    </ChartFrame>
  )
}
