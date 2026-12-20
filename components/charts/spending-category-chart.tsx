"use client"

import { useMemo, useState } from "react"
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, XAxis, YAxis } from "recharts"
import { Tooltip } from "@/components/loose-tooltip"
import {
  SPENDING_CATEGORIES,
  annualLastPrice,
  averageIndexedSeries,
  dataThroughLabel,
  filterByYearRange,
  formatFixed,
  indexFromAnnualRates,
  latestYear,
  mergeYearMaps,
  pointsFromIndexArray,
  rebaseRecord,
  rebaseSeries,
  sortedYearEntries,
  yearValueMap,
  type YearValue,
} from "@/lib/charts/chart-transforms"
import { ChartError, ChartExplainer, ChartFrame, ChartPlot, ChartSkeleton, PillButton, StatCard } from "./chart-frame"
import { useChartJson } from "./use-chart-json"

interface SpendingCategoryChartProps {
  startDate: string
  endDate: string
}

const URLS = [
  "/data/faostat-food-cpi.json",
  "/data/dining-out-inflation.json",
  "/data/clothing-inflation.json",
  "/data/transportation-inflation.json",
  "/data/travel-inflation.json",
  "/data/energy-inflation.json",
  "/data/healthcare-inflation.json",
  "/data/education-inflation.json",
  "/data/subscription-inflation.json",
  "/data/usd-inflation.json",
]

type CategoryId = (typeof SPENDING_CATEGORIES)[number]["id"]

function rebaseIndexArray(rows: Array<{ year?: unknown; index?: unknown }> | undefined, baseYear: number) {
  return yearValueMap(rebaseSeries(pointsFromIndexArray(rows), baseYear))
}

function subscriptionComposite(file: any): { series: YearValue[]; startYear: number | null } {
  const services = Array.isArray(file?.services) ? file.services : []
  const rebased: YearValue[][] = []
  for (const service of services) {
    const usd = service?.countries?.USD
    const tier = usd?.tiers?.[0]
    const annual = annualLastPrice(tier?.priceHistory)
    if (annual.length < 2) continue
    rebased.push(rebaseSeries(annual, annual[0].year))
  }
  const composite = averageIndexedSeries(rebased)
  return { series: composite, startYear: composite[0]?.year ?? null }
}

