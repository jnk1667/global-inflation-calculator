"use client"

import { useState, useEffect, useMemo, useCallback } from "react"
import { LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Legend } from "recharts"
import { Tooltip } from "@/components/loose-tooltip"
import Link from "next/link"
import {
  TrendingUp,
  Plus,
  Trash2,
  BookOpen,
  Info,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  DollarSign,
  Calendar,
  Layers,
} from "lucide-react"
import FAQ from "@/components/faq"
import { supabase } from "@/lib/supabase"
import { getCachedContent } from "@/lib/cached-content"

// ─── Types ────────────────────────────────────────────────────────────────────

interface PricePoint {
  year: number
  month: number
  price: number
  note: string
}

interface Tier {
  tierId: string
  tierName: string
  description: string
  priceHistory: PricePoint[]
}

interface CountryData {
  country: string
  currency: string
  symbol: string
  launchYear: number
  tiers: Tier[]
}

interface Service {
  id: string
  name: string
  category: string
  url: string
  description: string
  countries: Record<string, CountryData>
}

interface SummaryStats {
  id: string
  name: string
  defaultTierId: string
  launchYear: number
  launchPrice: number
  currentPrice: number
  totalIncreasePct: number
  cpiIncreasePct: number
  vsInflationMultiple: number
  currentTierName: string
}

interface CpiBaseline {
  source: string
  index_base_year: number
  data: { year: number; cpi: number }[]
}

interface SubscriptionData {
  metadata: { lastUpdated: string; currencies: string[]; sources: string[]; notes: string }
  cpiBaselines: Record<string, CpiBaseline>
  services: Service[]
  summaryStats: SummaryStats[]
}

