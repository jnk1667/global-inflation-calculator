"use client"

import { useMemo, useState } from "react"
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, XAxis, YAxis } from "recharts"
import { Tooltip } from "@/components/loose-tooltip"
import {
  SUBSCRIPTION_GROUPS,
  annualLastPrice,
  dataThroughLabel,
  filterByYearRange,
  formatFixed,
  latestYear,
  mergeYearMaps,
  rebaseSeries,
  toFiniteNumber,
  yearValueMap,
} from "@/lib/charts/chart-transforms"
import { ChartError, ChartExplainer, ChartFrame, ChartPlot, ChartSkeleton, PillButton, StatCard } from "./chart-frame"
import { useChartJson } from "./use-chart-json"

interface SubscriptionInflationChartProps {
  startDate: string
  endDate: string
}

const URLS = ["/data/subscription-inflation.json"]

const GROUP_FILTERS = [
  { id: "all", label: "All services" },
  { id: "streaming", label: "Streaming" },
  { id: "music", label: "Music" },
  { id: "productivity", label: "Productivity" },
  { id: "lifestyle", label: "Lifestyle" },
] as const

const SERVICE_COLORS = [
  "#ef4444",
  "#3b82f6",
  "#f97316",
  "#8b5cf6",
  "#16a34a",
  "#0891b2",
  "#db2777",
  "#ca8a04",
  "#0f766e",
  "#7c3aed",
]

const DEFAULT_SERVICES = ["netflix", "spotify", "disney_plus"]