export default function SpendingCategoryChart({ startDate, endDate }: SpendingCategoryChartProps) {
  const { data, error, loading } = useChartJson<any>(URLS)
  const [group, setGroup] = useState<"all" | "essentials" | "services" | "goods">("all")
  const [hidden, setHidden] = useState<Record<string, boolean>>({})

  const startYear = Number.parseInt(startDate, 10)
  const endYear = Number.parseInt(endDate, 10)

  const built = useMemo(() => {
    if (!data) return null
    const [food, dining, clothing, transport, travel, energy, healthcare, education, subscriptions, usd] = data

    const foodSeries = rebaseRecord(food?.data?.USA?.foodCpiIndex, 2000)
    const diningSeries = rebaseIndexArray(dining?.diningIndex?.USD?.data, 2000)
    const clothingSeries = rebaseIndexArray(clothing?.clothingIndex?.USD?.data, 2000)
    const transportSeries = rebaseIndexArray(transport?.transportIndex?.USD?.data, 2000)
    const carsSeries = rebaseIndexArray(transport?.usdSubCategories?.newVehicles?.data, 2000)
    const airfare = rebaseIndexArray(travel?.airfaresIndex?.USD?.data, 2000)
    const lodging = rebaseIndexArray(travel?.lodgingIndex?.USD?.data, 2000)
    const travelSeries: Record<number, number> = {}
    for (const year of new Set([...Object.keys(airfare), ...Object.keys(lodging)].map(Number))) {
      const values = [airfare[year], lodging[year]].filter((value) => Number.isFinite(value))
      if (values.length) travelSeries[year] = values.reduce((sum, value) => sum + value, 0) / values.length
    }

    const energyPoints = Array.isArray(energy?.data)
      ? energy.data
          .map((row: { year: number; energyCPI: number }) => ({ year: row.year, value: row.energyCPI }))
          .filter((row: YearValue) => Number.isFinite(row.value))
      : []
    const energySeries = yearValueMap(rebaseSeries(energyPoints, 2000))

    const educationPoints = Array.isArray(education?.data)
      ? education.data
          .map((row: { year: number; educationCPI: number }) => ({ year: row.year, value: row.educationCPI }))
          .filter((row: YearValue) => Number.isFinite(row.value))
      : []
    const educationSeries = yearValueMap(rebaseSeries(educationPoints, 2000))

    const healthcareRates = Array.isArray(healthcare?.data)
      ? healthcare.data.map((row: { year: number; healthcareInflation: number }) => ({
          year: row.year,
          rate: row.healthcareInflation,
        }))
      : []
    const healthcareSeries = indexFromAnnualRates(healthcareRates, 2000)

    const cpiSeries = rebaseRecord(usd?.data, 2000)
    const composite = subscriptionComposite(subscriptions)
    const subscriptionSeries = yearValueMap(composite.series)

    const rows = mergeYearMaps({
      food: foodSeries,
      dining: diningSeries,
      energy: energySeries,
      transport: transportSeries,
      cars: carsSeries,
      clothing: clothingSeries,
      healthcare: healthcareSeries,
      education: educationSeries,
      travel: travelSeries,
      subscriptions: subscriptionSeries,
      cpi: cpiSeries,
    })

    const latestCandidates = [
      latestYear(sortedYearEntries(food?.data?.USA?.foodCpiIndex)),
      latestYear(pointsFromIndexArray(dining?.diningIndex?.USD?.data)),
      latestYear(energyPoints),
      latestYear(educationPoints),
      healthcare?.data?.[healthcare.data.length - 1]?.year ?? null,
      composite.series.length ? composite.series[composite.series.length - 1].year : null,
    ].filter((year): year is number => typeof year === "number")

    return {
      rows,
      subscriptionStart: composite.startYear,
      dataThroughYear: latestCandidates.length ? Math.max(...latestCandidates) : null,
      categoryThroughYear: latestYear(pointsFromIndexArray(dining?.diningIndex?.USD?.data)),
    }
  }, [data])

  const visibleCategories = SPENDING_CATEGORIES.filter((category) => {
    if (hidden[category.id]) return false
    if (group === "all") return true
    if (category.id === "cpi") return true
    return category.group === group
  })

  const chartRows = useMemo(() => {
    if (!built) return []
    return filterByYearRange(built.rows, startYear, endYear)
  }, [built, startYear, endYear])

  if (loading) return <ChartSkeleton />
  if (error || !built) return <ChartError message="Spending-category inflation data is temporarily unavailable." />

  const lastRow = [...chartRows].reverse().find((row) => Number.isFinite(row.cpi as number))
  const foodGap =
    lastRow && Number.isFinite(lastRow.food as number) && Number.isFinite(lastRow.cpi as number)
      ? (lastRow.food as number) - (lastRow.cpi as number)
      : null
  const educationGap =
    lastRow && Number.isFinite(lastRow.education as number) && Number.isFinite(lastRow.cpi as number)
      ? (lastRow.education as number) - (lastRow.cpi as number)
      : null

  return (
    <ChartFrame
      chartId="spending-category-chart"
      title={`Inflation by Spending Category (${startDate}-${endDate})`}
      subtitle="Food, dining, energy, transport, cars, clothing, healthcare, education, travel, and subscriptions vs general CPI, rebased to 2000 = 100"
      filename="inflation-by-spending-category"
    >
      <div className="flex flex-wrap gap-2 mb-3">
        {(
          [
            ["all", "All categories"],
            ["essentials", "Essentials"],
            ["goods", "Goods"],
            ["services", "Services"],
          ] as const
        ).map(([id, label]) => (
          <PillButton key={id} active={group === id} onClick={() => setGroup(id)} color="#2563eb">
            {label}
          </PillButton>
        ))}
      </div>
      <div className="flex flex-wrap gap-2 mb-4">
        {SPENDING_CATEGORIES.map((category) => (
          <PillButton
            key={category.id}
            active={!hidden[category.id] && (group === "all" || category.id === "cpi" || category.group === group)}
            onClick={() => setHidden((prev) => ({ ...prev, [category.id]: !prev[category.id] }))}
            color={category.color}
          >
            {category.label}
          </PillButton>
        ))}
      </div>
      <ChartPlot>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartRows}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="year" />
            <YAxis />
            <Tooltip formatter={(value: unknown, name: string) => [`${formatFixed(value, 1)}`, name]} />
            <Legend />
            {visibleCategories.map((category) => (
              <Line
                key={category.id}
                type="monotone"
                dataKey={category.id}
                stroke={category.color}
                strokeWidth={category.id === "cpi" ? 3 : 2}
                strokeDasharray={category.id === "cpi" ? "5 3" : undefined}
                name={category.label}
                dot={false}
                connectNulls
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </ChartPlot>
      <ChartExplainer
        dataThrough={dataThroughLabel(
          built.dataThroughYear,
          built.categoryThroughYear
            ? `category CPI files through ${built.categoryThroughYear}; 2026 is partial where shown`
            : null,
        )}
        stats={
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <StatCard label="General CPI" value={formatFixed(lastRow?.cpi, 1)} hint="2000 = 100" tone="red" />
            <StatCard
              label="Food vs CPI"
              value={foodGap === null ? "N/A" : `${foodGap >= 0 ? "+" : ""}${formatFixed(foodGap, 1)}`}
              hint="Index-point gap in the latest plotted year"
              tone="green"
            />
            <StatCard
              label="Education vs CPI"
              value={educationGap === null ? "N/A" : `${educationGap >= 0 ? "+" : ""}${formatFixed(educationGap, 1)}`}
              hint="Tuition and education CPI vs general prices"
              tone="purple"
            />
          </div>
        }
      >
        Every series is rebased to 2000 = 100 so categories that originally used different base years can be compared
        on one chart. Healthcare is reconstructed from annual medical-care inflation rates. Subscriptions
        {built.subscriptionStart
          ? ` begin in ${built.subscriptionStart}, when enough US services have published prices, and are indexed to 100 at launch rather than 2000.`
          : " are shown when price histories are available."}{" "}
        Use the group buttons or category pills to isolate a few lines without clutter.
      </ChartExplainer>
    </ChartFrame>
  )
}