interface SelectedSubscription {
  uid: string
  serviceId: string
  tierId: string
  startYear: number
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const CATEGORY_LABELS: Record<string, string> = {
  streaming_video: "Streaming Video",
  music_audio: "Music & Audio",
  retail_streaming: "Retail & Streaming",
  productivity: "Productivity & Software",
  fitness: "Fitness",
  cloud_storage: "Cloud Storage",
  professional: "Professional",
  education: "Education & News",
}

const CATEGORY_COLORS: Record<string, string> = {
  streaming_video: "#3b82f6",
  music_audio: "#22c55e",
  retail_streaming: "#f97316",
  productivity: "#8b5cf6",
  fitness: "#ef4444",
  cloud_storage: "#06b6d4",
  professional: "#f59e0b",
  education: "#ec4899",
}

const LINE_COLORS = [
  "#3b82f6", "#22c55e", "#f97316", "#8b5cf6",
  "#ef4444", "#06b6d4", "#f59e0b", "#ec4899",
  "#10b981", "#6366f1",
]

function getPriceForYear(tier: Tier, year: number): number | null {
  const sorted = [...tier.priceHistory].sort((a, b) => a.year - b.year || a.month - b.month)
  if (year < sorted[0].year) return null
  let last = sorted[0].price
  for (const p of sorted) {
    if (p.year <= year) last = p.price
    else break
  }
  return last
}

function getCpiForYear(cpiData: { year: number; cpi: number }[], year: number): number {
  const entry = cpiData.find((d) => d.year === year)
  if (entry) return entry.cpi
  const sorted = [...cpiData].sort((a, b) => a.year - b.year)
  return sorted[sorted.length - 1].cpi
}

function formatCurrency(val: number, symbol = "$"): string {
  return `${symbol}${val.toFixed(2)}`
}

// ─── Main component ───────────────────────────────────────────────────────────

function AddToTrackerButton({ onAdd }: { onAdd: () => void }) {
  const [added, setAdded] = useState(false)
  const handleClick = () => {
    onAdd()
    setAdded(true)
    setTimeout(() => setAdded(false), 2000)
  }
  return (
    <button
      onClick={handleClick}
      className={`text-xs px-2.5 py-1 rounded-lg transition-all duration-200 flex-shrink-0 ml-2 font-medium ${
        added
          ? "bg-green-500 text-white"
          : "bg-blue-600 hover:bg-blue-700 text-white"
      }`}
    >
      {added ? "Added!" : "+ Add to tracker"}
    </button>
  )
}

export default function SubscriptionInflationCalculatorPage() {
  const [data, setData] = useState<SubscriptionData | null>(null)
  const [loadingData, setLoadingData] = useState(true)
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const [selectedSubs, setSelectedSubs] = useState<SelectedSubscription[]>([
    { uid: "init-1", serviceId: "netflix", tierId: "standard", startYear: 2015 },
    { uid: "init-2", serviceId: "spotify", tierId: "individual", startYear: 2015 },
  ])
  const [showAddPanel, setShowAddPanel] = useState(false)
  const [addServiceId, setAddServiceId] = useState("")
  const [addTierId, setAddTierId] = useState("")
  const [addStartYear, setAddStartYear] = useState(2015)
  const [showInflationLine, setShowInflationLine] = useState(true)
  const [trackerCurrency, setTrackerCurrency] = useState("USD")

  // ── Subscription Creep Calculator state ──────────────────────────────────────
  const [calcCurrency, setCalcCurrency] = useState("USD")
  const [calcServiceId, setCalcServiceId] = useState("")
  const [calcTierId, setCalcTierId] = useState("")
  const [calcStartYear, setCalcStartYear] = useState(2018)
  // Custom mode (service not in dataset)
  const [calcMode, setCalcMode] = useState<"tracked" | "custom">("tracked")
  const [calcCustomName, setCalcCustomName] = useState("")
  const [calcCustomStartPrice, setCalcCustomStartPrice] = useState("")
  const [calcCustomCurrentPrice, setCalcCustomCurrentPrice] = useState("")
  const [calcCustomStartYear, setCalcCustomStartYear] = useState(2018)
  const [calcProjectYears, setCalcProjectYears] = useState(5)

  const [blogContent, setBlogContent] = useState("")
  const [blogLoading, setBlogLoading] = useState(true)
  const [expandedService, setExpandedService] = useState<string | null>(null)

  // Load JSON data
  useEffect(() => {
    fetch("/data/subscription-inflation.json")
      .then((r) => r.json())
      .then((d: SubscriptionData) => {
        setData(d)
        setLoadingData(false)
      })
      .catch(() => setLoadingData(false))
  }, [])

  // Load blog essay from Supabase
  useEffect(() => {
    const loadBlog = async () => {
      const defaultContent = `## The Subscription Inflation Nobody Talks About\n\nSubscription prices have risen far faster than official inflation — this calculator shows exactly how much.`
      try {
        const content = await getCachedContent("subscription_inflation_essay", async () => {
          const { data: row, error } = await supabase
            .from("seo_content")
            .select("content")
            .eq("id", "subscription_inflation_essay")
            .single()
          if (error || !row?.content) return defaultContent
          return row.content
        })
        setBlogContent(content)
      } catch {
        setBlogContent(defaultContent)
      } finally {
        setBlogLoading(false)
      }
    }
    loadBlog()
  }, [])

  // Set default tier when service changes in add panel
  useEffect(() => {
    if (!data || !addServiceId) { setAddTierId(""); return }
    const svc = data.services.find((s) => s.id === addServiceId)
    const tiers = svc?.countries?.[trackerCurrency]?.tiers ?? []
    if (tiers.length) setAddTierId(tiers[0].tierId)
  }, [addServiceId, data, trackerCurrency])

  // Set default tier + start year for the Creep Calculator when service/currency changes
  useEffect(() => {
    if (!data || !calcServiceId) { setCalcTierId(""); return }
    const svc = data.services.find((s) => s.id === calcServiceId)
    const countryData = svc?.countries?.[calcCurrency]
    const tiers = countryData?.tiers ?? []
    const launchYear = countryData?.launchYear ?? 2015
    if (tiers.length) {
      setCalcTierId(tiers[0].tierId)
      // Always snap to launch year so the user always gets results immediately
      setCalcStartYear(launchYear)
    }
  }, [calcServiceId, calcCurrency, data])

  const services = useMemo(() => data?.services ?? [], [data])
  const cpiData = useMemo(() => data?.cpiBaselines?.[trackerCurrency]?.data ?? [], [data, trackerCurrency])
  const summaryStats = useMemo(() => data?.summaryStats ?? [], [data])

  const categories = useMemo(() => {
    const cats = Array.from(new Set(services.map((s) => s.category)))
    return cats
  }, [services])

  const filteredServices = useMemo(() => {
    if (selectedCategory === "all") return services
    return services.filter((s) => s.category === selectedCategory)
  }, [services, selectedCategory])

  // ── Currency symbols ──────────────────────────────────────────────────────────
  const CURRENCY_META: Record<string, { symbol: string; label: string }> = {
    USD: { symbol: "$",  label: "US Dollar (USD)"         },
    GBP: { symbol: "£",  label: "British Pound (GBP)"     },
    EUR: { symbol: "€",  label: "Euro (EUR)"               },
    CAD: { symbol: "CA$",label: "Canadian Dollar (CAD)"   },
    AUD: { symbol: "A$", label: "Australian Dollar (AUD)" },
    CHF: { symbol: "CHF",label: "Swiss Franc (CHF)"       },
    JPY: { symbol: "¥",  label: "Japanese Yen (JPY)"      },
    NZD: { symbol: "NZ$",label: "New Zealand Dollar (NZD)"},
  }

  // ── Subscription Creep Calculator results ─────────────────────────────────────
  const calcResults = useMemo(() => {
    if (!data) return null
    const cpiSeries = data.cpiBaselines[calcCurrency]?.data ?? []

    let startPrice: number | null = null
    let currentPrice: number | null = null
    let startYear: number = calcStartYear
    let label = ""

    if (calcMode === "tracked") {
      const svc = services.find((s) => s.id === calcServiceId)
      const countryData = svc?.countries?.[calcCurrency]
      const tier = countryData?.tiers.find((t) => t.tierId === calcTierId)
      if (!svc || !countryData || !tier) return null
      label = `${svc.name} — ${tier.tierName}`
      startYear = calcStartYear
      startPrice = getPriceForYear(tier, startYear)
      currentPrice = getPriceForYear(tier, 2026)
    } else {
      const sp = parseFloat(calcCustomStartPrice)
      const cp = parseFloat(calcCustomCurrentPrice)
      if (!calcCustomName.trim() || isNaN(sp) || isNaN(cp) || sp <= 0 || cp <= 0) return null
      label = calcCustomName.trim()
      startYear = calcCustomStartYear
      startPrice = sp
      currentPrice = cp
    }

    if (startPrice === null || currentPrice === null || startPrice <= 0) return null

    const years = 2026 - startYear
    if (years <= 0) return null

    // CPI growth over the same period
    const cpiStart = getCpiForYear(cpiSeries, startYear)
    const cpiNow   = getCpiForYear(cpiSeries, 2026)
    const cpiGrowthPct = ((cpiNow - cpiStart) / cpiStart) * 100

    // Subscription growth
    const subGrowthPct = ((currentPrice - startPrice) / startPrice) * 100

    // Price if it had only risen with CPI
    const priceIfCpiOnly = startPrice * (cpiNow / cpiStart)

    // Excess above inflation
    const excessMonthly = currentPrice - priceIfCpiOnly
    const excessAnnual  = excessMonthly * 12
    const excessPct     = subGrowthPct - cpiGrowthPct

    // Annualised creep rate (CAGR)
    const annualisedCreepRate = (Math.pow(currentPrice / startPrice, 1 / years) - 1) * 100

    // Annualised CPI rate for same period
    const annualisedCpiRate = (Math.pow(cpiNow / cpiStart, 1 / years) - 1) * 100

    // Forward projection using subscription CAGR
    const projectedPrice = currentPrice * Math.pow(1 + annualisedCreepRate / 100, calcProjectYears)
    const projectedIfCpi = currentPrice * Math.pow(1 + annualisedCpiRate  / 100, calcProjectYears)

    // Cumulative overpayment (sum of monthly excess for each year at that year's actual vs CPI price)
    let cumulativeOverpaid = 0
    for (let y = startYear; y <= 2026; y++) {
      let actualY: number | null = null
      if (calcMode === "tracked") {
        const svc = services.find((s) => s.id === calcServiceId)
        const tier = svc?.countries?.[calcCurrency]?.tiers.find((t) => t.tierId === calcTierId)
        actualY = tier ? getPriceForYear(tier, y) : null
      } else {
        // Linear interpolation between start and current for custom
        const t = years > 0 ? (y - startYear) / years : 0
        actualY = startPrice! + (currentPrice - startPrice!) * t
      }
      if (actualY === null) continue
      const cpiY = getCpiForYear(cpiSeries, y)
      const cpiAdjustedY = startPrice! * (cpiY / cpiStart)
      cumulativeOverpaid += Math.max(0, (actualY - cpiAdjustedY) * 12)
    }

    const sym = CURRENCY_META[calcCurrency]?.symbol ?? calcCurrency

    return {
      label,
      startYear,
      years,
      startPrice,
      currentPrice,
      priceIfCpiOnly,
      subGrowthPct,
      cpiGrowthPct,
      excessPct,
      excessMonthly,
      excessAnnual,
      annualisedCreepRate,
      annualisedCpiRate,
      projectedPrice,
      projectedIfCpi,
      cumulativeOverpaid,
      sym,
      currency: calcCurrency,
    }
  }, [data, calcMode, calcCurrency, calcServiceId, calcTierId, calcStartYear,
      calcCustomName, calcCustomStartPrice, calcCustomCurrentPrice, calcCustomStartYear,
      calcProjectYears, services])

  // Year range covered by all selected subs
  const yearRange = useMemo(() => {
    if (!selectedSubs.length || !data) return { min: 2015, max: 2026 }
    const min = Math.min(...selectedSubs.map((s) => s.startYear))
    const max = 2026
    return { min, max }
  }, [selectedSubs, data])

  // Build chart data: one row per year, one column per sub + inflation baseline
  const chartData = useMemo(() => {
    if (!data) return []
    const years = Array.from(
      { length: yearRange.max - yearRange.min + 1 },
      (_, i) => yearRange.min + i
    )

    return years.map((year) => {
      const row: Record<string, number | string> = { year }

      selectedSubs.forEach((sel) => {
        const svc = services.find((s) => s.id === sel.serviceId)
        const tier = svc?.countries?.[trackerCurrency]?.tiers.find((t) => t.tierId === sel.tierId)
        if (!tier) return
        if (year < sel.startYear) return
        const price = getPriceForYear(tier, year)
        if (price !== null) {
          const key = `${sel.uid}`
          row[key] = price
        }
      })

      // CPI-adjusted baseline for each sub (what the start price would cost at CPI growth)
      if (showInflationLine) {
        selectedSubs.forEach((sel) => {
          const svc = services.find((s) => s.id === sel.serviceId)
          const tier = svc?.countries?.[trackerCurrency]?.tiers.find((t) => t.tierId === sel.tierId)
          if (!tier) return
          if (year < sel.startYear) return
          const startPrice = getPriceForYear(tier, sel.startYear)
          if (startPrice === null) return
          const baseCpi = getCpiForYear(cpiData, sel.startYear)
          const currCpi = getCpiForYear(cpiData, year)
          row[`${sel.uid}_cpi`] = parseFloat(((startPrice * currCpi) / baseCpi).toFixed(2))
        })
      }

      return row
    })
  }, [data, selectedSubs, yearRange, services, cpiData, showInflationLine])

  // Monthly totals per year
  const monthlyTotals = useMemo(() => {
    if (!data) return []
    const latest = chartData[chartData.length - 1]
    if (!latest) return []
    return selectedSubs.map((sel) => {
      const svc = services.find((s) => s.id === sel.serviceId)
      const tier = svc?.countries?.[trackerCurrency]?.tiers.find((t) => t.tierId === sel.tierId)
      const startPrice = tier ? getPriceForYear(tier, sel.startYear) ?? 0 : 0
      const currentPrice = tier ? getPriceForYear(tier, 2026) ?? 0 : 0
      const cpiStart = getCpiForYear(cpiData, sel.startYear)
      const cpiNow = getCpiForYear(cpiData, 2026)
      const ifCpiOnly = parseFloat(((startPrice * cpiNow) / cpiStart).toFixed(2))
      const overcharge = parseFloat((currentPrice - ifCpiOnly).toFixed(2))
      return {
        uid: sel.uid,
        name: svc?.name ?? "",
        tierName: tier?.tierName ?? "",
        startYear: sel.startYear,
        startPrice,
        currentPrice,
        ifCpiOnly,
        overcharge,
        pctIncrease: startPrice > 0 ? (((currentPrice - startPrice) / startPrice) * 100) : 0,
        annualCost: currentPrice * 12,
        annualExtra: overcharge * 12,
      }
    })
  }, [data, selectedSubs, chartData, services, cpiData])

  const totalMonthly = useMemo(
    () => monthlyTotals.reduce((s, r) => s + r.currentPrice, 0),
    [monthlyTotals]
  )
  const totalMonthlyIfCpi = useMemo(
    () => monthlyTotals.reduce((s, r) => s + r.ifCpiOnly, 0),
    [monthlyTotals]
  )
  const totalOvercharge = useMemo(
    () => monthlyTotals.reduce((s, r) => s + r.overcharge, 0),
    [monthlyTotals]
  )

  const addSubscription = useCallback(() => {
    if (!addServiceId || !addTierId) return
    const uid = `sub-${Date.now()}`
    setSelectedSubs((prev) => [...prev, { uid, serviceId: addServiceId, tierId: addTierId, startYear: addStartYear }])
    setShowAddPanel(false)
    setAddServiceId("")
    setAddTierId("")
  }, [addServiceId, addTierId, addStartYear])

  const removeSubscription = useCallback((uid: string) => {
    setSelectedSubs((prev) => prev.filter((s) => s.uid !== uid))
  }, [])

  const getLabelForSub = useCallback(
    (sel: SelectedSubscription) => {
      const svc = services.find((s) => s.id === sel.serviceId)
      const tier = svc?.countries?.[trackerCurrency]?.tiers.find((t) => t.tierId === sel.tierId)
      return `${svc?.name ?? sel.serviceId} — ${tier?.tierName ?? sel.tierId}`
    },
    [services]
  )

  if (loadingData) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-500 dark:text-gray-400 text-sm">Loading subscription data...</p>
        </div>
      </div>
    )
  }

  return (
    <main className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <div className="max-w-6xl mx-auto px-4 pt-28 sm:pt-36 pb-12 space-y-8">

        {/* ── Title ── */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 text-xs font-semibold px-3 py-1 rounded-full border border-blue-200 dark:border-blue-800 uppercase tracking-wide">
            <TrendingUp className="w-3.5 h-3.5" />
            Subscription Creep Tracker
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white text-balance">
            Subscription Inflation Calculator
          </h1>
          <p className="text-gray-500 dark:text-gray-400 max-w-2xl mx-auto text-balance leading-relaxed">
            See exactly how much your streaming and software subscriptions have risen above
            inflation since you started paying — and how much extra you are paying vs what CPI alone would justify.
          </p>
        </div>

        {/* ── Summary stats strip ── */}
        {summaryStats.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              {
                label: "Fastest rising",
                value: summaryStats.sort((a, b) => b.totalIncreasePct - a.totalIncreasePct)[0]?.name,
                sub: `+${summaryStats[0]?.totalIncreasePct?.toFixed(0) ?? 0}% since launch`,
                color: "text-red-600 dark:text-red-400",
                bg: "bg-red-50 dark:bg-red-950 border-red-100 dark:border-red-900",
              },
              {
                label: "Most vs inflation",
                value: summaryStats.sort((a, b) => b.vsInflationMultiple - a.vsInflationMultiple)[0]?.name,
                sub: `${summaryStats.sort((a, b) => b.vsInflationMultiple - a.vsInflationMultiple)[0]?.vsInflationMultiple?.toFixed(1) ?? 0}x faster than CPI`,
                color: "text-orange-600 dark:text-orange-400",
                bg: "bg-orange-50 dark:bg-orange-950 border-orange-100 dark:border-orange-900",
              },
              {
                label: "Best price discipline",
                value: summaryStats.sort((a, b) => a.totalIncreasePct - b.totalIncreasePct)[0]?.name,
                sub: `+${summaryStats.sort((a, b) => a.totalIncreasePct - b.totalIncreasePct)[0]?.totalIncreasePct?.toFixed(0) ?? 0}% since launch`,
                color: "text-green-600 dark:text-green-400",
                bg: "bg-green-50 dark:bg-green-950 border-green-100 dark:border-green-900",
              },
              {
                label: "Services tracked",
                value: `${services.length}`,
                sub: "with full price history",
                color: "text-blue-600 dark:text-blue-400",
                bg: "bg-blue-50 dark:bg-blue-950 border-blue-100 dark:border-blue-900",
              },
            ].map((stat) => (
              <div key={stat.label} className={`rounded-xl border p-4 ${stat.bg}`}>
                <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">{stat.label}</div>
                <div className={`text-base font-bold ${stat.color}`}>{stat.value}</div>
                <div className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{stat.sub}</div>
              </div>
            ))}
          </div>
        )}

        {/* ── Subscription Creep Calculator ── */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-gray-100 dark:border-gray-800">
            <div className="flex items-center gap-2 mb-1">
              <DollarSign className="w-4 h-4 text-blue-500" />
              <h2 className="font-semibold text-gray-900 dark:text-white">Subscription Creep Calculator</h2>
            </div>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              How much of your subscription increase is above inflation? Enter any service — tracked or custom.
            </p>
          </div>

          <div className="p-5 space-y-5">

            {/* Mode toggle + currency selector row */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden text-sm font-medium">
                <button
                  onClick={() => setCalcMode("tracked")}
                  className={`px-4 py-2 transition-colors ${calcMode === "tracked" ? "bg-blue-600 text-white" : "bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"}`}
                >
                  Tracked service
                </button>
                <button
                  onClick={() => setCalcMode("custom")}
                  className={`px-4 py-2 transition-colors ${calcMode === "custom" ? "bg-blue-600 text-white" : "bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"}`}
                >
                  Custom / unlisted
                </button>
              </div>

              <div className="ml-auto flex items-center gap-2">
                <label className="text-xs text-gray-500 dark:text-gray-400 font-medium">Currency</label>
                <select
                  value={calcCurrency}
                  onChange={(e) => { setCalcCurrency(e.target.value); setCalcServiceId("") }}
                  className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {Object.entries(CURRENCY_META).map(([code, meta]) => (
                    <option key={code} value={code}>{meta.label}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Inputs */}
            {calcMode === "tracked" ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-1 block">Service</label>
                  <select
                    value={calcServiceId}
                    onChange={(e) => setCalcServiceId(e.target.value)}
                    className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select service…</option>
                    {services
                      .filter((s) => !!s.countries?.[calcCurrency])
                      .map((s) => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-1 block">Plan / Tier</label>
                  <select
                    value={calcTierId}
                    onChange={(e) => setCalcTierId(e.target.value)}
                    disabled={!calcServiceId}
                    className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-40"
                  >
                    {(services.find((s) => s.id === calcServiceId)?.countries?.[calcCurrency]?.tiers ?? []).map((t) => (
                      <option key={t.tierId} value={t.tierId}>{t.tierName}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-1 block">I started paying in</label>
                  {(() => {
                    const launchYear = services.find((s) => s.id === calcServiceId)?.countries?.[calcCurrency]?.launchYear ?? 2005
                    const years = Array.from({ length: 2025 - launchYear + 1 }, (_, i) => launchYear + i)
                    return (
                      <select
                        value={calcStartYear}
                        onChange={(e) => setCalcStartYear(Number(e.target.value))}
                        disabled={!calcServiceId}
                        className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-40"
                      >
                        {years.map((y) => (
                          <option key={y} value={y}>{y === launchYear ? `${y} (launch year)` : `${y}`}</option>
                        ))}
                      </select>
                    )
                  })()}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-1 block">Subscription name</label>
                  <input
                    type="text"
                    value={calcCustomName}
                    onChange={(e) => setCalcCustomName(e.target.value)}
                    placeholder="e.g. My Gym"
                    className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-1 block">Starting price ({CURRENCY_META[calcCurrency]?.symbol})</label>
                  <input
                    type="number"
                    value={calcCustomStartPrice}
                    onChange={(e) => setCalcCustomStartPrice(e.target.value)}
                    placeholder="e.g. 25.00"
                    min={0}
                    step={0.01}
                    className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-1 block">Current price ({CURRENCY_META[calcCurrency]?.symbol})</label>
                  <input
                    type="number"
                    value={calcCustomCurrentPrice}
                    onChange={(e) => setCalcCustomCurrentPrice(e.target.value)}
                    placeholder="e.g. 40.00"
                    min={0}
                    step={0.01}
                    className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-1 block">Year I started paying</label>
                  <select
                    value={calcCustomStartYear}
                    onChange={(e) => setCalcCustomStartYear(Number(e.target.value))}
                    className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {Array.from({ length: 2025 - 2000 + 1 }, (_, i) => 2000 + i).map((y) => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {/* Projection horizon */}
            <div className="flex items-center gap-3">
              <label className="text-xs font-medium text-gray-500 dark:text-gray-400 whitespace-nowrap">Project forward</label>
              {[3, 5, 10].map((y) => (
                <button
                  key={y}
                  onClick={() => setCalcProjectYears(y)}
                  className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${calcProjectYears === y ? "bg-blue-600 text-white border-blue-600" : "border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-blue-400"}`}
                >
                  {y} years
                </button>
              ))}
            </div>

            {/* Results */}
            {calcResults ? (
              <div className="space-y-4">

                {/* Headline "Subscription Inflation Tax" */}
                <div className="rounded-xl bg-gradient-to-r from-red-50 to-orange-50 dark:from-red-950 dark:to-orange-950 border border-red-100 dark:border-red-900 p-5">
                  <div className="text-xs font-semibold text-red-500 uppercase tracking-wider mb-1">Subscription Inflation Tax</div>
                  <div className="text-3xl font-bold text-red-600 dark:text-red-400">
                    {calcResults.sym}{Math.abs(calcResults.excessMonthly).toFixed(2)}<span className="text-lg font-normal text-red-400">/mo</span>
                  </div>
                  <div className="text-sm text-red-700 dark:text-red-300 mt-1">
                    {calcResults.excessMonthly >= 0
                      ? `You pay ${calcResults.sym}${Math.abs(calcResults.excessAnnual).toFixed(2)}/yr more than inflation alone would justify`
                      : `This service has risen slower than inflation — you are ${calcResults.sym}${Math.abs(calcResults.excessAnnual).toFixed(2)}/yr ahead`}
                  </div>
                  <div className="text-xs text-red-400 mt-0.5">{calcResults.label} · since {calcResults.startYear}</div>
                </div>

                {/* 4 stat grid */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  {[
                    {
                      label: "Subscription increase",
                      value: `+${calcResults.subGrowthPct.toFixed(1)}%`,
                      sub: `${calcResults.sym}${calcResults.startPrice.toFixed(2)} → ${calcResults.sym}${calcResults.currentPrice.toFixed(2)}`,
                      color: "text-orange-600 dark:text-orange-400",
                      bg: "bg-orange-50 dark:bg-orange-950 border-orange-100 dark:border-orange-900",
                    },
                    {
                      label: `${calcResults.currency} inflation (same period)`,
                      value: `+${calcResults.cpiGrowthPct.toFixed(1)}%`,
                      sub: `Price if CPI only: ${calcResults.sym}${calcResults.priceIfCpiOnly.toFixed(2)}/mo`,
                      color: "text-blue-600 dark:text-blue-400",
                      bg: "bg-blue-50 dark:bg-blue-950 border-blue-100 dark:border-blue-900",
                    },
                    {
                      label: "Annualised creep rate",
                      value: `${calcResults.annualisedCreepRate.toFixed(2)}%/yr`,
                      sub: `vs ${calcResults.annualisedCpiRate.toFixed(2)}%/yr CPI`,
                      color: calcResults.annualisedCreepRate > calcResults.annualisedCpiRate ? "text-red-600 dark:text-red-400" : "text-green-600 dark:text-green-400",
                      bg: calcResults.annualisedCreepRate > calcResults.annualisedCpiRate ? "bg-red-50 dark:bg-red-950 border-red-100 dark:border-red-900" : "bg-green-50 dark:bg-green-950 border-green-100 dark:border-green-900",
                    },
                    {
                      label: `Cumulative overpaid (${calcResults.startYear}–2026)`,
                      value: `${calcResults.sym}${calcResults.cumulativeOverpaid.toFixed(0)}`,
                      sub: "total above what CPI growth justifies",
                      color: "text-purple-600 dark:text-purple-400",
                      bg: "bg-purple-50 dark:bg-purple-950 border-purple-100 dark:border-purple-900",
                    },
                  ].map((s) => (
                    <div key={s.label} className={`rounded-xl border p-4 ${s.bg}`}>
                      <div className="text-xs text-gray-500 dark:text-gray-400 mb-1 leading-tight">{s.label}</div>
                      <div className={`text-xl font-bold ${s.color}`}>{s.value}</div>
                      <div className="text-xs text-gray-400 dark:text-gray-500 mt-0.5 leading-tight">{s.sub}</div>
                    </div>
                  ))}
                </div>

                {/* Forward projection */}
                <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 p-4">
                  <div className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">
                    {calcProjectYears}-Year Forward Projection (from 2026)
                  </div>
                  <div className="flex flex-wrap gap-6">
                    <div>
                      <div className="text-xs text-gray-400 mb-0.5">At current creep rate ({calcResults.annualisedCreepRate.toFixed(2)}%/yr)</div>
                      <div className="text-2xl font-bold text-gray-900 dark:text-white">{calcResults.sym}{calcResults.projectedPrice.toFixed(2)}<span className="text-sm font-normal text-gray-400">/mo</span></div>
                      <div className="text-xs text-gray-400">{calcResults.sym}{(calcResults.projectedPrice * 12).toFixed(2)}/yr</div>
                    </div>
                    <div className="border-l border-gray-200 dark:border-gray-700 pl-6">
                      <div className="text-xs text-gray-400 mb-0.5">If only CPI growth ({calcResults.annualisedCpiRate.toFixed(2)}%/yr)</div>
                      <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">{calcResults.sym}{calcResults.projectedIfCpi.toFixed(2)}<span className="text-sm font-normal text-gray-400">/mo</span></div>
                      <div className="text-xs text-gray-400">{calcResults.sym}{(calcResults.projectedIfCpi * 12).toFixed(2)}/yr</div>
                    </div>
                    <div className="border-l border-gray-200 dark:border-gray-700 pl-6">
                      <div className="text-xs text-gray-400 mb-0.5">Extra cost in {calcProjectYears} years vs CPI</div>
                      <div className={`text-2xl font-bold ${calcResults.projectedPrice > calcResults.projectedIfCpi ? "text-red-600 dark:text-red-400" : "text-green-600 dark:text-green-400"}`}>
                        {calcResults.projectedPrice >= calcResults.projectedIfCpi ? "+" : "-"}{calcResults.sym}{Math.abs((calcResults.projectedPrice - calcResults.projectedIfCpi) * 12 * calcProjectYears).toFixed(0)}
                      </div>
                      <div className="text-xs text-gray-400">cumulative over {calcProjectYears} years</div>
                    </div>
                  </div>
                </div>

              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 p-8 text-center">
                <DollarSign className="w-8 h-8 text-gray-300 dark:text-gray-600 mx-auto mb-2" />
                <p className="text-sm text-gray-400 dark:text-gray-500">
                  {calcMode === "tracked"
                    ? "Select a service and plan above to see your results."
                    : "Fill in all fields above to calculate your subscription creep."}
                </p>
              </div>
            )}

          </div>
        </div>

        {/* ── Main calculator card ── */}
        <div id="your-subscriptions-section" className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden">

          {/* Selected subscriptions */}
          <div className="p-5 border-b border-gray-100 dark:border-gray-800">
            <div className="flex flex-wrap items-center gap-3 mb-4">
              <h2 className="font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-blue-500" />
                Your Subscriptions
              </h2>
              <div className="flex items-center gap-2 ml-auto">
                <label className="text-xs font-medium text-gray-500 dark:text-gray-400 whitespace-nowrap">Currency</label>
                <select
                  value={trackerCurrency}
                  onChange={(e) => {
                    const newCurrency = e.target.value
                    setTrackerCurrency(newCurrency)
                    setAddServiceId("")
                    setAddTierId("")
                    setShowAddPanel(false)
                    // Seed two defaults that exist in the selected currency
                    const defaults: Record<string, { serviceId: string; tierId: string }[]> = {
                      USD: [{ serviceId: "netflix", tierId: "standard" }, { serviceId: "spotify", tierId: "individual" }],
                      GBP: [{ serviceId: "netflix", tierId: "standard" }, { serviceId: "spotify", tierId: "individual" }],
                      EUR: [{ serviceId: "netflix", tierId: "standard" }, { serviceId: "spotify", tierId: "individual" }],
                      CAD: [{ serviceId: "netflix", tierId: "standard" }, { serviceId: "spotify", tierId: "individual" }],
                      AUD: [{ serviceId: "netflix", tierId: "standard" }, { serviceId: "spotify", tierId: "individual" }],
                      CHF: [{ serviceId: "netflix", tierId: "standard" }, { serviceId: "spotify", tierId: "individual" }],
                      JPY: [{ serviceId: "netflix", tierId: "standard" }, { serviceId: "microsoft365", tierId: "personal_annual" }],
                      NZD: [{ serviceId: "netflix", tierId: "standard" }, { serviceId: "spotify", tierId: "individual" }],
                    }
                    const pairs = defaults[newCurrency] ?? defaults["USD"]
                    setSelectedSubs(pairs.map((p, i) => ({
                      uid: `default-${newCurrency}-${i}`,
                      serviceId: p.serviceId,
                      tierId: p.tierId,
                      startYear: 2015,
                    })))
                  }}
                  className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {Object.entries(CURRENCY_META).map(([code, meta]) => (
                    <option key={code} value={code}>{meta.label}</option>
                  ))}
                </select>
              </div>
              <button
                onClick={() => setShowAddPanel((p) => !p)}
                className="flex items-center gap-1.5 text-sm bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-lg transition-colors font-medium"
              >
                <Plus className="w-4 h-4" />
                Add subscription
              </button>
            </div>

            {/* Add panel */}
            {showAddPanel && (
              <div className="mb-4 bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-xl p-4 space-y-3">
                <h3 className="text-sm font-semibold text-blue-800 dark:text-blue-200">Add a subscription</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* Service picker */}
                  <div>
                    <label className="text-xs text-gray-600 dark:text-gray-400 mb-1 block font-medium">Service</label>
                    <select
                      value={addServiceId}
                      onChange={(e) => setAddServiceId(e.target.value)}
                      className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Select service...</option>
                      {categories.map((cat) => (
                        <optgroup key={cat} label={CATEGORY_LABELS[cat] ?? cat}>
                          {services
                            .filter((s) => s.category === cat)
                            .map((s) => (
                              <option key={s.id} value={s.id}>{s.name}</option>
                            ))}
                        </optgroup>
                      ))}
                    </select>
                  </div>

                  {/* Tier picker */}
                  <div>
                    <label className="text-xs text-gray-600 dark:text-gray-400 mb-1 block font-medium">Plan / Tier</label>
                    <select
                      value={addTierId}
                      onChange={(e) => setAddTierId(e.target.value)}
                      disabled={!addServiceId}
                      className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
                    >
                      {addServiceId && (services.find((s) => s.id === addServiceId)?.countries?.[trackerCurrency]?.tiers ?? []).map((t) => (
                        <option key={t.tierId} value={t.tierId}>{t.tierName}</option>
                      ))}
                    </select>
                  </div>

                  {/* Start year */}
                  <div>
                    <label className="text-xs text-gray-600 dark:text-gray-400 mb-1 block font-medium">
                      <Calendar className="w-3 h-3 inline mr-1" />
                      I started paying in
                    </label>
                    <select
                      value={addStartYear}
                      onChange={(e) => setAddStartYear(Number(e.target.value))}
                      className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      {Array.from({ length: 2026 - 2005 + 1 }, (_, i) => 2026 - i).map((y) => (
                        <option key={y} value={y}>{y}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="flex gap-2 pt-1">
                  <button
                    onClick={addSubscription}
                    disabled={!addServiceId || !addTierId}
                    className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm px-4 py-2 rounded-lg font-medium transition-colors"
                  >
                    Add to calculator
                  </button>
                  <button
                    onClick={() => setShowAddPanel(false)}
                    className="bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 text-sm px-4 py-2 rounded-lg font-medium transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {/* Active subscriptions list */}
            {selectedSubs.length === 0 ? (
              <div className="text-center py-8 text-gray-400 dark:text-gray-600 text-sm">
                No subscriptions added yet. Click &ldquo;Add subscription&rdquo; to get started.
              </div>
            ) : (
              <div className="space-y-2">
                {selectedSubs.map((sel, idx) => {
                  const svc = services.find((s) => s.id === sel.serviceId)
                  const tier = svc?.countries?.[trackerCurrency]?.tiers.find((t) => t.tierId === sel.tierId)
                  const totals = monthlyTotals.find((m) => m.uid === sel.uid)
                  const color = LINE_COLORS[idx % LINE_COLORS.length]
                  return (
                    <div
                      key={sel.uid}
                      className="flex items-center gap-3 bg-gray-50 dark:bg-gray-800 rounded-xl px-4 py-3"
                    >
                      <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: color }} />
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-sm text-gray-900 dark:text-white truncate">
                          {svc?.name} — {tier?.tierName}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          Since {sel.startYear} &nbsp;·&nbsp;
                          {totals && (
                            <>
                              {(() => {
                                const sym = CURRENCY_META[trackerCurrency]?.symbol ?? "$"
                                return (
                                  <>
                                    Started at {formatCurrency(totals.startPrice, sym)}/mo &nbsp;·&nbsp;
                                    Now {formatCurrency(totals.currentPrice, sym)}/mo &nbsp;·&nbsp;
                                    <span className={totals.overcharge > 0 ? "text-red-500" : "text-green-500"}>
                                      {totals.overcharge > 0 ? "+" : ""}{formatCurrency(totals.overcharge, sym)} above CPI
                                    </span>
                                  </>
                                )
                              })()}
                            </>
                          )}
                        </div>
                      </div>
                      <button
                        onClick={() => removeSubscription(sel.uid)}
                        className="text-gray-400 hover:text-red-500 transition-colors p-1 flex-shrink-0"
                        aria-label="Remove subscription"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Chart */}
          {selectedSubs.length > 0 && (
            <div className="p-5 border-b border-gray-100 dark:border-gray-800">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold text-gray-900 dark:text-white text-sm">
                  Price history — actual vs CPI-adjusted baseline
                </h2>
                <label className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={showInflationLine}
                    onChange={(e) => setShowInflationLine(e.target.checked)}
                    className="rounded"
                  />
                  Show CPI baselines
                </label>
              </div>
              <div className="h-72 sm:h-96">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 4, right: 12, bottom: 0, left: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" strokeOpacity={0.5} />
                    <XAxis dataKey="year" tick={{ fontSize: 11 }} />
                    <YAxis
                      tickFormatter={(v) => `$${v}`}
                      tick={{ fontSize: 11 }}
                      domain={["auto", "auto"]}
                    />
                    <Tooltip
                      formatter={(value: any, name: string) => [
                        `$${Number(value).toFixed(2)}/mo`,
                        name,
                      ]}
                      labelFormatter={(label) => `Year: ${label}`}
                    />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    {selectedSubs.map((sel, idx) => {
                      const color = LINE_COLORS[idx % LINE_COLORS.length]
                      const label = getLabelForSub(sel)
                      return [
                        <Line
                          key={sel.uid}
                          type="monotone"
                          dataKey={sel.uid}
                          stroke={color}
                          strokeWidth={2.5}
                          name={label}
                          dot={false}
                          connectNulls
                        />,
                        showInflationLine && (
                          <Line
                            key={`${sel.uid}_cpi`}
                            type="monotone"
                            dataKey={`${sel.uid}_cpi`}
                            stroke={color}
                            strokeWidth={1.5}
                            strokeDasharray="5 3"
                            name={`${label} (if CPI only)`}
                            dot={false}
                            connectNulls
                            opacity={0.55}
                          />
                        ),
                      ]
                    })}
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <p className="text-xs text-gray-400 dark:text-gray-600 mt-2 text-center">
                Solid lines = actual prices &nbsp;·&nbsp; Dashed lines = what prices would be if only CPI inflation applied
              </p>
            </div>
          )}

          {/* Results summary */}
          {selectedSubs.length > 0 && (
            <div className="p-5">
              <h2 className="font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-blue-500" />
                Your subscription inflation breakdown
              </h2>

              {/* Per-service breakdown */}
              <div className="space-y-3 mb-6">
                {monthlyTotals.map((row, idx) => {
                  const color = LINE_COLORS[idx % LINE_COLORS.length]
                  const pctInc = row.pctIncrease.toFixed(1)
                  return (
                    <div key={row.uid} className="bg-gray-50 dark:bg-gray-800 rounded-xl p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: color }} />
                          <div>
                            <div className="font-medium text-sm text-gray-900 dark:text-white">
                              {row.name} — {row.tierName}
                            </div>
                            <div className="text-xs text-gray-500 dark:text-gray-400">Since {row.startYear}</div>
                          </div>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <div className="text-sm font-bold text-gray-900 dark:text-white">{formatCurrency(row.currentPrice, CURRENCY_META[trackerCurrency]?.symbol ?? "$")}<span className="text-xs font-normal text-gray-400">/mo</span></div>
                          <div className={`text-xs font-semibold ${row.overcharge > 0 ? "text-red-500" : "text-green-500"}`}>
                            {row.overcharge > 0 ? "+" : ""}{formatCurrency(row.overcharge, CURRENCY_META[trackerCurrency]?.symbol ?? "$")} above CPI/mo
                          </div>
                        </div>
                      </div>
                      <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                        <div>
                          <div className="text-xs text-gray-400 dark:text-gray-500">Started at</div>
                          <div className="text-sm font-semibold text-gray-700 dark:text-gray-300">{formatCurrency(row.startPrice, CURRENCY_META[trackerCurrency]?.symbol ?? "$")}</div>
                        </div>
                        <div>
                          <div className="text-xs text-gray-400 dark:text-gray-500">If CPI only</div>
                          <div className="text-sm font-semibold text-gray-700 dark:text-gray-300">{formatCurrency(row.ifCpiOnly, CURRENCY_META[trackerCurrency]?.symbol ?? "$")}</div>
                        </div>
                        <div>
                          <div className="text-xs text-gray-400 dark:text-gray-500">Actual increase</div>
                          <div className="text-sm font-semibold text-red-500">+{pctInc}%</div>
                        </div>
                      </div>
                      <div className="mt-3 w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1.5">
                        <div
                          className="h-1.5 rounded-full"
                          style={{
                            backgroundColor: color,
                            width: `${Math.min(100, (row.currentPrice / Math.max(row.currentPrice, ...monthlyTotals.map((m) => m.currentPrice))) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Total summary card */}
              <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-xl p-5">
                <h3 className="font-semibold text-blue-800 dark:text-blue-200 mb-4 text-sm">
                  Total subscription burden
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="text-center">
                    <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">Monthly total (now)</div>
                    {(() => {
                      const sym = CURRENCY_META[trackerCurrency]?.symbol ?? "$"
                      return (
                        <>
                          <div className="text-2xl font-bold text-gray-900 dark:text-white">{formatCurrency(totalMonthly, sym)}</div>
                          <div className="text-xs text-gray-400">/month</div>
                        </>
                      )
                    })()}
                  </div>
                  <div className="text-center">
                    <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">Annual total</div>
                    {(() => {
                      const sym = CURRENCY_META[trackerCurrency]?.symbol ?? "$"
                      return (
                        <>
                          <div className="text-2xl font-bold text-gray-900 dark:text-white">{formatCurrency(totalMonthly * 12, sym)}</div>
                          <div className="text-xs text-gray-400">/year</div>
                        </>
                      )
                    })()}
                  </div>
                  <div className="text-center">
                    <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">If CPI only</div>
                    {(() => {
                      const sym = CURRENCY_META[trackerCurrency]?.symbol ?? "$"
                      return (
                        <>
                          <div className="text-2xl font-bold text-green-600 dark:text-green-400">{formatCurrency(totalMonthlyIfCpi, sym)}</div>
                          <div className="text-xs text-gray-400">/month</div>
                        </>
                      )
                    })()}
                  </div>
                  <div className="text-center">
                    <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">Extra above inflation</div>
                    {(() => {
                      const sym = CURRENCY_META[trackerCurrency]?.symbol ?? "$"
                      return (
                        <>
                          <div className="text-2xl font-bold text-red-500">{formatCurrency(totalOvercharge, sym)}</div>
                          <div className="text-xs text-gray-400">/month &nbsp;·&nbsp; {formatCurrency(totalOvercharge * 12, sym)}/yr</div>
                        </>
                      )
                    })()}
                  </div>
                </div>
                {totalOvercharge > 0 && (
                  <div className="mt-4 flex items-start gap-2 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg p-3">
                    <AlertTriangle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
                    {(() => {
                      const sym = CURRENCY_META[trackerCurrency]?.symbol ?? "$"
                      return (
                        <p className="text-xs text-red-700 dark:text-red-300 leading-relaxed">
                          You are paying <strong>{formatCurrency(totalOvercharge, sym)}/month</strong> ({formatCurrency(totalOvercharge * 12, sym)}/year) more
                          than you would be if your subscriptions had only risen with official inflation since you started each one.
                          Over 5 years that compounds to approximately <strong>{formatCurrency(totalOvercharge * 12 * 5, sym)}</strong> in extra charges.
                        </p>
                      )
                    })()}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* ── Browse all services ── */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-gray-100 dark:border-gray-800">
            <h2 className="font-semibold text-gray-900 dark:text-white mb-3">Browse all tracked services</h2>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setSelectedCategory("all")}
                className={`text-xs px-3 py-1.5 rounded-full font-medium transition-colors border ${
                  selectedCategory === "all"
                    ? "bg-blue-600 text-white border-blue-600"
                    : "bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-400 border-gray-200 dark:border-gray-700 hover:border-blue-400"
                }`}
              >
                All services
              </button>
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`text-xs px-3 py-1.5 rounded-full font-medium transition-colors border ${
                    selectedCategory === cat
                      ? "bg-blue-600 text-white border-blue-600"
                      : "bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-400 border-gray-200 dark:border-gray-700 hover:border-blue-400"
                  }`}
                >
                  {CATEGORY_LABELS[cat] ?? cat}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-gray-100 dark:divide-gray-800">
            {filteredServices.map((svc) => {
              const stats = summaryStats.find((s) => s.id === svc.id)
              const isExpanded = expandedService === svc.id
              const catColor = CATEGORY_COLORS[svc.category] ?? "#6b7280"

              return (
                <div key={svc.id}>
                  <button
                    onClick={() => setExpandedService(isExpanded ? null : svc.id)}
                    className="w-full text-left px-5 py-4 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-2 h-8 rounded-full flex-shrink-0"
                        style={{ backgroundColor: catColor }}
                      />
                      <div className="min-w-0">
                        <div className="font-medium text-sm text-gray-900 dark:text-white">{svc.name}</div>
                        <div className="text-xs text-gray-400 dark:text-gray-500 truncate">{svc.description}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 flex-shrink-0 ml-3">
                      {stats && (
                        <div className="text-right hidden sm:block">
                          <div className="text-xs text-gray-400 dark:text-gray-500">Total increase</div>
                          <div className="text-sm font-bold text-red-500">+{stats.totalIncreasePct.toFixed(0)}%</div>
                        </div>
                      )}
                      {stats && (
                        <div className="text-right hidden sm:block">
                          <div className="text-xs text-gray-400 dark:text-gray-500">vs CPI</div>
                          <div className="text-sm font-bold text-orange-500">{stats.vsInflationMultiple.toFixed(1)}x</div>
                        </div>
                      )}
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4 text-gray-400" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-gray-400" />
                      )}
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="px-5 pb-5 bg-gray-50 dark:bg-gray-800/50">
                      {(svc.countries?.["USD"]?.tiers ?? []).map((tier) => (
                        <div key={tier.tierId} className="mb-4 last:mb-0">
                          <div className="flex items-center justify-between mb-2 pt-3">
                            <div>
                              <span className="text-sm font-semibold text-gray-800 dark:text-gray-200">{tier.tierName}</span>
                              <span className="text-xs text-gray-400 dark:text-gray-500 ml-2">{tier.description}</span>
                            </div>
                            <AddToTrackerButton
                              onAdd={() => {
                                const uid = `sub-${Date.now()}-${tier.tierId}`
                                setSelectedSubs((prev) => [
                                  ...prev,
                                  { uid, serviceId: svc.id, tierId: tier.tierId, startYear: tier.priceHistory[0]?.year ?? 2015 },
                                ])
                                document.getElementById("your-subscriptions-section")?.scrollIntoView({ behavior: "smooth", block: "start" })
                              }}
                            />
                          </div>
                          <div className="overflow-x-auto">
                            <table className="w-full text-xs">
                              <thead>
                                <tr className="text-gray-400 dark:text-gray-500">
                                  <th className="text-left font-medium pb-1 pr-4">Year</th>
                                  <th className="text-left font-medium pb-1 pr-4">Month</th>
                                  <th className="text-left font-medium pb-1 pr-4">Price/mo</th>
                                  <th className="text-left font-medium pb-1">Note</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                                {tier.priceHistory.map((p, i) => {
                                  const prev = tier.priceHistory[i - 1]
                                  const change = prev ? p.price - prev.price : 0
                                  return (
                                    <tr key={`${p.year}-${p.month}`} className="text-gray-700 dark:text-gray-300">
                                      <td className="py-1 pr-4">{p.year}</td>
                                      <td className="py-1 pr-4">
                                        {new Date(2000, p.month - 1).toLocaleString("default", { month: "short" })}
                                      </td>
                                      <td className="py-1 pr-4 font-semibold">${p.price.toFixed(2)}</td>
                                      <td className="py-1">
                                        <span className="text-gray-400 dark:text-gray-500">{p.note}</span>
                                        {change > 0 && (
                                          <span className="ml-2 text-red-500 font-semibold">+${change.toFixed(2)}</span>
                                        )}
                                      </td>
                                    </tr>
                                  )
                                })}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        {/* ── Blog essay ── */}
        {!blogLoading && blogContent && (
          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm p-6 sm:p-8">
            <div className="flex items-center gap-2 mb-5">
              <BookOpen className="w-5 h-5 text-blue-500" />
              <h2 className="font-semibold text-gray-900 dark:text-white">Understanding Subscription Inflation</h2>
            </div>
            <div className="prose prose-sm dark:prose-invert max-w-none prose-headings:font-semibold prose-headings:text-gray-900 dark:prose-headings:text-white prose-p:text-gray-600 dark:prose-p:text-gray-400 prose-p:leading-relaxed prose-a:text-blue-600">
              {blogContent.split("\n").map((line, i) => {
                if (line.startsWith("## ")) return <h2 key={i} className="text-xl font-bold text-gray-900 dark:text-white mt-6 mb-3">{line.replace("## ", "")}</h2>
                if (line.startsWith("### ")) return <h3 key={i} className="text-base font-semibold text-gray-800 dark:text-gray-200 mt-4 mb-2">{line.replace("### ", "")}</h3>
                if (line.startsWith("# ")) return <h1 key={i} className="text-2xl font-bold text-gray-900 dark:text-white mt-6 mb-3">{line.replace("# ", "")}</h1>
                if (line.startsWith("- ")) return <li key={i} className="ml-4 text-gray-600 dark:text-gray-400">{line.replace("- ", "")}</li>
                if (line.trim() === "---") return <hr key={i} className="border-gray-200 dark:border-gray-700 my-4" />
                if (line.trim() === "") return <br key={i} />
                return <p key={i} className="text-gray-600 dark:text-gray-400 leading-relaxed mb-3">{line}</p>
              })}
            </div>
          </div>
        )}

        {/* ── Sources & Methodology ── */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm p-6 sm:p-8">
          <div className="flex items-center gap-2 mb-1">
            <Info className="w-5 h-5 text-blue-500 shrink-0" />
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Sources &amp; Methodology</h2>
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-8">
            How every tool on this page works, what data powers it, and the formulas behind each calculation.
          </p>

          {/* ── Tool 1: Price History Browser ── */}
          <div className="mb-8 pb-8 border-b border-gray-100 dark:border-gray-800">
            <h3 className="text-base font-semibold text-gray-800 dark:text-gray-100 mb-1">1. Browse All Tracked Services (Price History Browser)</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
              The filterable table of all tracked subscription services, their tier breakdowns, and year-by-year price history.
            </p>
            <div className="grid md:grid-cols-2 gap-8 text-sm">
              <div>
                <h4 className="font-semibold text-gray-800 dark:text-gray-200 mb-3">Data Sources</h4>
                <div className="space-y-3">
                  {[
                    { src: "Netflix Inc.", detail: "Official press releases, Help Center pricing pages, and Investor Relations filings (2007–2026). Covers USD, GBP, EUR, CAD, AUD, CHF, JPY, NZD." },
                    { src: "Spotify Technology S.A.", detail: "Investor Relations reports, official blog announcements, and App Store / Google Play listing history (2011–2026). All 8 currencies." },
                    { src: "Amazon.com Inc.", detail: "Prime membership announcement archives and AWS/Retail pricing history (2005–2026). USD, GBP, EUR, CAD, AUD, JPY." },
                    { src: "The Walt Disney Company", detail: "Disney+ official press releases, earnings call transcripts, and local pricing pages (2019–2026). USD, GBP, EUR, AUD." },
                    { src: "Apple Inc.", detail: "App Store subscription pricing history and Apple Newsroom announcements for Apple TV+, Apple Music, and iCloud+ (2015–2026). All 8 currencies." },
                    { src: "YouTube / Google LLC", detail: "Google One and YouTube Premium pricing pages, Wayback Machine snapshots, and official announcements (2014–2026). USD, GBP, EUR, CAD, AUD." },
                    { src: "Microsoft Corporation", detail: "Microsoft 365 (formerly Office 365) pricing pages, blog announcements, and MSRP history (2011–2026). USD, GBP, EUR, CAD, AUD, JPY, NZD." },
                    { src: "Adobe Inc.", detail: "Creative Cloud pricing archives and Adobe Blog announcements (2012–2026). USD, GBP, EUR, AUD." },
                    { src: "Warner Bros. Discovery / Hulu", detail: "Max (formerly HBO Max) and Hulu pricing announcement archives (2020–2026). USD." },
                    { src: "Dropbox Inc.", detail: "Dropbox Plans page archives and official pricing announcements (2012–2026). USD, GBP, EUR." },
                    { src: "LinkedIn / Microsoft", detail: "LinkedIn Premium pricing history sourced from LinkedIn Help Center and official announcements (2013–2026). USD, GBP, EUR." },
                    { src: "NordVPN (Nord Security)", detail: "NordVPN pricing page history and press releases (2016–2026). USD, GBP, EUR, AUD." },
                    { src: "Planet Fitness", detail: "Membership price announcements, franchise disclosure documents, and press releases (2010–2026). USD, CAD." },
                    { src: "Peloton Interactive Inc.", detail: "Peloton App and All-Access membership pricing announcements (2018–2026). USD, GBP, CAD, AUD." },
                    { src: "Duolingo Inc.", detail: "Duolingo Super (formerly Plus) pricing history from App Store listings and official blog posts (2017–2026). USD, GBP, EUR, AUD." },
                    { src: "The New York Times Company", detail: "NYT Digital subscription pricing archives and press releases (2011–2026). USD, GBP, AUD." },
                  ].map((item) => (
                    <div key={item.src} className="flex items-start gap-2.5">
                      <div className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-1.5 shrink-0" />
                      <div>
                        <strong className="text-gray-800 dark:text-gray-200">{item.src}</strong>
                        <p className="text-gray-500 dark:text-gray-400 mt-0.5 leading-relaxed">{item.detail}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <h4 className="font-semibold text-gray-800 dark:text-gray-200 mb-3">How Price History is Built</h4>
                <div className="space-y-3 text-gray-600 dark:text-gray-400">
                  <p className="leading-relaxed">Each service entry contains a <strong className="text-gray-800 dark:text-gray-200">priceHistory</strong> array: an ordered list of {"{year, month, price, note}"} entries. Each entry represents a confirmed price change — the date is the month the new price took effect, not the announcement date.</p>
                  <p className="leading-relaxed">Prices are the standard public retail price for that tier, in local currency, at the time of the change. Introductory offers, bundled discounts, student plans, and grandfathered rates are excluded unless they represent a structurally distinct tier (e.g. Disney+ Basic with Ads).</p>
                  <p className="leading-relaxed">The <strong className="text-gray-800 dark:text-gray-200">Total Increase</strong> figure shown in the Browse section is: <span className="font-mono bg-gray-100 dark:bg-gray-800 rounded px-1 py-0.5 text-xs">(Current Price − Launch Price) ÷ Launch Price × 100</span></p>
                  <p className="leading-relaxed">The <strong className="text-gray-800 dark:text-gray-200">vs CPI</strong> multiplier is: <span className="font-mono bg-gray-100 dark:bg-gray-800 rounded px-1 py-0.5 text-xs">Subscription Growth ÷ CPI Growth (same period)</span>. A value of 2.8x means the subscription rose 2.8 times faster than official inflation.</p>
                  <p className="leading-relaxed">For any year between two recorded price changes, <strong className="text-gray-800 dark:text-gray-200">getPriceForYear</strong> returns the last known price before that year — reflecting that the old price was still in effect.</p>
                </div>
              </div>
            </div>
          </div>

          {/* ── Tool 2: Your Subscriptions Tracker ── */}
          <div className="mb-8 pb-8 border-b border-gray-100 dark:border-gray-800">
            <h3 className="text-base font-semibold text-gray-800 dark:text-gray-100 mb-1">2. Your Subscriptions Tracker</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
              The personal tracker where users add subscriptions from the dataset, select a start year, and see a real vs CPI-adjusted price chart across all added services.
            </p>
            <div className="grid md:grid-cols-2 gap-8 text-sm">
              <div>
                <h4 className="font-semibold text-gray-800 dark:text-gray-200 mb-3">CPI Baseline Sources (per currency)</h4>
                <div className="space-y-3">
                  {[
                    { currency: "USD", src: "US Bureau of Labor Statistics (BLS)", series: "CPI-U All Items, annual averages (2000–2026)" },
                    { currency: "GBP", src: "UK Office for National Statistics (ONS)", series: "CPIH All Items Index, annual averages (2007–2026)" },
                    { currency: "EUR", src: "Eurostat", series: "HICP All Items (EU27), annual averages (2007–2026)" },
                    { currency: "CAD", src: "Statistics Canada", series: "CPI All-items, annual averages (2005–2026)" },
                    { currency: "AUD", src: "Australian Bureau of Statistics (ABS)", series: "CPI All Groups Weighted Average, annual averages (2005–2026)" },
                    { currency: "CHF", src: "Swiss Federal Statistical Office (FSO)", series: "National Consumer Price Index, annual averages (2007–2026)" },
                    { currency: "JPY", src: "Statistics Bureau of Japan (SBJ)", series: "CPI All Items, annual averages (2007–2026)" },
                    { currency: "NZD", src: "Statistics New Zealand (Stats NZ)", series: "CPI All Groups, annual averages (2007–2026)" },
                  ].map((item) => (
                    <div key={item.currency} className="flex items-start gap-2.5">
                      <div className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-1.5 shrink-0" />
                      <div>
                        <strong className="text-gray-800 dark:text-gray-200">{item.currency} — {item.src}</strong>
                        <p className="text-gray-500 dark:text-gray-400 mt-0.5 leading-relaxed">{item.series}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <h4 className="font-semibold text-gray-800 dark:text-gray-200 mb-3">Calculation Methodology</h4>
                <div className="space-y-3 text-gray-600 dark:text-gray-400">
                  <div>
                    <strong className="text-gray-800 dark:text-gray-200">CPI-Adjusted Baseline (what you should be paying):</strong>
                    <div className="mt-1.5 bg-gray-50 dark:bg-gray-800 rounded-lg px-3 py-2 font-mono text-xs text-gray-700 dark:text-gray-300">
                      Adjusted Price (year Y) = Start Price × (CPI[Y] ÷ CPI[Start Year])
                    </div>
                    <p className="mt-1.5 leading-relaxed">This is the price the service would cost in year Y if it had risen exactly in line with official inflation since the user&apos;s chosen start year. It forms the dashed baseline on the chart.</p>
                  </div>
                  <div>
                    <strong className="text-gray-800 dark:text-gray-200">Monthly Overcharge (per subscription):</strong>
                    <div className="mt-1.5 bg-gray-50 dark:bg-gray-800 rounded-lg px-3 py-2 font-mono text-xs text-gray-700 dark:text-gray-300">
                      Overcharge = Current Price − CPI-Adjusted Price (2026)
                    </div>
                    <p className="mt-1.5 leading-relaxed">A positive value means the service has risen faster than inflation. A negative value means it has risen slower — the user is ahead.</p>
                  </div>
                  <div>
                    <strong className="text-gray-800 dark:text-gray-200">Total Monthly Burden / Extra Above Inflation:</strong>
                    <p className="mt-1 leading-relaxed">All selected subscriptions are summed to produce total monthly cost, total if-CPI-only cost, and the aggregate monthly overcharge across the entire bundle.</p>
                  </div>
                  <div>
                    <strong className="text-gray-800 dark:text-gray-200">Chart:</strong>
                    <p className="mt-1 leading-relaxed">Each service is rendered as a solid line (actual price, year by year) and a dashed line (CPI-adjusted baseline). The visual gap between the two lines is the &quot;subscription inflation tax&quot; accruing in real time.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ── Tool 3: Subscription Creep Calculator ── */}
          <div className="mb-8 pb-8 border-b border-gray-100 dark:border-gray-800">
            <h3 className="text-base font-semibold text-gray-800 dark:text-gray-100 mb-1">3. Subscription Creep Calculator</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
              The per-service deep-dive calculator that outputs a &quot;Subscription Inflation Tax&quot;, cumulative overpayment, annualised creep rate, and multi-year forward projection — for any tracked or custom service, in any of the 8 supported currencies.
            </p>
            <div className="grid md:grid-cols-2 gap-8 text-sm">
              <div>
                <h4 className="font-semibold text-gray-800 dark:text-gray-200 mb-3">Formula Definitions</h4>
                <div className="space-y-3 text-gray-600 dark:text-gray-400">
                  <div>
                    <strong className="text-gray-800 dark:text-gray-200">Subscription Inflation Tax (monthly excess):</strong>
                    <div className="mt-1.5 bg-gray-50 dark:bg-gray-800 rounded-lg px-3 py-2 font-mono text-xs text-gray-700 dark:text-gray-300">
                      Tax = Current Price − (Start Price × CPI[2026] ÷ CPI[Start Year])
                    </div>
                    <p className="mt-1.5 leading-relaxed">The monthly amount you pay above what the service would cost if it had only ever risen with official inflation. This is the headline output of the calculator.</p>
                  </div>
                  <div>
                    <strong className="text-gray-800 dark:text-gray-200">Annualised Creep Rate (CAGR):</strong>
                    <div className="mt-1.5 bg-gray-50 dark:bg-gray-800 rounded-lg px-3 py-2 font-mono text-xs text-gray-700 dark:text-gray-300">
                      Rate = (Current Price ÷ Start Price) ^ (1 ÷ Years) − 1
                    </div>
                    <p className="mt-1.5 leading-relaxed">The compound annual growth rate of the subscription price over the selected period. Compared directly to the CPI CAGR for the same period and currency to show the excess.</p>
                  </div>
                  <div>
                    <strong className="text-gray-800 dark:text-gray-200">Cumulative Overpaid (since start year):</strong>
                    <div className="mt-1.5 bg-gray-50 dark:bg-gray-800 rounded-lg px-3 py-2 font-mono text-xs text-gray-700 dark:text-gray-300">
                      {"Σ (Actual Price[Y] − CPI-Adjusted Price[Y]) × 12 for each year Y"}
                    </div>
                    <p className="mt-1.5 leading-relaxed">Sums the annual overcharge for every year from the start year to 2026. For tracked services, it uses the exact recorded price for each year. For custom services, it linearly interpolates between the start and current price.</p>
                  </div>
                  <div>
                    <strong className="text-gray-800 dark:text-gray-200">Forward Projection:</strong>
                    <div className="mt-1.5 bg-gray-50 dark:bg-gray-800 rounded-lg px-3 py-2 font-mono text-xs text-gray-700 dark:text-gray-300">
                      Projected = Current Price × (1 + Creep Rate) ^ N years
                    </div>
                    <p className="mt-1.5 leading-relaxed">Projects the subscription price N years into the future at both the historical subscription CAGR and the historical CPI CAGR, for the same currency. The difference × 12 × N gives cumulative extra cost over the projection window.</p>
                  </div>
                </div>
              </div>
              <div>
                <h4 className="font-semibold text-gray-800 dark:text-gray-200 mb-3">Custom Service Mode</h4>
                <div className="space-y-3 text-gray-600 dark:text-gray-400">
                  <p className="leading-relaxed">When a user enters a subscription not in the dataset (a gym, local newspaper, insurance premium, etc.), they provide a starting price, current price, and start year. The calculator uses the same CPI baselines as the tracked service mode — sourced from the national statistics office for the selected currency.</p>
                  <p className="leading-relaxed">Cumulative overpayment in custom mode uses linear interpolation between the start and current price for intermediate years, rather than actual recorded price history. This is a conservative estimate — services with irregular price hike patterns may differ.</p>
                  <h4 className="font-semibold text-gray-800 dark:text-gray-200 mt-4 mb-3">Currency Scope</h4>
                  <p className="leading-relaxed">When the user selects a currency, both the service prices and the CPI baseline automatically switch to that currency&apos;s dataset. The same formula is applied identically across all 8 currencies — the only variable is which national CPI index is used as the benchmark.</p>
                  <p className="leading-relaxed">Not all services are available in all currencies. The service dropdown is filtered to only show services that have price history recorded for the selected currency, preventing null results from data gaps.</p>
                </div>
              </div>
            </div>
          </div>

          {/* ── Technical Notes ── */}
          <div>
            <h3 className="text-base font-semibold text-gray-800 dark:text-gray-100 mb-3">Technical Notes</h3>
            <ul className="grid sm:grid-cols-2 gap-x-8 gap-y-2 text-sm text-gray-500 dark:text-gray-400 list-disc list-inside">
              <li>All CPI data is stored as annual index values. Monthly granularity is not used — prices are compared at the annual level.</li>
              <li>CPI baselines cover the period 2000–2026. Subscription start years outside this range will not produce a CPI benchmark comparison.</li>
              <li>Prices shown are standard retail prices in local currency. No PPP conversion or exchange rate adjustment is applied between currencies.</li>
              <li>For the Subscription Creep Calculator, the start year is automatically set to the service&apos;s recorded launch year in the selected currency, ensuring the calculator always produces results on first load.</li>
              <li>The year dropdown in Tracked Service mode is clamped to the service&apos;s launch year — users cannot select a year before the service existed in that market.</li>
              <li>All calculations run entirely in the browser. No subscription data or user inputs are transmitted to any server.</li>
              <li>The &quot;vs CPI&quot; multiplier in the Browse section uses each service&apos;s USD launch year as the baseline, regardless of selected currency, because the global launch date is the most consistently documented reference point.</li>
              <li>This page is for informational and educational purposes only and does not constitute financial advice.</li>
            </ul>
          </div>
        </div>

        {/* ── FAQ ── */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm p-6 sm:p-8">
          <FAQ category="subscription_inflation" />
        </div>

        {/* ── Related tools ── */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm p-6">
          <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Related tools</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { href: "/shrinkflation-calculator", label: "Shrinkflation Calculator" },
              { href: "/skimpflation-calculator", label: "Skimpflation Calculator" },
              { href: "/sneakflation-calculator", label: "Sneakflation Calculator" },
              { href: "/investment-race-calculator", label: "Investment Race" },
            ].map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="text-xs text-blue-600 dark:text-blue-400 hover:underline bg-blue-50 dark:bg-blue-950 border border-blue-100 dark:border-blue-900 rounded-lg px-3 py-2.5 text-center font-medium transition-colors hover:bg-blue-100 dark:hover:bg-blue-900"
              >
                {l.label}
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="mt-8 bg-gray-900 text-white rounded-lg overflow-hidden">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 p-8">

          {/* Col 1 — Tool name + description */}
          <div>
            <h3 className="text-xl font-bold mb-3">Subscription Inflation Calculator</h3>
            <p className="text-gray-300 text-sm leading-relaxed">
              Track the real cost of your streaming, music, software, and fitness subscriptions over time. See exactly how much prices have risen above official CPI inflation — and what you are paying extra every month because of it.
            </p>
          </div>

          {/* Col 2 — Data Sources */}
          <div>
            <h4 className="text-lg font-semibold mb-4">Data Sources</h4>

            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">National CPI Statistics</p>
            <ul className="space-y-1.5 text-sm text-gray-300 mb-4">
              <li>• US Bureau of Labor Statistics (BLS) — CPI-U</li>
              <li>• UK Office for National Statistics (ONS) — CPIH</li>
              <li>• Eurostat — HICP (Harmonised Index)</li>
              <li>• Statistics Canada — CPI All-items</li>
              <li>• Australian Bureau of Statistics (ABS) — CPI</li>
              <li>• Swiss Federal Statistical Office (FSO) — CPI</li>
              <li>• Statistics Bureau of Japan (SBJ) — CPI</li>
              <li>• Statistics New Zealand — CPI All groups</li>
            </ul>

            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Subscription Pricing History</p>
            <ul className="space-y-1.5 text-sm text-gray-300">
              <li>• Netflix Inc. — Official pricing announcements</li>
              <li>• Spotify Technology S.A. — Investor relations</li>
              <li>• Amazon.com Inc. — Prime membership history</li>
              <li>• Disney+ / The Walt Disney Company</li>
              <li>• Apple Inc. — App Store & Apple TV+ / Music</li>
              <li>• YouTube / Google LLC — Premium pricing</li>
              <li>• Microsoft Corporation — M365 pricing pages</li>
              <li>• Adobe Inc. — Creative Cloud pricing history</li>
              <li>• Hulu / Warner Bros. Discovery (Max)</li>
              <li>• Dropbox Inc. — Plans & pricing pages</li>
              <li>• LinkedIn / Microsoft — Premium pricing</li>
              <li>• NordVPN — Subscription pricing history</li>
              <li>• Planet Fitness — Membership price history</li>
              <li>• Peloton Interactive Inc. — App pricing</li>
              <li>• Duolingo Inc. — Super / Plus pricing</li>
              <li>• The New York Times Co. — Digital pricing</li>
            </ul>
          </div>

          {/* Col 3 — Quick Links */}
          <div>
            <h4 className="text-lg font-semibold mb-4">Quick Links</h4>
            <ul className="space-y-2 text-sm">
              {[
                { href: "/",                                                label: "Home - Inflation Calculator"      },
                { href: "/mortgage-calculator",                              label: "Mortgage Calculator"              },
                { href: "/home-affordability-calculator/inflation-adjusted", label: "Home Affordability Calculator"    },
                { href: "/deflation-calculator",                             label: "Deflation Calculator"             },
                { href: "/shrinkflation-calculator",                         label: "Shrinkflation Calculator"         },
                { href: "/skimpflation-calculator",                          label: "Skimpflation Calculator"          },
                { href: "/sneakflation-calculator",                          label: "Sneakflation Calculator"          },
                { href: "/energy-inflation-calculator",                      label: "Energy Inflation Calculator"      },
                { href: "/charts",                                           label: "Charts & Analytics"               },
                { href: "/investment-race-calculator",                       label: "Investment Race Calculator"       },
                { href: "/global-compound-interest",                         label: "Compound Interest Calculator"     },
                { href: "/global-net-worth-calculator",                      label: "Global Net Worth Calculator"      },
                { href: "/ppp-calculator",                                   label: "PPP Calculator"                   },
                { href: "/auto-loan-calculator",                             label: "Auto Loan Calculator"             },
                { href: "/salary-calculator",                                label: "Salary Calculator"                },
                { href: "/salary-calculator/regional-cost-of-living",        label: "Regional Cost of Living"          },
                { href: "/retirement-calculator",                            label: "Retirement Calculator"            },
                { href: "/student-loan-calculator",                          label: "Student Loan Calculator"          },
                { href: "/budget-calculator",                                label: "Budget Calculator"                },
                { href: "/emergency-fund-calculator",                        label: "Emergency Fund Calculator"        },
                { href: "/roi-calculator",                                   label: "ROI Calculator"                   },
                { href: "/insurance-inflation-calculator",                   label: "Insurance Inflation Calculator"   },
                { href: "/legacy-planner",                                   label: "Legacy Planner"                   },
                { href: "/education-inflation-calculator",                   label: "Education Inflation Calculator"   },
                { href: "/dateflation-calculator",                           label: "Dateflation Calculator"           },
                { href: "/about",                                            label: "About Us"                         },
                { href: "/privacy",                                          label: "Privacy Policy"                   },
                { href: "/terms",                                            label: "Terms of Service"                 },
              ].map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-gray-300 hover:text-blue-400 transition-colors">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
            <p className="text-sm text-gray-500 mt-4">Last Updated: May 2026</p>
          </div>

        </div>
        <div className="border-t border-gray-700 px-8 py-6 text-center">
          <p className="text-sm text-gray-400">&copy; 2026 Global Inflation Calculator. Educational purposes only.</p>
        </div>
      </footer>

    </main>
  )
}