export default function SubscriptionInflationChart({ startDate, endDate }: SubscriptionInflationChartProps) {
  const { data, error, loading } = useChartJson<any>(URLS)
  const [group, setGroup] = useState<(typeof GROUP_FILTERS)[number]["id"]>("streaming")
  const [selected, setSelected] = useState<string[]>(DEFAULT_SERVICES)

  const startYear = Number.parseInt(startDate, 10)
  const endYear = Number.parseInt(endDate, 10)
  const file = data?.[0]

  const services = useMemo(() => {
    const list = Array.isArray(file?.services) ? file.services : []
    return list
      .map((service: any) => {
        const usd = service?.countries?.USD
        const defaultTierId =
          file?.summaryStats?.find((row: any) => row.id === service.id)?.defaultTierId ?? usd?.tiers?.[0]?.tierId
        const tier = usd?.tiers?.find((item: any) => item.tierId === defaultTierId) ?? usd?.tiers?.[0]
        const annual = annualLastPrice(tier?.priceHistory)
        if (!annual.length) return null
        return {
          id: service.id as string,
          name: service.name as string,
          group: SUBSCRIPTION_GROUPS[service.category] ?? "lifestyle",
          annual,
        }
      })
      .filter(Boolean) as Array<{
      id: string
      name: string
      group: string
      annual: Array<{ year: number; value: number }>
    }>
  }, [file])

  const visibleServices = services.filter((service) => group === "all" || service.group === group)

  const built = useMemo(() => {
    if (!file) return null
    const cpiRows = Array.isArray(file?.cpiBaselines?.USD?.data) ? file.cpiBaselines.USD.data : []
    const cpiPoints = cpiRows
      .map((row: { year: number; cpi: number }) => {
        const value = toFiniteNumber(row.cpi)
        return value === null ? null : { year: row.year, value }
      })
      .filter(Boolean) as Array<{ year: number; value: number }>

    const active = services.filter((service) => selected.includes(service.id))
    const launchYears = active
      .map((service) => service.annual[0]?.year)
      .filter((year): year is number => typeof year === "number")
    const baseYear = launchYears.length ? Math.min(...launchYears) : 2000
    const maps: Record<string, Record<number, number>> = {
      cpi: yearValueMap(
        rebaseSeries(cpiPoints, baseYear).length ? rebaseSeries(cpiPoints, baseYear) : rebaseSeries(cpiPoints, 2000),
      ),
    }
    for (const service of active) {
      const serviceBase = service.annual.find((point) => point.year >= baseYear)?.year ?? service.annual[0].year
      maps[service.id] = yearValueMap(rebaseSeries(service.annual, serviceBase))
    }

    return {
      rows: mergeYearMaps(maps),
      cpiThrough: latestYear(cpiPoints),
      serviceThrough: Math.max(0, ...services.map((service) => service.annual[service.annual.length - 1]?.year ?? 0)),
    }
  }, [file, services, selected, startYear])

  const chartRows = useMemo(() => {
    if (!built) return []
    return filterByYearRange(built.rows, startYear, endYear)
  }, [built, startYear, endYear])

  if (loading) return <ChartSkeleton />
  if (error || !file || !built) return <ChartError message="Subscription price data is temporarily unavailable." />

  const toggleService = (id: string) => {
    setSelected((prev) => {
      if (prev.includes(id)) return prev.length === 1 ? prev : prev.filter((item) => item !== id)
      if (prev.length >= 6) return prev
      return [...prev, id]
    })
  }

  const lastCpi = [...chartRows].reverse().find((row) => Number.isFinite(row.cpi as number))
  const firstSelected = services.find((service) => service.id === selected[0])
  const firstSeries = firstSelected?.annual ?? []
  const launch = firstSeries[0]
  const latest = firstSeries[firstSeries.length - 1]
  const serviceIncrease =
    launch && latest && launch.value !== 0 ? ((latest.value / launch.value - 1) * 100) : null

  return (
    <ChartFrame
      chartId="subscription-inflation-chart"
      title={`Subscription Price Increases vs Inflation (${startDate}-${endDate})`}
      subtitle="US price histories for 19 services compared with general CPI, indexed so each line starts at 100"
      filename="subscription-prices-vs-inflation"
    >
      <div className="flex flex-wrap gap-2 mb-3">
        {GROUP_FILTERS.map((item) => (
          <PillButton
            key={item.id}
            active={group === item.id}
            onClick={() => {
              setGroup(item.id)
              const next = services.filter((service) => item.id === "all" || service.group === item.id).slice(0, 3)
              if (next.length) setSelected(next.map((service) => service.id))
            }}
            color="#2563eb"
          >
            {item.label}
          </PillButton>
        ))}
      </div>
      <div className="flex flex-wrap gap-2 mb-4">
        {visibleServices.map((service, index) => {
          const isSelected = selected.includes(service.id)
          const disabled = !isSelected && selected.length >= 6
          return (
            <PillButton
              key={service.id}
              active={isSelected}
              disabled={disabled}
              onClick={() => !disabled && toggleService(service.id)}
              color={SERVICE_COLORS[index % SERVICE_COLORS.length]}
            >
              {service.name}
            </PillButton>
          )
        })}
      </div>
      <ChartPlot>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartRows}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="year" />
            <YAxis />
            <Tooltip formatter={(value: unknown, name: string) => [`${formatFixed(value, 1)}`, name]} />
            <Legend />
            <Line
              type="monotone"
              dataKey="cpi"
              stroke="#ef4444"
              strokeWidth={3}
              strokeDasharray="5 3"
              name="General CPI"
              dot={false}
            />
            {services
              .filter((service) => selected.includes(service.id))
              .map((service, index) => (
                <Line
                  key={service.id}
                  type="stepAfter"
                  dataKey={service.id}
                  stroke={SERVICE_COLORS[index % SERVICE_COLORS.length]}
                  strokeWidth={2}
                  name={service.name}
                  dot={false}
                  connectNulls
                />
              ))}
          </LineChart>
        </ResponsiveContainer>
      </ChartPlot>
      <ChartExplainer
        dataThrough={dataThroughLabel(
          built.serviceThrough || null,
          built.cpiThrough ? `CPI baseline through ${built.cpiThrough}` : "company price histories",
        )}
        stats={
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <StatCard
              label={firstSelected?.name ?? "Selected service"}
              value={serviceIncrease === null ? "N/A" : `${serviceIncrease >= 0 ? "+" : ""}${formatFixed(serviceIncrease, 1)}%`}
              hint={launch && latest ? `${launch.year}–${latest.year} list-price change` : "No price history"}
              tone="orange"
            />
            <StatCard label="CPI index" value={formatFixed(lastCpi?.cpi, 1)} hint="Rebased to the chart start year" tone="red" />
            <StatCard label="Services plotted" value={`${selected.length}`} hint="Maximum 6 for readability" tone="blue" />
          </div>
        }
      >
        Each service uses its default US tier and carries the last published monthly price through the rest of the
        year. Lines are rebased to 100 at the first year in the selected window so a jump from $8 to $16 reads as 200,
        while general CPI shows how much a typical basket rose over the same years. Filter by streaming, music,
        productivity, or lifestyle, or pick individual services.
      </ChartExplainer>
    </ChartFrame>
  )
}
