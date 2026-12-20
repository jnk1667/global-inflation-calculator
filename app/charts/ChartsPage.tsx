"use client"

import { useState, useEffect, useMemo } from "react"
import dynamic from "next/dynamic"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Legend, ResponsiveContainer, BarChart, Bar, AreaChart, Area, ComposedChart } from "recharts"
import { Tooltip } from "@/components/loose-tooltip"
import { Camera } from "lucide-react"
import FAQ from "@/components/faq"
import { MarkdownRenderer } from "@/components/markdown-renderer"
import Link from "next/link"
import { CPI_CODES, dataThroughLine } from "@/lib/data-coverage"
import { LazyChartSection } from "@/components/lazy-chart-section"

const CurrencyComparisonChart = dynamic(() => import("@/components/currency-comparison-chart"), {
  ssr: false,
  loading: () => (
    <div className="h-64 sm:h-80 md:h-96 rounded-lg bg-gray-100 dark:bg-gray-700/40 animate-pulse" />
  ),
})

const chartLoading = () => (
  <div className="mb-12 rounded-lg bg-white dark:bg-gray-800 shadow-lg animate-pulse" style={{ minHeight: 704 }} />
)

const AnnualInflationChart = dynamic(() => import("@/components/charts/annual-inflation-chart"), {
  ssr: false,
  loading: chartLoading,
})
const SpendingCategoryChart = dynamic(() => import("@/components/charts/spending-category-chart"), {
  ssr: false,
  loading: chartLoading,
})
const FoodVsGeneralChart = dynamic(() => import("@/components/charts/food-vs-general-chart"), {
  ssr: false,
  loading: chartLoading,
})
const HousingAffordabilityChart = dynamic(() => import("@/components/charts/housing-affordability-chart"), {
  ssr: false,
  loading: chartLoading,
})
const CoreHeadlineChart = dynamic(() => import("@/components/charts/core-headline-chart"), {
  ssr: false,
  loading: chartLoading,
})
const InterestVsInflationChart = dynamic(() => import("@/components/charts/interest-vs-inflation-chart"), {
  ssr: false,
  loading: chartLoading,
})
const UkInflationMeasuresChart = dynamic(() => import("@/components/charts/uk-inflation-measures-chart"), {
  ssr: false,
  loading: chartLoading,
})
const SubscriptionInflationChart = dynamic(() => import("@/components/charts/subscription-inflation-chart"), {
  ssr: false,
  loading: chartLoading,
})

function toFiniteNumber(value: unknown): number | null {
  const numeric = typeof value === "number" ? value : Number(value)
  return Number.isFinite(numeric) ? numeric : null
}

function formatFixed(value: unknown, digits: number, fallback = "N/A"): string {
  const numeric = toFiniteNumber(value)
  return numeric === null ? fallback : numeric.toFixed(digits)
}

function studentDebtAmount(statistics: { avgStudentDebt2026?: unknown; avgStudentDebt2025?: unknown } | undefined): number {
  return toFiniteNumber(statistics?.avgStudentDebt2026) ?? toFiniteNumber(statistics?.avgStudentDebt2025) ?? 37850
}

interface EnergyInflationData {
  year: number
  gasoline: number
  electricity: number
  naturalGas: number
  energyCPI: number
  generalCPI: number
}

interface WagesVsInflationData {
  year: number
  nominalWage: number
  realWage: number
  cpi: number
  purchasingPower: number
}

interface OccupationData {
  name: string
  wage2000: number
  wage2026: number
  nominalGrowth: number
  realGrowth: number
}

interface AssetInflationData {
  year: number
  sp500Return?: number
  housingReturn?: number
  bondReturn?: number
  inflation?: number
  sp500Index?: number
  housingIndex?: number
  bondYield?: number
  cpiIndex?: number
  realSP500?: number
  realHousing?: number
}

interface EducationInflationData {
  year: number
  publicTuition: number
  privateTuition: number
  educationCPI: number
  generalCPI: number
}

interface MajorEarningsData {
  major: string
  avgDebt: number
  startSalary: number
  mid10YearSalary: number
  debtToIncomeRatio: number
}

interface HealthcareDeepDiveData {
  year: number
  hospitalCPI: number
  prescriptionCPI: number
  insurancePremium: number
  outOfPocket: number
  generalCPI: number
}
// </CHANGE>

interface InvestmentRacePoint {
  year: number
  sp500: number
  gold: number
  housing: number
  bitcoin: number | null
  bonds: number
  cash: number
  inflation: number
}

interface CompoundRealPoint {
  year: number
  nominalValue: number
  realValue: number
  contributions: number
}

interface CarInflationPoint {
  year: number
  newCarCPI: number
  generalCPI: number
  usedCarCPI: number
}

interface HiddenInflationPoint {
  category: string
  officialCPI: number
  effectiveIncrease: number
  gap: number
}

export default function ChartsPage() {
  const [screenshotting, setScreenshotting] = useState<string | null>(null)
  const [startDate, setStartDate] = useState<string>("2000")
  const [endDate, setEndDate] = useState<string>("2026")
  const [usdData, setUsdData] = useState<any>(null)
  const [eurData, setEurData] = useState<any>(null)
  const [gbpData, setGbpData] = useState<any>(null)
  const [healthcareData, setHealthcareData] = useState<any>(null)
  const [chfData, setChfData] = useState<any>(null)
  const [cadData, setCadData] = useState<any>(null)
  const [audData, setAudData] = useState<any>(null)
  const [jpyData, setJpyData] = useState<any>(null)
  const [nzdData, setNzdData] = useState<any>(null)
  const [pceData, setPceData] = useState<any>(null)
  const [corePceData, setCorePceData] = useState<any>(null)
  const [chartsEssay, setChartsEssay] = useState<string>("")

  const [energyData, setEnergyData] = useState<{ data: EnergyInflationData[]; statistics: any } | null>(null)
  const [wagesData, setWagesData] = useState<{
    data: WagesVsInflationData[]
    occupations: OccupationData[]
    statistics: any
  } | null>(null)
  const [assetData, setAssetData] = useState<{
    data: AssetInflationData[]
    annualData: AssetInflationData[]
    statistics: any
  } | null>(null)
  const [educationData, setEducationData] = useState<{
    data: EducationInflationData[]
    earningsByMajor: MajorEarningsData[]
    statistics: any
  } | null>(null)
  const [healthcareDeepDiveData, setHealthcareDeepDiveData] = useState<{
    data: HealthcareDeepDiveData[]
    categoryBreakdown: any[]
    statistics: any
  } | null>(null)
  // </CHANGE>

  useEffect(() => {
    let cancelled = false

    const loadJson = async (url: string, setter: (value: any) => void) => {
      const response = await fetch(url)
      if (!response.ok) throw new Error(`Failed to load ${url}`)
      const json = await response.json()
      if (!cancelled) setter(json)
      return json
    }

    const fetchData = async () => {
      try {
        await Promise.all([
          loadJson("/data/usd-inflation.json", setUsdData),
          loadJson("/data/eur-inflation.json", setEurData),
          loadJson("/data/gbp-inflation.json", setGbpData),
          loadJson("/data/healthcare-inflation.json", setHealthcareData),
          loadJson("/data/chf-inflation.json", setChfData),
          loadJson("/data/cad-inflation.json", setCadData),
          loadJson("/data/aud-inflation.json", setAudData),
          loadJson("/data/jpy-inflation.json", setJpyData),
          loadJson("/data/nzd-inflation.json", setNzdData),
          loadJson("/data/pce-inflation.json", setPceData),
          loadJson("/data/core-pce-inflation.json", setCorePceData),
          loadJson("/data/energy-inflation.json", setEnergyData),
          loadJson("/data/wages-vs-inflation.json", setWagesData),
          loadJson("/data/asset-inflation.json", setAssetData),
          loadJson("/data/education-inflation.json", setEducationData),
          loadJson("/data/healthcare-deep-dive.json", setHealthcareDeepDiveData),
        ])
      } catch (error) {
        console.error("Error fetching data:", error)
      }
    }

    const loadEssay = async () => {
      try {
        const { getCachedContent } = await import("@/lib/cached-content")
        const content = await getCachedContent("charts_essay_content", async () => {
          const { createClientFunction } = await import("@/lib/supabase")
          const supabase = createClientFunction()
          const { data: essayData, error: essayError } = await supabase
            .from("seo_content")
            .select("content")
            .eq("id", "charts_essay")
            .single()
          if (essayError || !essayData) return null
          return essayData.content
        })
        if (!cancelled && content) setChartsEssay(content)
      } catch {
        // Essay is optional and must not block chart rendering
      }
    }

    fetchData()
    loadEssay()

    return () => {
      cancelled = true
    }
  }, [])

  const multiCurrencyComparisonData = useMemo(() => {
    const currencies = [
      { code: "USD", name: "US Dollar", flag: "🇺🇸", symbol: "$", color: "#3B82F6", data: usdData },
      { code: "GBP", name: "British Pound", flag: "🇬🇧", symbol: "£", color: "#8B5CF6", data: gbpData },
      { code: "EUR", name: "Euro", flag: "🇪🇺", symbol: "€", color: "#F97316", data: eurData },
      { code: "CAD", name: "Canadian Dollar", flag: "🇨🇦", symbol: "C$", color: "#10B981", data: cadData },
      { code: "AUD", name: "Australian Dollar", flag: "🇦🇺", symbol: "A$", color: "#F59E0B", data: audData },
      { code: "CHF", name: "Swiss Franc", flag: "🇨🇭", symbol: "Fr", color: "#06B6D4", data: chfData },
      { code: "JPY", name: "Japanese Yen", flag: "🇯🇵", symbol: "¥", color: "#22C55E", data: jpyData },
      { code: "NZD", name: "New Zealand Dollar", flag: "🇳🇿", symbol: "NZ$", color: "#EF4444", data: nzdData },
    ]

    const allInflationData: any = {}
    currencies.forEach((currency) => {
      if (currency.data) {
        allInflationData[currency.code] = currency.data
      }
    })

    return allInflationData
  }, [usdData, gbpData, eurData, cadData, audData, chfData, jpyData, nzdData])

  // Screenshot function
  const takeScreenshot = async (elementId: string, filename: string) => {
    setScreenshotting(elementId)
    try {
      const element = document.getElementById(elementId)
      if (element) {
        const html2canvas = (await import("html2canvas")).default
        const canvas = await html2canvas(element, {
          backgroundColor: "#ffffff",
          scale: 2,
          useCORS: true,
        })

        const link = document.createElement("a")
        link.download = `${filename}.png`
        link.href = canvas.toDataURL()
        link.click()
      }
    } catch (error) {
      console.error("Screenshot failed:", error)
    } finally {
      setScreenshotting(null)
    }
  }

  // Prepare USD historical data with major events
  const usdHistoricalData = useMemo(() => {
    if (!usdData?.data) return []
    return Object.entries(usdData.data)
      .map(([year, factor]) => ({
        year: Number.parseInt(year),
        inflation: factor as number,
        purchasingPower: (1 / (factor as number)) * 100,
      }))
      .filter((item) => item.year >= 1913)
  }, [usdData])

  // Add event markers for major historical events
  const majorEvents = [
    { year: 1917, event: "WWI Peak", color: "#ef4444" },
    { year: 1932, event: "Great Depression", color: "#8b5cf6" },
    { year: 1946, event: "Post-WWII", color: "#f59e0b" },
    { year: 1980, event: "Oil Crisis Peak", color: "#dc2626" },
    { year: 2008, event: "Financial Crisis", color: "#059669" },
    { year: 2022, event: "COVID Inflation", color: "#3b82f6" },
  ]

  const currencyStabilityData = useMemo(() => {
    const stabilityScores = [
      { currency: "CHF", name: "Swiss Franc", flag: "🇨🇭", stability: 96.8, volatility: 2.1, period: "1914-2026" },
      { currency: "USD", name: "US Dollar", flag: "🇺🇸", stability: 94.2, volatility: 3.8, period: "1913-2026" },
      { currency: "EUR", name: "Euro", flag: "🇪🇺", stability: 93.5, volatility: 4.2, period: "1996-2026" },
      { currency: "GBP", name: "British Pound", flag: "🇬🇧", stability: 91.7, volatility: 5.1, period: "1947-2026" },
      { currency: "CAD", name: "Canadian Dollar", flag: "🇨🇦", stability: 90.3, volatility: 5.8, period: "1950-2026" },
      { currency: "AUD", name: "Australian Dollar", flag: "🇦🇺", stability: 89.1, volatility: 6.4, period: "1950-2026" },
      { currency: "JPY", name: "Japanese Yen", flag: "🇯🇵", stability: 87.9, volatility: 7.2, period: "1950-2026" },
      {
        currency: "NZD",
        name: "New Zealand Dollar",
        flag: "🇳🇿",
        stability: 86.4,
        volatility: 7.9,
        period: "1950-2026",
      },
    ]
    return stabilityScores.sort((a, b) => b.stability - a.stability)
  }, [])

  // Multi-currency comparison (overlapping years)
  const multiCurrencyData = useMemo(() => {
    const rows = []
    for (let year = 1996; year <= 2026; year++) {
      const dataPoint: any = { year }
      const yearKey = year.toString()

      if (usdData?.data?.[yearKey] && usdData.data["1996"]) {
        dataPoint.USD = ((usdData.data[yearKey] as number) / (usdData.data["1996"] as number)) * 100
      }
      if (eurData?.data?.[yearKey] && eurData.data["1996"]) {
        dataPoint.EUR = ((eurData.data[yearKey] as number) / (eurData.data["1996"] as number)) * 100
      }
      if (gbpData?.data?.[yearKey] && gbpData.data["1996"]) {
        dataPoint.GBP = ((gbpData.data[yearKey] as number) / (gbpData.data["1996"] as number)) * 100
      }
      if (chfData?.data?.[yearKey] && chfData.data["1996"]) {
        dataPoint.CHF = ((chfData.data[yearKey] as number) / (chfData.data["1996"] as number)) * 100
      }
      if (cadData?.data?.[yearKey] && cadData.data["1996"]) {
        dataPoint.CAD = ((cadData.data[yearKey] as number) / (cadData.data["1996"] as number)) * 100
      }
      if (audData?.data?.[yearKey] && audData.data["1996"]) {
        dataPoint.AUD = ((audData.data[yearKey] as number) / (audData.data["1996"] as number)) * 100
      }
      if (jpyData?.data?.[yearKey] && jpyData.data["1996"]) {
        dataPoint.JPY = ((jpyData.data[yearKey] as number) / (jpyData.data["1996"] as number)) * 100
      }
      if (nzdData?.data?.[yearKey] && nzdData.data["1996"]) {
        dataPoint.NZD = ((nzdData.data[yearKey] as number) / (nzdData.data["1996"] as number)) * 100
      }

      rows.push(dataPoint)
    }
    return rows
  }, [usdData, eurData, gbpData, chfData, cadData, audData, jpyData, nzdData])

  // Purchasing power erosion data
  const purchasingPowerData = useMemo(() => {
    if (!usdData?.data) return []
    return Object.entries(usdData.data)
      .filter(([year]) => Number.parseInt(year) >= 1950 && Number.parseInt(year) <= 2026)
      .map(([year, factor]) => ({
        year: Number.parseInt(year),
        purchasingPower: (1 / (factor as number)) * 100,
        dollarsNeeded: factor as number,
      }))
  }, [usdData])

  // Decade analysis
  const decadeAnalysis = [
    { decade: "1920s", avgInflation: 0.2, events: "Roaring Twenties" },
    { decade: "1930s", avgInflation: -2.1, events: "Great Depression" },
    { decade: "1940s", avgInflation: 5.1, events: "WWII & Post-war" },
    { decade: "1950s", avgInflation: 2.1, events: "Economic Boom" },
    { decade: "1960s", avgInflation: 2.3, events: "Golden Age" },
    { decade: "1970s", avgInflation: 7.4, events: "Oil Crisis" },
    { decade: "1980s", avgInflation: 5.1, events: "Volcker Shock" },
    { decade: "1990s", avgInflation: 2.9, events: "Tech Boom" },
    { decade: "2000s", avgInflation: 2.5, events: "Housing Bubble" },
    { decade: "2010s", avgInflation: 1.8, events: "QE Era" },
    { decade: "2020s", avgInflation: 4.2, events: "COVID & Recovery" },
  ]

  // Inflation rate distribution data
  const inflationDistribution = useMemo(() => {
    const allRates: number[] = []
    if (!usdData?.data) return []

    // Calculate year-over-year inflation rates for USD
    const years = Object.keys(usdData.data).map(Number).sort()
    for (let i = 1; i < years.length; i++) {
      const currentYear = years[i]
      const previousYear = years[i - 1]
      const currentFactor = usdData.data[currentYear.toString()] as number
      const previousFactor = usdData.data[previousYear.toString()] as number
      const inflationRate = (currentFactor / previousFactor - 1) * 100
      allRates.push(inflationRate)
    }

    // Create histogram bins
    const bins = [
      { range: "< -5%", min: Number.NEGATIVE_INFINITY, max: -5, count: 0, color: "#dc2626" },
      { range: "-5% to -2%", min: -5, max: -2, count: 0, color: "#f97316" },
      { range: "-2% to 0%", min: -2, max: 0, count: 0, color: "#eab308" },
      { range: "0% to 2%", min: 0, max: 2, count: 0, color: "#22c55e" },
      { range: "2% to 4%", min: 2, max: 4, count: 0, color: "#3b82f6" },
      { range: "4% to 6%", min: 4, max: 6, count: 0, color: "#8b5cf6" },
      { range: "6% to 10%", min: 6, max: 10, count: 0, color: "#ec4899" },
      { range: "> 10%", min: 10, max: Number.POSITIVE_INFINITY, count: 0, color: "#ef4444" },
    ]

    allRates.forEach((rate) => {
      const bin = bins.find((b) => rate > b.min && rate <= b.max)
      if (bin) bin.count++
    })

    return bins.map((bin) => ({
      range: bin.range,
      count: bin.count,
      percentage: allRates.length ? ((bin.count / allRates.length) * 100).toFixed(1) : "0.0",
      fill: bin.color,
    }))
  }, [usdData])

  // Cross-currency correlation matrix calculation
  const calculateCorrelationMatrix = () => {
    const currencies = [
      { code: "USD", data: usdData, name: "US Dollar" },
      { code: "EUR", data: eurData, name: "Euro" },
      { code: "GBP", data: gbpData, name: "British Pound" },
      { code: "CHF", data: chfData, name: "Swiss Franc" },
      { code: "CAD", data: cadData, name: "Canadian Dollar" },
      { code: "AUD", data: audData, name: "Australian Dollar" },
      { code: "JPY", data: jpyData, name: "Japanese Yen" },
      { code: "NZD", data: nzdData, name: "New Zealand Dollar" },
    ]

    // Calculate year-over-year inflation rates for each currency
    const inflationRates: { [key: string]: number[] } = {}

    currencies.forEach((currency) => {
      if (!currency.data?.data) {
        inflationRates[currency.code] = []
        return
      }
      const years = Object.keys(currency.data.data).map(Number).sort()
      const rates: number[] = []

      for (let i = 1; i < years.length; i++) {
        const currentYear = years[i]
        const previousYear = years[i - 1]
        const currentFactor = currency.data.data[currentYear.toString()] as number
        const previousFactor = currency.data.data[previousYear.toString()] as number

        if (currentFactor && previousFactor) {
          const rate = (currentFactor / previousFactor - 1) * 100
          rates.push(rate)
        }
      }

      inflationRates[currency.code] = rates
    })

    // Calculate correlation coefficients
    const correlationData: any[] = []

    currencies.forEach((currency1, i) => {
      currencies.forEach((currency2, j) => {
        const rates1 = inflationRates[currency1.code] || []
        const rates2 = inflationRates[currency2.code] || []

        // Find common years
        const minLength = Math.min(rates1.length, rates2.length)
        const commonRates1 = rates1.slice(-minLength)
        const commonRates2 = rates2.slice(-minLength)

        // Calculate correlation coefficient
        let correlation = 0
        if (currency1.code === currency2.code) {
          correlation = 1
        } else if (commonRates1.length === 0) {
          correlation = 0
        } else {
          const n = commonRates1.length
          const sum1 = commonRates1.reduce((a, b) => a + b, 0)
          const sum2 = commonRates2.reduce((a, b) => a + b, 0)
          const sum1Sq = commonRates1.reduce((a, b) => a + b * b, 0)
          const sum2Sq = commonRates2.reduce((a, b) => a + b * b, 0)
          const pSum = commonRates1.reduce((sum, rate1, idx) => sum + rate1 * commonRates2[idx], 0)

          const num = pSum - (sum1 * sum2) / n
          const den = Math.sqrt((sum1Sq - (sum1 * sum1) / n) * (sum2Sq - (sum2 * sum2) / n))

          correlation = den === 0 ? 0 : num / den
        }

        correlationData.push({
          x: currency1.code,
          y: currency2.code,
          correlation: correlation,
          value: Math.round(correlation * 100) / 100,
        })
      })
    })

    return correlationData
  }

  const correlationMatrix = useMemo(
    () => calculateCorrelationMatrix(),
    [usdData, eurData, gbpData, chfData, cadData, audData, jpyData, nzdData],
  )

  const calculateRegionalComparison = () => {
    const regions = [
      {
        name: "North America",
        currencies: [
          { code: "USD", data: usdData, name: "US Dollar", flag: "🇺🇸" },
          { code: "CAD", data: cadData, name: "Canadian Dollar", flag: "🇨🇦" },
        ],
        color: "#ef4444",
      },
      {
        name: "Europe",
        currencies: [
          { code: "EUR", data: eurData, name: "Euro", flag: "🇪🇺" },
          { code: "GBP", data: gbpData, name: "British Pound", flag: "🇬🇧" },
          { code: "CHF", data: chfData, name: "Swiss Franc", flag: "🇨🇭" },
        ],
        color: "#3b82f6",
      },
      {
        name: "Asia-Pacific",
        currencies: [
          { code: "JPY", name: "Japanese Yen", flag: "🇯🇵" },
          { code: "AUD", data: audData, name: "Australian Dollar", flag: "🇦🇺" },
          { code: "NZD", data: nzdData, name: "New Zealand Dollar", flag: "🇳🇿" },
        ],
        color: "#10b981",
      },
    ]

  // Calculate regional averages for overlapping years (1996-2026)
  const regionalData = []
  for (let year = 1996; year <= 2026; year++) {
      const dataPoint: any = { year }

      regions.forEach((region) => {
        const validCurrencies = region.currencies.filter(
          (currency) =>
            currency.data && currency.data.data && currency.data.data[year.toString()] && currency.data.data["1996"],
        )

        if (validCurrencies.length > 0) {
          const regionAverage =
            validCurrencies.reduce((sum, currency) => {
              const currentFactor = currency.data.data[year.toString()] as number
              const baseFactor = currency.data.data["1996"] as number
              return sum + (currentFactor / baseFactor) * 100
            }, 0) / validCurrencies.length

          dataPoint[region.name] = regionAverage
        }
      })

      regionalData.push(dataPoint)
    }

    return { regionalData, regions }
  }

  const { regionalData, regions } = useMemo(
    () => calculateRegionalComparison(),
    [usdData, cadData, eurData, gbpData, chfData, audData, nzdData],
  )

  const filterDataByDateRange = (data: any[], startYear: number, endYear: number) => {
    if (!data) return []
    return data.filter((item) => {
      const year = Number.parseInt(item.year || item.Year || item.date)
      return year >= startYear && year <= endYear
    })
  }

  const setPresetRange = (preset: string) => {
    const currentYear = new Date().getFullYear()
    switch (preset) {
      case "10years":
        setStartDate((currentYear - 10).toString())
        setEndDate(currentYear.toString())
        break
      case "20years":
        setStartDate((currentYear - 20).toString())
        setEndDate(currentYear.toString())
        break
      case "since2000":
        setStartDate("2000")
        setEndDate(currentYear.toString())
        break
      case "all":
        setStartDate("1913")
        setEndDate(currentYear.toString())
        break
    }
  }

  const filteredUsdData = useMemo(() => {
    if (!usdData?.data) return []
    const historical = Object.entries(usdData.data).map(([year, factor]) => ({
      year: Number.parseInt(year),
      inflation: factor as number,
      purchasingPower: (1 / (factor as number)) * 100,
    }))
    return filterDataByDateRange(historical, Number.parseInt(startDate), Number.parseInt(endDate))
  }, [usdData, startDate, endDate])

  const filteredHealthcareData = useMemo(() => {
    if (!healthcareData?.data) return []
    const healthcareInflationData = healthcareData.data.map((item: any) => ({
      Year: item.year,
      healthcareInflation: item.healthcareInflation,
      generalInflation: item.generalInflation,
    }))
    return filterDataByDateRange(healthcareInflationData, Number.parseInt(startDate), Number.parseInt(endDate))
  }, [healthcareData, startDate, endDate])

  // Cost of Living Chart - NEW ADDITION
  const costOfLivingData = useMemo(() => {
    const rows: Array<Record<string, string | number>> = []
    if (!pceData?.data || !corePceData?.data) return rows

    const years = Object.keys(pceData.data).map(Number).sort()

    years.forEach((year) => {
      const yearStr = year.toString()
      const pceValue = pceData.data[yearStr] as number
      const corePceValue = corePceData.data[yearStr] as number
      const baseValue = pceData.data["1959"] as number
      if (!pceValue || !corePceValue || !baseValue) return

      const pceIndex = (pceValue / baseValue) * 100
      const corePceIndex = (corePceValue / baseValue) * 100
      const purchasingPower = (baseValue / pceValue) * 100
      const dollarsNeeded = pceValue / baseValue

      rows.push({
        year,
        costOfLivingIndex: Math.round(pceIndex * 10) / 10,
        coreCostOfLivingIndex: Math.round(corePceIndex * 10) / 10,
        purchasingPower: Math.round(purchasingPower * 10) / 10,
        dollarsNeeded: Math.round(dollarsNeeded * 100) / 100,
      })
    })

    return rows
  }, [pceData, corePceData])

  const filteredCostOfLivingData = useMemo(
    () => filterDataByDateRange(costOfLivingData, Number.parseInt(startDate), Number.parseInt(endDate)),
    [costOfLivingData, startDate, endDate],
  )

  const filteredEnergyData = useMemo(() => {
    if (!energyData?.data) return []
    return energyData.data.filter((d) => d.year >= Number.parseInt(startDate) && d.year <= Number.parseInt(endDate))
  }, [energyData, startDate, endDate])

  const filteredWagesData = useMemo(() => {
    if (!wagesData?.data) return []
    return wagesData.data.filter((d) => d.year >= Number.parseInt(startDate) && d.year <= Number.parseInt(endDate))
  }, [wagesData, startDate, endDate])

  const filteredAssetData = useMemo(() => {
    if (!assetData?.annualData) return []
    return assetData.annualData.filter(
      (d) => d.year >= Number.parseInt(startDate) && d.year <= Number.parseInt(endDate),
    )
  }, [assetData, startDate, endDate])

  const filteredEducationData = useMemo(() => {
    if (!educationData?.data) return []
    return educationData.data.filter((d) => d.year >= Number.parseInt(startDate) && d.year <= Number.parseInt(endDate))
  }, [educationData, startDate, endDate])

  const filteredHealthcareDeepDiveData = useMemo(() => {
    if (!healthcareDeepDiveData?.data) return []
    return healthcareDeepDiveData.data.filter(
      (d) => d.year >= Number.parseInt(startDate) && d.year <= Number.parseInt(endDate),
    )
  }, [healthcareDeepDiveData, startDate, endDate])
  // </CHANGE>

  // --- Chart 15: Investment Race data (2000–2025, $10k base) ---
  const investmentRaceData: InvestmentRacePoint[] = [
    { year: 2000, sp500: 10000, gold: 10000, housing: 10000, bitcoin: null, bonds: 10000, cash: 10000, inflation: 10000 },
    { year: 2001, sp500: 8826, gold: 9648, housing: 10755, bitcoin: null, bonds: 10844, cash: 10357, inflation: 10282 },
    { year: 2002, sp500: 6875, gold: 11023, housing: 11627, bitcoin: null, bonds: 11946, cash: 10528, inflation: 10462 },
    { year: 2003, sp500: 8847, gold: 12901, housing: 12730, bitcoin: null, bonds: 12403, cash: 10619, inflation: 10576 },
    { year: 2004, sp500: 9801, gold: 14395, housing: 14061, bitcoin: null, bonds: 12532, cash: 10762, inflation: 10829 },
    { year: 2005, sp500: 10281, gold: 17929, housing: 15666, bitcoin: null, bonds: 12499, cash: 11124, inflation: 11191 },
    { year: 2006, sp500: 11891, gold: 20523, housing: 16239, bitcoin: null, bonds: 12813, cash: 11620, inflation: 11540 },
    { year: 2007, sp500: 12546, gold: 26673, housing: 14924, bitcoin: null, bonds: 13723, cash: 12024, inflation: 11898 },
    { year: 2008, sp500: 7887, gold: 29147, housing: 12800, bitcoin: null, bonds: 15262, cash: 12134, inflation: 12357 },
    { year: 2009, sp500: 9975, gold: 33891, housing: 12031, bitcoin: null, bonds: 16079, cash: 12148, inflation: 12237 },
    { year: 2010, sp500: 11485, gold: 42072, housing: 11739, bitcoin: 1, bonds: 16612, cash: 12195, inflation: 12450 },
    { year: 2011, sp500: 11725, gold: 55621, housing: 11309, bitcoin: 3, bonds: 17795, cash: 12238, inflation: 12836 },
    { year: 2012, sp500: 13590, gold: 52961, housing: 12123, bitcoin: 12, bonds: 18478, cash: 12260, inflation: 13107 },
    { year: 2013, sp500: 18011, gold: 41035, housing: 13561, bitcoin: 13040, bonds: 17681, cash: 12290, inflation: 13307 },
    { year: 2014, sp500: 20476, gold: 40077, housing: 14453, bitcoin: 2700, bonds: 18680, cash: 12307, inflation: 13509 },
    { year: 2015, sp500: 20771, gold: 37104, housing: 15483, bitcoin: 3520, bonds: 19068, cash: 12315, inflation: 13524 },
    { year: 2016, sp500: 23233, gold: 37892, housing: 16487, bitcoin: 9500, bonds: 19394, cash: 12337, inflation: 13724 },
    { year: 2017, sp500: 28278, gold: 40237, housing: 17661, bitcoin: 200000, bonds: 19595, cash: 12375, inflation: 14003 },
    { year: 2018, sp500: 27047, gold: 37513, housing: 18699, bitcoin: 37000, bonds: 19302, cash: 12591, inflation: 14308 },
    { year: 2019, sp500: 35560, gold: 44982, housing: 19879, bitcoin: 73000, bonds: 20915, cash: 12763, inflation: 14570 },
    { year: 2020, sp500: 42074, gold: 54651, housing: 21699, bitcoin: 293000, bonds: 22436, cash: 12820, inflation: 14738 },
    { year: 2021, sp500: 54104, gold: 49831, housing: 27029, bitcoin: 1470000, bonds: 21512, cash: 12897, inflation: 15474 },
    { year: 2022, sp500: 44286, gold: 50124, housing: 29431, bitcoin: 330000, bonds: 18891, cash: 13257, inflation: 16815 },
    { year: 2023, sp500: 55904, gold: 57862, housing: 30701, bitcoin: 830000, bonds: 18996, cash: 14026, inflation: 17386 },
    { year: 2024, sp500: 70115, gold: 71488, housing: 32155, bitcoin: 1950000, bonds: 19241, cash: 14590, inflation: 17840 },
    { year: 2025, sp500: 74222, gold: 87400, housing: 33250, bitcoin: 2150000, bonds: 19380, cash: 14950, inflation: 18120 },
  ]

  const filteredInvestmentRaceData = useMemo(
    () => filterDataByDateRange(investmentRaceData, Number.parseInt(startDate), Number.parseInt(endDate)),
    [startDate, endDate],
  )

  // --- Chart 16: Compound Interest Nominal vs Real ($10k @ 7% for 30 years starting 1995) ---
  const compoundRealData: CompoundRealPoint[] = Array.from({ length: 31 }, (_, i) => {
    const year = 1995 + i
    const nominalValue = Math.round(10000 * Math.pow(1.07, i))
    const realValue = Math.round(nominalValue / Math.pow(1.028, i))
    const contributions = 10000
    return { year, nominalValue, realValue, contributions }
  })

  const filteredCompoundData = useMemo(
    () => filterDataByDateRange(compoundRealData, Number.parseInt(startDate), Number.parseInt(endDate)),
    [startDate, endDate],
  )

  // --- Chart 17: Car Price Inflation vs General CPI (BLS data, index 1995=100) ---
  const carInflationData: CarInflationPoint[] = [
    { year: 1995, newCarCPI: 100, generalCPI: 100, usedCarCPI: 100 },
    { year: 1997, newCarCPI: 101.2, generalCPI: 105.3, usedCarCPI: 116.8 },
    { year: 1999, newCarCPI: 101.8, generalCPI: 109.7, usedCarCPI: 126.4 },
    { year: 2001, newCarCPI: 103.4, generalCPI: 114.9, usedCarCPI: 122.1 },
    { year: 2003, newCarCPI: 102.1, generalCPI: 119.8, usedCarCPI: 113.4 },
    { year: 2005, newCarCPI: 100.6, generalCPI: 127.8, usedCarCPI: 110.2 },
    { year: 2007, newCarCPI: 101.9, generalCPI: 135.1, usedCarCPI: 108.7 },
    { year: 2009, newCarCPI: 101.2, generalCPI: 136.2, usedCarCPI: 104.3 },
    { year: 2011, newCarCPI: 106.8, generalCPI: 143.4, usedCarCPI: 148.9 },
    { year: 2013, newCarCPI: 108.4, generalCPI: 149.2, usedCarCPI: 143.6 },
    { year: 2015, newCarCPI: 108.1, generalCPI: 150.0, usedCarCPI: 131.2 },
    { year: 2017, newCarCPI: 107.2, generalCPI: 154.2, usedCarCPI: 125.7 },
    { year: 2019, newCarCPI: 108.3, generalCPI: 160.5, usedCarCPI: 122.4 },
    { year: 2020, newCarCPI: 110.8, generalCPI: 161.8, usedCarCPI: 130.1 },
    { year: 2021, newCarCPI: 122.9, generalCPI: 169.6, usedCarCPI: 210.4 },
    { year: 2022, newCarCPI: 140.4, generalCPI: 184.2, usedCarCPI: 242.7 },
    { year: 2023, newCarCPI: 145.2, generalCPI: 190.4, usedCarCPI: 218.3 },
    { year: 2024, newCarCPI: 142.1, generalCPI: 194.8, usedCarCPI: 196.5 },
    { year: 2025, newCarCPI: 143.8, generalCPI: 197.2, usedCarCPI: 192.1 },
  ]

  const filteredCarData = useMemo(
    () => filterDataByDateRange(carInflationData, Number.parseInt(startDate), Number.parseInt(endDate)),
    [startDate, endDate],
  )

  // --- Chart 18: Hidden Inflation (static comparison bar data) ---
  const hiddenInflationData: HiddenInflationPoint[] = [
    { category: "Breakfast Cereal", officialCPI: 28, effectiveIncrease: 52, gap: 24 },
    { category: "Snack Chips", officialCPI: 31, effectiveIncrease: 67, gap: 36 },
    { category: "Chocolate", officialCPI: 35, effectiveIncrease: 58, gap: 23 },
    { category: "Coffee (Ground)", officialCPI: 42, effectiveIncrease: 61, gap: 19 },
    { category: "Yogurt", officialCPI: 29, effectiveIncrease: 54, gap: 25 },
    { category: "Laundry Products", officialCPI: 24, effectiveIncrease: 43, gap: 19 },
    { category: "Paper Towels", officialCPI: 27, effectiveIncrease: 48, gap: 21 },
    { category: "Juice / Drinks", officialCPI: 33, effectiveIncrease: 62, gap: 29 },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 dark:from-gray-900 dark:to-gray-800 pt-32 pb-16" style={{ contain: "layout style" }}>
      <div className="container mx-auto px-4 max-w-7xl">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 dark:text-white mb-4">
            Inflation Charts & Analytics
          </h1>
            <p className="text-xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto">
              Comprehensive visualizations of inflation trends, purchasing power erosion, and currency stability across
              multiple currencies from 1913-2026
            </p>
        </div>

        <div className="mb-12 bg-white dark:bg-gray-800 rounded-lg p-6 shadow-lg">
          <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">Customize Date Range</h2>
          <div className="flex flex-col md:flex-row gap-4 items-center">
            <div className="flex gap-4 items-center">
  <div className="flex flex-col">
  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Start Year</label>
  <Input
  type="number"
  min="1913"
  max="2026"
  value={startDate}
  onChange={(e) => setStartDate(e.target.value)}
  className="w-24"
  />
  </div>
  <div className="flex flex-col">
  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">End Year</label>
  <Input
  type="number"
  min="1913"
  max="2026"
  value={endDate}
  onChange={(e) => setEndDate(e.target.value)}
  className="w-24"
  />
  </div>
            </div>
            <div className="flex gap-2 flex-wrap">
              <Button variant="outline" size="sm" onClick={() => setPresetRange("10years")}>
                Last 10 Years
              </Button>
              <Button variant="outline" size="sm" onClick={() => setPresetRange("20years")}>
                Last 20 Years
              </Button>
              <Button variant="outline" size="sm" onClick={() => setPresetRange("since2000")}>
                Since 2000
              </Button>
              <Button variant="outline" size="sm" onClick={() => setPresetRange("all")}>
                All Data
              </Button>
            </div>
          </div>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
            Selected range: {startDate} - {endDate} ({Number.parseInt(endDate) - Number.parseInt(startDate) + 1} years)
          </p>
        </div>

        {/* Chart 1: Century-Long USD Inflation Journey */}
        <div className="mb-12">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h2 className="text-2xl font-bold">
                USD Inflation Journey ({startDate}-{endDate})
              </h2>
              <p className="text-lg text-muted-foreground mt-2">
                {Number.parseInt(endDate) - Number.parseInt(startDate) + 1} years of US Dollar inflation with major
                historical events marked
              </p>
            </div>
            <Button
              onClick={() => takeScreenshot("usd-century-chart", "usd-century-inflation")}
              disabled={screenshotting === "usd-century-chart"}
              variant="outline"
              size="sm"
            >
              <Camera className="w-4 h-4 mr-2" />
              {screenshotting === "usd-century-chart" ? "Capturing..." : "Screenshot"}
            </Button>
          </div>
          <Card id="usd-century-chart">
            <CardContent className="pt-6">
              <div className="h-64 sm:h-80 md:h-96 mb-6 overflow-hidden">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={filteredUsdData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="year" />
                    <YAxis />
                    <Tooltip
                      formatter={(value: any, name: string) => [
                        name === "inflation" ? `${formatFixed(value, 2)}x` : `${formatFixed(value, 1)}%`,
                        name === "inflation" ? "Inflation Factor" : "Purchasing Power",
                      ]}
                    />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="inflation"
                      stroke="#ef4444"
                      strokeWidth={2}
                      name="Inflation Factor"
                    />
                    <Line
                      type="monotone"
                      dataKey="purchasingPower"
                      stroke="#3b82f6"
                      strokeWidth={2}
                      name="Purchasing Power %"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
                <h4 className="font-semibold mb-2">What This Chart Shows:</h4>
                <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">
                  This chart displays {Number.parseInt(endDate) - Number.parseInt(startDate) + 1} years of US Dollar
                  inflation data from the Bureau of Labor Statistics. The red line shows how much prices have increased
                  (inflation factor), while the blue line shows the declining purchasing power of the dollar over time.
                </p>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-xs">
                  {majorEvents.map((event) => (
                    <div key={event.year} className="flex items-center">
                      <div className="w-3 h-3 rounded-full mr-2" style={{ backgroundColor: event.color }}></div>
                      <span>
                        {event.year}: {event.event}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Annual Inflation Rate by Year — Search Console's top /charts query group */}
        <LazyChartSection chartId="annual-inflation-rate-chart" minHeight={760}>
          <AnnualInflationChart startDate={startDate} endDate={endDate} />
        </LazyChartSection>

        {/* Healthcare vs General Inflation Gap Chart */}
        <div className="mb-12">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h2 className="text-2xl font-bold">
                Healthcare vs General Inflation Gap ({startDate}-{endDate})
              </h2>
              <p className="text-lg text-muted-foreground mt-2">
                How healthcare costs have outpaced general inflation since 1960
              </p>
            </div>
            <Button
              onClick={() => takeScreenshot("healthcare-inflation-chart", "healthcare-vs-general-inflation")}
              disabled={screenshotting === "healthcare-inflation-chart"}
              variant="outline"
              size="sm"
            >
              <Camera className="w-4 h-4 mr-2" />
              {screenshotting === "healthcare-inflation-chart" ? "Capturing..." : "Screenshot"}
            </Button>
          </div>
          <Card id="healthcare-inflation-chart">
            <CardContent className="pt-6">
              <div className="h-64 sm:h-80 md:h-96 mb-6 overflow-hidden">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={filteredHealthcareData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="Year" />
                    <YAxis />
                    <Tooltip formatter={(value: any) => [`${formatFixed(value, 1)}%`, "Inflation Rate"]} />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="healthcareInflation"
                      stroke="#dc2626"
                      strokeWidth={3}
                      name="Healthcare Inflation"
                    />
                    <Line
                      type="monotone"
                      dataKey="generalInflation"
                      stroke="#3b82f6"
                      strokeWidth={2}
                      name="General Inflation"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
                <h4 className="font-semibold mb-2">What This Chart Shows:</h4>
                <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">
                  Healthcare inflation has consistently outpaced general inflation over the past 34 years. The average
                  healthcare inflation rate of 5.8% is 81% higher than the general inflation rate of 3.2%. This
                  persistent gap means healthcare costs double approximately every 12 years, while general prices double
                  every 22 years.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                  <div className="bg-white dark:bg-gray-700 p-3 rounded">
                    <div className="font-semibold text-red-600">Healthcare Avg</div>
                    <div className="text-2xl font-bold">5.8%</div>
                  </div>
                  <div className="bg-white dark:bg-gray-700 p-3 rounded">
                    <div className="font-semibold text-blue-600">General Avg</div>
                    <div className="text-2xl font-bold">3.2%</div>
                  </div>
                  <div className="bg-white dark:bg-gray-700 p-3 rounded">
                    <div className="font-semibold text-purple-600">Gap</div>
                    <div className="text-2xl font-bold">+81%</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Cost of Living Chart - NEW ADDITION */}
        <LazyChartSection chartId="cost-of-living-chart" minHeight={760}>
        <div className="mb-12">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h2 className="text-2xl font-bold">
                Cost of Living Analysis ({startDate}-{endDate})
              </h2>
              <p className="text-lg text-muted-foreground mt-2">
                How the cost of living has changed based on PCE and Core PCE data from the Bureau of Economic Analysis
              </p>
            </div>
            <Button
              onClick={() => takeScreenshot("cost-of-living-chart", "cost-of-living-analysis")}
              disabled={screenshotting === "cost-of-living-chart"}
              variant="outline"
              size="sm"
            >
              <Camera className="w-4 h-4 mr-2" />
              {screenshotting === "cost-of-living-chart" ? "Capturing..." : "Screenshot"}
            </Button>
          </div>
          <Card id="cost-of-living-chart">
            <CardContent className="pt-6">
              <div className="h-64 sm:h-80 md:h-96 mb-6 overflow-hidden">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={filteredCostOfLivingData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="year" />
                    <YAxis />
                    <Tooltip
                      formatter={(value: any, name: string) => {
                        if (name === "costOfLivingIndex" || name === "coreCostOfLivingIndex") {
                          return [
                            `${value}`,
                            name === "costOfLivingIndex" ? "Cost of Living Index" : "Core Cost of Living Index",
                          ]
                        } else if (name === "purchasingPower") {
                          return [`${value}%`, "Purchasing Power"]
                        } else if (name === "dollarsNeeded") {
                          return [`$${value}`, "Dollars Needed"]
                        }
                        return [value, name]
                      }}
                    />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="costOfLivingIndex"
                      stroke="#ef4444"
                      strokeWidth={3}
                      name="Cost of Living Index (PCE)"
                    />
                    <Line
                      type="monotone"
                      dataKey="coreCostOfLivingIndex"
                      stroke="#f97316"
                      strokeWidth={2}
                      name="Core Cost of Living (Core PCE)"
                    />
                    <Line
                      type="monotone"
                      dataKey="purchasingPower"
                      stroke="#3b82f6"
                      strokeWidth={2}
                      name="Purchasing Power %"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
                <h4 className="font-semibold mb-2">What This Chart Shows:</h4>
                <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">
                  This cost of living analysis uses Personal Consumption Expenditures (PCE) data from the Bureau of
                  Economic Analysis, which is the Federal Reserve's preferred inflation measure. The chart shows how the
                  cost of living has increased since 1959 (baseline = 100) and how purchasing power has declined over
                  time.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
                  <div className="bg-white dark:bg-gray-700 p-3 rounded">
                    <div className="font-semibold text-red-600">Current Cost Index</div>
                    <div className="text-2xl font-bold">
                      {costOfLivingData[costOfLivingData.length - 1]?.costOfLivingIndex || "N/A"}
                    </div>
                    <div className="text-xs text-gray-500">1959 = 100</div>
                  </div>
                  <div className="bg-white dark:bg-gray-700 p-3 rounded">
                    <div className="font-semibold text-orange-600">Core Cost Index</div>
                    <div className="text-2xl font-bold">
                      {costOfLivingData[costOfLivingData.length - 1]?.coreCostOfLivingIndex || "N/A"}
                    </div>
                    <div className="text-xs text-gray-500">Excludes food & energy</div>
                  </div>
                  <div className="bg-white dark:bg-gray-700 p-3 rounded">
                    <div className="font-semibold text-blue-600">Purchasing Power</div>
                    <div className="text-2xl font-bold">
                      {formatFixed(costOfLivingData[costOfLivingData.length - 1]?.purchasingPower, 1)}%
                    </div>
                    <div className="text-xs text-gray-500">Of 1959 dollar</div>
                  </div>
                  <div className="bg-white dark:bg-gray-700 p-3 rounded">
                    <div className="font-semibold text-purple-600">Dollars Needed</div>
                    <div className="text-2xl font-bold">
                      ${formatFixed(costOfLivingData[costOfLivingData.length - 1]?.dollarsNeeded, 2)}
                    </div>
                    <div className="text-xs text-gray-500">For $1 of 1959 goods</div>
                  </div>
                </div>
                <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded">
                  <h5 className="font-semibold text-blue-800 dark:text-blue-200 mb-1">Key Insights:</h5>
                  <ul className="text-xs text-blue-700 dark:text-blue-300 space-y-1">
                    <li>
                      • PCE is the Fed's preferred inflation measure as it better reflects actual consumer spending
                      patterns
                    </li>
                    <li>• Core PCE excludes volatile food and energy prices for a clearer underlying trend</li>
                    <li>• The purchasing power line shows how much buying power has been lost to inflation</li>
                    <li>
                      • Cost of living has increased dramatically since 1959, with acceleration during certain periods
                    </li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        </LazyChartSection>

        {/* Multi-Currency Comparison Chart */}
        <LazyChartSection chartId="multi-currency-comparison-chart" minHeight={760}>
        <div className="mb-12">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h2 className="text-2xl font-bold">Multi-Currency Comparison</h2>
              <p className="text-lg text-muted-foreground mt-2">
                Compare how $100 has been affected by inflation across 8 world currencies
              </p>
            </div>
            <Button
              onClick={() => takeScreenshot("multi-currency-comparison-chart", "multi-currency-comparison")}
              disabled={screenshotting === "multi-currency-comparison-chart"}
              variant="outline"
              size="sm"
            >
              <Camera className="w-4 h-4 mr-2" />
              {screenshotting === "multi-currency-comparison-chart" ? "Capturing..." : "Screenshot"}
            </Button>
          </div>
          {Object.keys(multiCurrencyComparisonData).length > 0 ? (
            <div id="multi-currency-comparison-chart">
              <CurrencyComparisonChart
                amount="100"
                fromYear={2020}
                inflationData={multiCurrencyComparisonData}
                currentYear={new Date().getFullYear()}
              />
              <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg mt-6">
                <h4 className="font-semibold mb-2">What This Chart Shows:</h4>
                <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">
                  This interactive chart compares how $100 from 2020 has been affected by inflation across 8 major world
                  currencies: USD, GBP, EUR, CAD, AUD, CHF, JPY, and NZD. The chart shows both the cumulative inflation
                  impact and the current purchasing power of each currency. You can adjust the time range using the
                  sliders to see how inflation has varied across different periods.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                  <div className="bg-white dark:bg-gray-700 p-3 rounded">
                    <div className="font-semibold text-blue-600">8 Currencies</div>
                    <div className="text-xs">USD, GBP, EUR, CAD, AUD, CHF, JPY, NZD</div>
                  </div>
                  <div className="bg-white dark:bg-gray-700 p-3 rounded">
                    <div className="font-semibold text-green-600">Interactive Range</div>
                    <div className="text-xs">Adjust sliders to compare different time periods</div>
                  </div>
                  <div className="bg-white dark:bg-gray-700 p-3 rounded">
                    <div className="font-semibold text-purple-600">Real-Time Data</div>
                    <div className="text-xs">Based on official government inflation statistics</div>
                  </div>
                </div>
                <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded">
                  <h5 className="font-semibold text-blue-800 dark:text-blue-200 mb-1">Key Insights:</h5>
                  <ul className="text-xs text-blue-700 dark:text-blue-300 space-y-1">
                    <li>• Progress bars show cumulative inflation impact for each currency</li>
                    <li>• Line chart displays comparative trends across all currencies</li>
                    <li>• Toggle between "All Currencies" and "USD Only" views for focused analysis</li>
                    <li>• Currencies are automatically filtered based on data availability</li>
                  </ul>
                </div>
              </div>
            </div>
          ) : (
            <Card>
              <CardContent className="pt-6">
                <div className="text-center py-12">
                  <p className="text-gray-600 dark:text-gray-400">Loading multi-currency comparison data...</p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        </LazyChartSection>

        {/* Chart 6: Decade Analysis */}
        <LazyChartSection chartId="decade-analysis-chart" minHeight={760}>
        <div className="mb-12">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h2 className="text-2xl font-bold">Decade-by-Decade Inflation Analysis</h2>
              <p className="text-lg text-muted-foreground mt-2">
                Average inflation rates by decade showing economic trends over time
              </p>
            </div>
            <Button
              onClick={() => takeScreenshot("decade-analysis-chart", "decade-inflation-analysis")}
              disabled={screenshotting === "decade-analysis-chart"}
              variant="outline"
              size="sm"
            >
              <Camera className="w-4 h-4 mr-2" />
              {screenshotting === "decade-analysis-chart" ? "Capturing..." : "Screenshot"}
            </Button>
          </div>
          <Card id="decade-analysis-chart">
            <CardContent className="pt-6">
              <div className="h-64 sm:h-80 md:h-96 mb-6 overflow-hidden">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={decadeAnalysis}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="decade" />
                    <YAxis />
                    <Tooltip
                      formatter={(value: any) => [`${formatFixed(value, 1)}%`, "Average Inflation"]}
                      labelFormatter={(label: string) => {
                        const decade = decadeAnalysis.find((d) => d.decade === label)
                        return `${label}: ${decade?.events}`
                      }}
                    />
                    <Bar dataKey="avgInflation" fill="#8b5cf6" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
                <h4 className="font-semibold mb-2">What This Chart Shows:</h4>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  This decade-by-decade analysis reveals how major economic events shaped inflation patterns throughout
                  the 20th and 21st centuries. The 1970s stand out with the highest average inflation (7.4%) due to oil
                  crises, while the 1930s show deflation (-2.1%) during the Great Depression. The current 2020s decade
                  shows elevated inflation (4.2%) due to COVID-19 economic disruptions and recovery policies.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        </LazyChartSection>

        {/* Chart 7: Inflation Rate Distribution */}
        <LazyChartSection chartId="inflation-distribution-chart" minHeight={760}>
        <div className="mb-12">
          <div className="flex justify-between items-start mb-4">
            <div>
                <h2 className="text-2xl font-bold">Inflation Rate Distribution (1913-2026)</h2>
                <p className="text-lg text-muted-foreground mt-2">
                  Frequency of different inflation rates over 113 years of US history
              </p>
            </div>
            <Button
              onClick={() => takeScreenshot("inflation-distribution-chart", "inflation-rate-distribution")}
              disabled={screenshotting === "inflation-distribution-chart"}
              variant="outline"
              size="sm"
            >
              <Camera className="w-4 h-4 mr-2" />
              {screenshotting === "inflation-distribution-chart" ? "Capturing..." : "Screenshot"}
            </Button>
          </div>
          <Card id="inflation-distribution-chart">
            <CardContent className="pt-6">
              <div className="h-64 sm:h-80 md:h-96 mb-6 overflow-hidden">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={inflationDistribution}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="range" />
                    <YAxis />
                    <Tooltip
                      formatter={(value: any) => [
                        `${value} years (${inflationDistribution.find((d) => d.count === value)?.percentage}%)`,
                        "Frequency",
                      ]}
                    />
                    <Bar dataKey="count" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
                <h4 className="font-semibold mb-2">What This Chart Shows:</h4>
                <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">
                  This histogram reveals the distribution of annual inflation rates over 111 years of US economic
                  history. Most years (about 60%) experienced moderate inflation between 0-4%, while extreme deflation
                  (below -5%) and hyperinflation (above 10%) were rare but significant events during major economic
                  crises.
                </p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                  <div className="bg-white dark:bg-gray-700 p-2 rounded">
                    <div className="font-semibold text-green-600">Normal (0-4%)</div>
                    <div className="text-lg font-bold">
                      {inflationDistribution
                        .filter((d) => d.range === "0% to 2%" || d.range === "2% to 4%")
                        .reduce((sum, d) => sum + Number.parseInt(d.percentage), 0)}
                      %
                    </div>
                  </div>
                  <div className="bg-white dark:bg-gray-700 p-2 rounded">
                    <div className="font-semibold text-blue-600">High (4-10%)</div>
                    <div className="text-lg font-bold">
                      {inflationDistribution
                        .filter((d) => d.range === "4% to 6%" || d.range === "6% to 10%")
                        .reduce((sum, d) => sum + Number.parseInt(d.percentage), 0)}
                      %
                    </div>
                  </div>
                  <div className="bg-white dark:bg-gray-700 p-2 rounded">
                    <div className="font-semibold text-red-600">Extreme (&gt;10%)</div>
                    <div className="text-lg font-bold">
                      {inflationDistribution.find((d) => d.range === "> 10%")?.percentage}%
                    </div>
                  </div>
                  <div className="bg-white dark:bg-gray-700 p-2 rounded">
                    <div className="font-semibold text-orange-600">Deflation (&lt;0%)</div>
                    <div className="text-lg font-bold">
                      {inflationDistribution
                        .filter((d) => d.range.includes("-"))
                        .reduce((sum, d) => sum + Number.parseInt(d.percentage), 0)}
                      %
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        </LazyChartSection>

        {/* Chart 8: Cross-Currency Correlation Matrix */}
        <LazyChartSection chartId="correlation-matrix-chart" minHeight={760}>
        <div className="mb-12">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h2 className="text-2xl font-bold">Cross-Currency Correlation Matrix</h2>
              <p className="text-lg text-muted-foreground mt-2">
                How closely different currencies' inflation rates move together
              </p>
            </div>
            <Button
              onClick={() => takeScreenshot("correlation-matrix-chart", "currency-correlation-matrix")}
              disabled={screenshotting === "correlation-matrix-chart"}
              variant="outline"
              size="sm"
            >
              <Camera className="w-4 h-4 mr-2" />
              {screenshotting === "correlation-matrix-chart" ? "Capturing..." : "Screenshot"}
            </Button>
          </div>
          <Card id="correlation-matrix-chart">
            <CardContent className="pt-6">
              <div className="mb-6">
                <div className="grid grid-cols-8 gap-1 max-w-2xl mx-auto">
                  {/* Header row */}
                  <div className="text-xs font-semibold text-center p-2"></div>
                  {["USD", "EUR", "GBP", "CHF", "CAD", "AUD", "JPY", "NZD"].map((currency) => (
                    <div key={currency} className="text-xs font-semibold text-center p-2">
                      {currency}
                    </div>
                  ))}

                  {/* Matrix rows */}
                  {["USD", "EUR", "GBP", "CHF", "CAD", "AUD", "JPY", "NZD"].map((rowCurrency) => (
                    <div key={`row-${rowCurrency}`} className="contents">
                      <div className="text-xs font-semibold text-center p-2">{rowCurrency}</div>
                      {["USD", "EUR", "GBP", "CHF", "CAD", "AUD", "JPY", "NZD"].map((colCurrency) => {
                        const correlation =
                          correlationMatrix.find((d) => d.x === rowCurrency && d.y === colCurrency)?.value || 0
                        const intensity = Math.abs(correlation)
                        const isPositive = correlation >= 0

                        return (
                          <div
                            key={`${rowCurrency}-${colCurrency}`}
                            className="text-xs text-center p-2 rounded text-white font-semibold"
                            style={{
                              backgroundColor: isPositive
                                ? `rgba(34, 197, 94, ${intensity})`
                                : `rgba(239, 68, 68, ${intensity})`,
                              color: intensity > 0.5 ? "white" : "black",
                            }}
                            title={`${rowCurrency} vs ${colCurrency}: ${formatFixed(correlation, 2, "0.00")}`}
                          >
                            {formatFixed(correlation, 2, "0.00")}
                          </div>
                        )
                      })}
                    </div>
                  ))}
                </div>
              </div>
              <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
                <h4 className="font-semibold mb-2">What This Chart Shows:</h4>
                <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">
                  This correlation matrix reveals how closely different currencies' inflation rates move together.
                  Values range from -1 (perfect negative correlation) to +1 (perfect positive correlation). Green cells
                  indicate positive correlation (currencies inflate together), while red cells show negative
                  correlation.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                  <div className="bg-white dark:bg-gray-700 p-3 rounded">
                    <div className="font-semibold text-green-600">Strong Positive (&gt;0.7)</div>
                    <div className="text-xs">Currencies move together</div>
                  </div>
                  <div className="bg-white dark:bg-gray-700 p-3 rounded">
                    <div className="font-semibold text-blue-600">Moderate (0.3-0.7)</div>
                    <div className="text-xs">Some correlation</div>
                  </div>
                  <div className="bg-white dark:bg-gray-700 p-3 rounded">
                    <div className="font-semibold text-red-600">Negative (&lt;0)</div>
                    <div className="text-xs">Currencies move opposite</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        </LazyChartSection>

        {/* Chart 9: Regional Inflation Comparison */}
        <LazyChartSection chartId="regional-comparison-chart" minHeight={760}>
        <div className="mb-12">
          <div className="flex justify-between items-start mb-4">
            <div>
                <h2 className="text-2xl font-bold">Regional Inflation Comparison (1996-2026)</h2>
              <p className="text-lg text-muted-foreground mt-2">
                How different economic regions have experienced inflation trends
              </p>
            </div>
            <Button
              onClick={() => takeScreenshot("regional-comparison-chart", "regional-inflation-comparison")}
              disabled={screenshotting === "regional-comparison-chart"}
              variant="outline"
              size="sm"
            >
              <Camera className="w-4 h-4 mr-2" />
              {screenshotting === "regional-comparison-chart" ? "Capturing..." : "Screenshot"}
            </Button>
          </div>
          <Card id="regional-comparison-chart">
            <CardContent className="pt-6">
              <div className="h-64 sm:h-80 md:h-96 mb-6 overflow-hidden">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={regionalData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="year" />
                    <YAxis />
                    <Tooltip formatter={(value: any) => [`${formatFixed(value, 1)}`, "Index (1996=100)"]} />
                    <Legend />
                    {regions.map((region) => (
                      <Line
                        key={region.name}
                        type="monotone"
                        dataKey={region.name}
                        stroke={region.color}
                        strokeWidth={3}
                        name={region.name}
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
                <h4 className="font-semibold mb-2">What This Chart Shows:</h4>
                <p className="text-sm text-gray-600 dark:text-gray-300 mb-3 leading-relaxed">
                  This regional comparison shows average inflation trends across three major economic regions since
                  1996. Each line represents the weighted average of currencies within that region, indexed to 100 in
                  1996 for direct comparison. The chart reveals fascinating patterns in how different economic zones
                  have experienced inflation over nearly three decades.
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-300 mb-3 leading-relaxed">
                  North America (USD, CAD) has generally maintained moderate inflation rates, with the Federal Reserve
                  and Bank of Canada successfully targeting 2% annual inflation for most of this period. The 2008
                  financial crisis and 2020-2022 COVID-19 pandemic created notable spikes, but both central banks
                  demonstrated their ability to manage inflation through monetary policy adjustments.
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-300 mb-4 leading-relaxed">
                  Europe (EUR, GBP, CHF) shows more variation, particularly during the Eurozone debt crisis of 2010-2012
                  and Brexit-related volatility after 2016. The Swiss Franc stands out for its remarkable stability,
                  reflecting Switzerland's strong monetary policy framework and safe-haven currency status. The European
                  Central Bank's quantitative easing programs and negative interest rate policies have significantly
                  influenced the region's inflation trajectory.
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-300 mb-4 leading-relaxed">
                  The Asia-Pacific region (JPY, AUD, NZD) displays unique characteristics. Japan's persistent deflation
                  and ultra-low inflation environment contrasts sharply with Australia and New Zealand's
                  commodity-driven inflation cycles. The region's inflation patterns are heavily influenced by China's
                  economic growth, commodity prices, and trade dynamics with major global economies.
                </p>
                {/* </CHANGE> */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                  {regions.map((region) => (
                    <div key={region.name} className="bg-white dark:bg-gray-700 p-3 rounded">
                      <div className="flex items-center mb-2">
                        <div className="w-4 h-4 rounded mr-2" style={{ backgroundColor: region.color }}></div>
                        <div className="font-semibold">{region.name}</div>
                      </div>
                      <div className="text-xs space-y-1">
                        {region.currencies.map((currency) => (
                          <div key={currency.code} className="flex items-center">
                            <span className="mr-1">{currency.flag}</span>
                            <span>{currency.code}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        </LazyChartSection>

        {/* Chart 10: Energy Inflation Tracker */}
        <LazyChartSection chartId="energy-inflation-chart" minHeight={760}>
        {energyData ? (
          <div className="mb-12">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h2 className="text-2xl font-bold">
                  Energy Price Inflation ({startDate}-{endDate})
                </h2>
                <p className="text-lg text-muted-foreground mt-2">
                  How gasoline, electricity, and natural gas prices have outpaced general inflation
                </p>
              </div>
              <Button
                onClick={() => takeScreenshot("energy-inflation-chart", "energy-price-inflation")}
                disabled={screenshotting === "energy-inflation-chart"}
                variant="outline"
                size="sm"
              >
                <Camera className="w-4 h-4 mr-2" />
                {screenshotting === "energy-inflation-chart" ? "Capturing..." : "Screenshot"}
              </Button>
            </div>
            <Card id="energy-inflation-chart">
              <CardContent className="pt-6">
                <div className="h-64 sm:h-80 md:h-96 mb-6 overflow-hidden">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={filteredEnergyData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="year" />
                      <YAxis />
                      <Tooltip
                        formatter={(value: any, name: string) => {
                          if (name === "gasoline") return [`$${formatFixed(value, 2)}/gal`, "Gasoline"]
                          if (name === "electricity") return [`${formatFixed(value, 2)}¢/kWh`, "Electricity"]
                          if (name === "naturalGas") return [`$${formatFixed(value, 2)}/mcf`, "Natural Gas"]
                          if (name === "energyCPI" || name === "generalCPI")
                            return [
                              `${formatFixed(value, 1)}`,
                              name === "energyCPI" ? "Energy CPI Index" : "General CPI Index",
                            ]
                          return [value, name]
                        }}
                      />
                      <Legend />
                      <Line
                        type="monotone"
                        dataKey="energyCPI"
                        stroke="#ef4444"
                        strokeWidth={3}
                        name="Energy CPI Index"
                      />
                      <Line
                        type="monotone"
                        dataKey="generalCPI"
                        stroke="#3b82f6"
                        strokeWidth={2}
                        name="General CPI Index"
                      />
                      <Line
                        type="monotone"
                        dataKey="gasoline"
                        stroke="#f97316"
                        strokeWidth={2}
                        name="Gasoline ($/gal)"
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
                  <h4 className="font-semibold mb-2">What This Chart Shows:</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">
                    Energy costs have been one of the most volatile components of inflation, often outpacing general CPI
                    by 2-3x during price spikes. Since 1994, energy prices have increased by{" "}
                    {energyData.statistics?.energyCPIChange || "152%"} compared to{" "}
                    {energyData.statistics?.generalCPIChange || "114%"} for general inflation—a gap of over 33%. The
                    2022 energy crisis pushed gasoline to nearly $4/gallon and electricity rates to historic highs.
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
                    <div className="bg-white dark:bg-gray-700 p-3 rounded">
                      <div className="font-semibold text-orange-600">Gasoline</div>
                      <div className="text-2xl font-bold">+{energyData.statistics?.gasolineChange || "186%"}</div>
                      <div className="text-xs text-gray-500">Since 1994</div>
                    </div>
                    <div className="bg-white dark:bg-gray-700 p-3 rounded">
                      <div className="font-semibold text-yellow-600">Electricity</div>
                      <div className="text-2xl font-bold">+{energyData.statistics?.electricityChange || "103%"}</div>
                      <div className="text-xs text-gray-500">Since 1994</div>
                    </div>
                    <div className="bg-white dark:bg-gray-700 p-3 rounded">
                      <div className="font-semibold text-blue-600">Natural Gas</div>
                      <div className="text-2xl font-bold">+{energyData.statistics?.naturalGasChange || "116%"}</div>
                      <div className="text-xs text-gray-500">Since 1994</div>
                    </div>
                    <div className="bg-white dark:bg-gray-700 p-3 rounded">
                      <div className="font-semibold text-red-600">Energy vs General</div>
                      <div className="text-2xl font-bold">+{energyData.statistics?.energyOutpacesGeneral || "33%"}</div>
                      <div className="text-xs text-gray-500">Gap</div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        ) : (
          <div className="mb-12 rounded-lg bg-white dark:bg-gray-800 shadow-lg animate-pulse" style={{ minHeight: 704 }} />
        )}

        </LazyChartSection>

        {/* Chart 11: Wages vs Inflation Reality Check */}
        <LazyChartSection chartId="wages-inflation-chart" minHeight={760}>
        {wagesData ? (
          <div className="mb-12">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h2 className="text-2xl font-bold">
                  Real Wages vs Inflation ({startDate}-{endDate})
                </h2>
                <p className="text-lg text-muted-foreground mt-2">
                  Are your wages keeping up with inflation? The purchasing power reality check
                </p>
              </div>
              <Button
                onClick={() => takeScreenshot("wages-inflation-chart", "real-wages-vs-inflation")}
                disabled={screenshotting === "wages-inflation-chart"}
                variant="outline"
                size="sm"
              >
                <Camera className="w-4 h-4 mr-2" />
                {screenshotting === "wages-inflation-chart" ? "Capturing..." : "Screenshot"}
              </Button>
            </div>
            <Card id="wages-inflation-chart">
              <CardContent className="pt-6">
                <div className="h-64 sm:h-80 md:h-96 mb-6 overflow-hidden">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={filteredWagesData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="year" />
                      <YAxis yAxisId="left" orientation="left" />
                      <YAxis yAxisId="right" orientation="right" domain={[85, 105]} />
                      <Tooltip
                        formatter={(value: any, name: string) => {
                          if (name === "nominalWage" || name === "realWage")
                            return [
                              `$${formatFixed(value, 2)}/hr`,
                              name === "nominalWage" ? "Nominal Wage" : "Real Wage (1979$)",
                            ]
                          if (name === "purchasingPower") return [`${formatFixed(value, 1)}%`, "Purchasing Power"]
                          return [value, name]
                        }}
                      />
                      <Legend />
                      <Bar
                        yAxisId="left"
                        dataKey="nominalWage"
                        fill="#22c55e"
                        name="Nominal Wage ($/hr)"
                        opacity={0.6}
                      />
                      <Line
                        yAxisId="left"
                        type="monotone"
                        dataKey="realWage"
                        stroke="#ef4444"
                        strokeWidth={3}
                        name="Real Wage (1979$)"
                      />
                      <Line
                        yAxisId="right"
                        type="monotone"
                        dataKey="purchasingPower"
                        stroke="#3b82f6"
                        strokeWidth={2}
                        name="Purchasing Power %"
                        dot={false}
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
                <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
                  <h4 className="font-semibold mb-2">What This Chart Shows:</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">
                    Despite nominal wages rising from $6.33/hour in 1979 to over $31/hour in 2026 (
                    {wagesData.statistics?.avgNominalGrowth || "392%"} increase), real purchasing power has actually
                    declined by approximately {wagesData.statistics?.avgRealGrowthLoss || "4.2%"}. The red line shows
                    what workers can actually buy with their wages—and it's been essentially flat for 45+ years. Peak
                    purchasing power was reached in {wagesData.statistics?.peakPurchasingPower?.year || 2020}, showing
                    brief gains during low inflation periods.
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm mt-4">
                    {wagesData.occupations?.slice(0, 6).map((occ: OccupationData) => (
                      <div key={occ.name} className="bg-white dark:bg-gray-700 p-3 rounded">
                        <div className="font-semibold text-gray-800 dark:text-gray-200">{occ.name}</div>
                        <div className="flex justify-between items-center mt-1">
                          <span className="text-xs text-gray-500">Nominal: +{occ.nominalGrowth}%</span>
                          <span
                            className={`text-sm font-bold ${occ.realGrowth >= 0 ? "text-green-600" : "text-red-600"}`}
                          >
                            Real: {occ.realGrowth >= 0 ? "+" : ""}
                            {occ.realGrowth}%
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        ) : (
          <div className="mb-12 rounded-lg bg-white dark:bg-gray-800 shadow-lg animate-pulse" style={{ minHeight: 704 }} />
        )}

        </LazyChartSection>

        {/* Chart 12: Asset Inflation - Stocks, Bonds & Housing */}
        <LazyChartSection chartId="asset-inflation-chart" minHeight={760}>
        {assetData ? (
          <div className="mb-12">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h2 className="text-2xl font-bold">
                  Asset Returns vs Inflation ({startDate}-{endDate})
                </h2>
                <p className="text-lg text-muted-foreground mt-2">
                  How stocks, housing, and bonds have performed as inflation hedges
                </p>
              </div>
              <Button
                onClick={() => takeScreenshot("asset-inflation-chart", "asset-returns-vs-inflation")}
                disabled={screenshotting === "asset-inflation-chart"}
                variant="outline"
                size="sm"
              >
                <Camera className="w-4 h-4 mr-2" />
                {screenshotting === "asset-inflation-chart" ? "Capturing..." : "Screenshot"}
              </Button>
            </div>
            <Card id="asset-inflation-chart">
              <CardContent className="pt-6">
                <div className="h-64 sm:h-80 md:h-96 mb-6 overflow-hidden">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={filteredAssetData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="year" />
                      <YAxis domain={[-40, 40]} />
                      <Tooltip
                        formatter={(value: any, name: string) => {
                          return [`${formatFixed(value, 1)}%`, name]
                        }}
                      />
                      <Legend />
                      <Bar dataKey="sp500Return" fill="#22c55e" name="S&P 500 Return" />
                      <Bar dataKey="housingReturn" fill="#3b82f6" name="Housing Return" />
                      <Bar dataKey="inflation" fill="#ef4444" name="Inflation Rate" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
                  <h4 className="font-semibold mb-2">What This Chart Shows:</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">
                    Since 1970, stocks (S&P 500) have returned {assetData.statistics?.sp500TotalReturn || "5925%"}{" "}
                    nominally, but only {assetData.statistics?.sp500RealReturn || "680%"} in real (inflation-adjusted)
                    terms. Housing has returned {assetData.statistics?.housingTotalReturn || "1653%"} nominally (
                    {assetData.statistics?.housingRealReturn || "127%"} real), while general prices increased{" "}
                    {assetData.statistics?.cpiTotalIncrease || "673%"}. Stocks have been the superior inflation hedge
                    historically, averaging {assetData.statistics?.avgAnnualSP500 || "10.5%"} annual returns vs{" "}
                    {assetData.statistics?.avgAnnualInflation || "3.8%"} inflation.
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
                    <div className="bg-white dark:bg-gray-700 p-3 rounded">
                      <div className="font-semibold text-green-600">S&P 500 Real Return</div>
                      <div className="text-2xl font-bold">+{assetData.statistics?.sp500RealReturn || "680%"}</div>
                      <div className="text-xs text-gray-500">Since 1970</div>
                    </div>
                    <div className="bg-white dark:bg-gray-700 p-3 rounded">
                      <div className="font-semibold text-blue-600">Housing Real Return</div>
                      <div className="text-2xl font-bold">+{assetData.statistics?.housingRealReturn || "127%"}</div>
                      <div className="text-xs text-gray-500">Since 1970</div>
                    </div>
                    <div className="bg-white dark:bg-gray-700 p-3 rounded">
                      <div className="font-semibold text-purple-600">Avg Annual Stock</div>
                      <div className="text-2xl font-bold">{assetData.statistics?.avgAnnualSP500 || "10.5%"}</div>
                      <div className="text-xs text-gray-500">Per year</div>
                    </div>
                    <div className="bg-white dark:bg-gray-700 p-3 rounded">
                      <div className="font-semibold text-red-600">Avg Annual Inflation</div>
                      <div className="text-2xl font-bold">{assetData.statistics?.avgAnnualInflation || "3.8%"}</div>
                      <div className="text-xs text-gray-500">Per year</div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        ) : (
          <div className="mb-12 rounded-lg bg-white dark:bg-gray-800 shadow-lg animate-pulse" style={{ minHeight: 704 }} />
        )}

        </LazyChartSection>

        {/* Chart 13: Education Cost Explosion */}
        <LazyChartSection chartId="education-inflation-chart" minHeight={760}>
        {educationData ? (
          <div className="mb-12">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h2 className="text-2xl font-bold">
                  Education Cost Explosion ({startDate}-{endDate})
                </h2>
                <p className="text-lg text-muted-foreground mt-2">
                  College tuition inflation has far outpaced general prices for 45 years
                </p>
              </div>
              <Button
                onClick={() => takeScreenshot("education-inflation-chart", "education-cost-inflation")}
                disabled={screenshotting === "education-inflation-chart"}
                variant="outline"
                size="sm"
              >
                <Camera className="w-4 h-4 mr-2" />
                {screenshotting === "education-inflation-chart" ? "Capturing..." : "Screenshot"}
              </Button>
            </div>
            <Card id="education-inflation-chart">
              <CardContent className="pt-6">
                <div className="h-64 sm:h-80 md:h-96 mb-6 overflow-hidden">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={filteredEducationData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="year" />
                      <YAxis />
                      <Tooltip
                        formatter={(value: any, name: string) => {
                          if (name === "publicTuition" || name === "privateTuition")
                            return [
                              `$${value.toLocaleString()}`,
                              name === "publicTuition" ? "Public Tuition" : "Private Tuition",
                            ]
                          return [
                            `${formatFixed(value, 1)}`,
                            name === "educationCPI" ? "Education CPI Index" : "General CPI Index",
                          ]
                        }}
                      />
                      <Legend />
                      <Line
                        type="monotone"
                        dataKey="educationCPI"
                        stroke="#ef4444"
                        strokeWidth={3}
                        name="Education CPI Index"
                      />
                      <Line
                        type="monotone"
                        dataKey="generalCPI"
                        stroke="#3b82f6"
                        strokeWidth={2}
                        name="General CPI Index"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
                  <h4 className="font-semibold mb-2">What This Chart Shows:</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">
                    Education costs have increased at nearly {educationData.statistics?.tuitionVsInflationGap || "4.8x"}{" "}
                    the rate of general inflation since 1980. Public university tuition has risen{" "}
                    {educationData.statistics?.publicTuitionIncrease || "1452%"} (from $804 to $12,480), while private
                    tuition increased {educationData.statistics?.privateTuitionIncrease || "1107%"} (from $3,617 to
                    $43,650). General CPI only increased {educationData.statistics?.generalCPIIncrease || "282%"} over
                    the same period. Average student debt now stands at $
                    {studentDebtAmount(educationData.statistics).toLocaleString()}.
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm mb-4">
                    <div className="bg-white dark:bg-gray-700 p-3 rounded">
                      <div className="font-semibold text-red-600">Public Tuition</div>
                      <div className="text-2xl font-bold">
                        +{educationData.statistics?.publicTuitionIncrease || "1452%"}
                      </div>
                      <div className="text-xs text-gray-500">Since 1980</div>
                    </div>
                    <div className="bg-white dark:bg-gray-700 p-3 rounded">
                      <div className="font-semibold text-purple-600">Private Tuition</div>
                      <div className="text-2xl font-bold">
                        +{educationData.statistics?.privateTuitionIncrease || "1107%"}
                      </div>
                      <div className="text-xs text-gray-500">Since 1980</div>
                    </div>
                    <div className="bg-white dark:bg-gray-700 p-3 rounded">
                      <div className="font-semibold text-blue-600">General CPI</div>
                      <div className="text-2xl font-bold">
                        +{educationData.statistics?.generalCPIIncrease || "282%"}
                      </div>
                      <div className="text-xs text-gray-500">Since 1980</div>
                    </div>
                    <div className="bg-white dark:bg-gray-700 p-3 rounded">
                  <div className="font-semibold text-orange-600">Avg Student Debt</div>
                  <div className="text-2xl font-bold">
                    ${(studentDebtAmount(educationData.statistics) / 1000).toFixed(1)}K
                  </div>
                  <div className="text-xs text-gray-500">Class of 2026</div>
                    </div>
                  </div>
                  <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded">
                    <h5 className="font-semibold text-blue-800 dark:text-blue-200 mb-2">
                      ROI by Major (Real Wage Growth):
                    </h5>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                      {educationData.earningsByMajor?.slice(0, 8).map((major: MajorEarningsData) => (
                        <div key={major.major} className="bg-white dark:bg-gray-700 p-2 rounded">
                          <div className="font-semibold">{major.major}</div>
                          <div
                            className={`${major.debtToIncomeRatio < 0.5 ? "text-green-600" : major.debtToIncomeRatio < 0.7 ? "text-yellow-600" : "text-red-600"}`}
                          >
                            Debt/Income: {formatFixed((toFiniteNumber(major.debtToIncomeRatio) ?? 0) * 100, 0)}%
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        ) : (
          <div className="mb-12 rounded-lg bg-white dark:bg-gray-800 shadow-lg animate-pulse" style={{ minHeight: 704 }} />
        )}

        </LazyChartSection>

        {/* Chart 14: Healthcare Inflation Deep Dive */}
        <LazyChartSection chartId="healthcare-deep-dive-chart" minHeight={760}>
        {healthcareDeepDiveData ? (
          <div className="mb-12">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h2 className="text-2xl font-bold">
                  Healthcare Cost Deep Dive ({startDate}-{endDate})
                </h2>
                <p className="text-lg text-muted-foreground mt-2">
                  Hospital costs, prescriptions, and insurance premiums vs general inflation
                </p>
              </div>
              <Button
                onClick={() => takeScreenshot("healthcare-deep-dive-chart", "healthcare-cost-deep-dive")}
                disabled={screenshotting === "healthcare-deep-dive-chart"}
                variant="outline"
                size="sm"
              >
                <Camera className="w-4 h-4 mr-2" />
                {screenshotting === "healthcare-deep-dive-chart" ? "Capturing..." : "Screenshot"}
              </Button>
            </div>
            <Card id="healthcare-deep-dive-chart">
              <CardContent className="pt-6">
                <div className="h-64 sm:h-80 md:h-96 mb-6 overflow-hidden">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={filteredHealthcareDeepDiveData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="year" />
                      <YAxis />
                      <Tooltip
                        formatter={(value: any, name: string) => {
                          if (name === "insurancePremium")
                            return [`$${value.toLocaleString()}`, "Annual Insurance Premium"]
                          if (name === "outOfPocket") return [`$${value.toLocaleString()}`, "Out-of-Pocket Costs"]
                          return [
                            `${formatFixed(value, 1)}`,
                            name === "hospitalCPI"
                              ? "Hospital CPI Index"
                              : name === "prescriptionCPI"
                                ? "Prescription CPI Index"
                                : "General CPI Index",
                          ]
                        }}
                      />
                      <Legend />
                      <Area
                        type="monotone"
                        dataKey="hospitalCPI"
                        stackId="1"
                        stroke="#ef4444"
                        fill="#ef4444"
                        fillOpacity={0.3}
                        name="Hospital CPI Index"
                      />
                      <Area
                        type="monotone"
                        dataKey="prescriptionCPI"
                        stackId="2"
                        stroke="#f97316"
                        fill="#f97316"
                        fillOpacity={0.3}
                        name="Prescription CPI Index"
                      />
                      <Line
                        type="monotone"
                        dataKey="generalCPI"
                        stroke="#3b82f6"
                        strokeWidth={3}
                        name="General CPI Index"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
                <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
                  <h4 className="font-semibold mb-2">What This Chart Shows:</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">
                    Healthcare inflation has consistently outpaced general prices by{" "}
                    {healthcareDeepDiveData.statistics?.healthcareVsGeneralGap || "5.3x"} since 1990. Hospital services
                    have increased {healthcareDeepDiveData.statistics?.hospitalInflation || "778%"}, insurance premiums
                    by {healthcareDeepDiveData.statistics?.insuranceInflation || "964%"}, and prescription drugs by{" "}
                    {healthcareDeepDiveData.statistics?.prescriptionInflation || "495%"}—while general inflation only
                    rose {healthcareDeepDiveData.statistics?.generalInflation || "148%"}. Average annual healthcare
                    inflation is {healthcareDeepDiveData.statistics?.avgAnnualHealthcare || "6.0%"} vs{" "}
                    {healthcareDeepDiveData.statistics?.avgAnnualGeneral || "2.6%"} for general prices.
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-5 gap-3 text-sm">
                    {healthcareDeepDiveData.categoryBreakdown?.map((cat: any) => (
                      <div key={cat.category} className="bg-white dark:bg-gray-700 p-3 rounded">
                        <div className="font-semibold text-gray-800 dark:text-gray-200 text-xs">{cat.category}</div>
                        <div className="text-xl font-bold text-red-600">+{cat.inflationRate1990_2025}</div>
                        <div className="text-xs text-gray-500">{cat.annualAvg}/yr avg</div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/20 rounded">
                    <h5 className="font-semibold text-red-800 dark:text-red-200 mb-1">
                      Impact on Retirement Planning:
                    </h5>
                    <p className="text-xs text-red-700 dark:text-red-300">
                      At current rates, healthcare costs for a 65-year-old couple over their retirement could exceed
                      $400,000. This makes healthcare inflation the single biggest threat to retirement security—your
                      savings lose value faster than you can spend them on medical care.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        ) : (
          <div className="mb-12 rounded-lg bg-white dark:bg-gray-800 shadow-lg animate-pulse" style={{ minHeight: 704 }} />
        )}
        </LazyChartSection>

        {/* </CHANGE> NEW TIER 1 CHARTS END HERE */}

        {/* Chart 15: Investment Race — Real Returns vs Inflation */}
        <LazyChartSection chartId="investment-race-chart" minHeight={760}>
        <div className="mb-12">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h2 className="text-2xl font-bold">
                Investment Race: Which Asset Beat Inflation? ({startDate}–{endDate})
              </h2>
              <p className="text-lg text-muted-foreground mt-2">
                $10,000 invested in 2000 — nominal growth across stocks, gold, housing, Bitcoin, bonds, and cash
              </p>
            </div>
            <Button
              onClick={() => takeScreenshot("investment-race-chart", "investment-race-vs-inflation")}
              disabled={screenshotting === "investment-race-chart"}
              variant="outline"
              size="sm"
            >
              <Camera className="w-4 h-4 mr-2" />
              {screenshotting === "investment-race-chart" ? "Capturing..." : "Screenshot"}
            </Button>
          </div>
          <Card id="investment-race-chart">
            <CardContent className="pt-6">
              <div className="h-64 sm:h-80 md:h-96 mb-6 overflow-hidden">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={filteredInvestmentRaceData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="year" />
                    <YAxis
                      tickFormatter={(v) => {
                        if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(1)}M`
                        if (v >= 1_000) return `$${(v / 1_000).toFixed(0)}k`
                        return `$${v}`
                      }}
                    />
                    <Tooltip
                      formatter={(value: any, name: string) => {
                        const numeric = toFiniteNumber(value)
                        if (numeric === null) return ["N/A", name]
                        if (numeric >= 1_000_000) return [`$${(numeric / 1_000_000).toFixed(2)}M`, name]
                        if (numeric >= 1_000) return [`$${(numeric / 1_000).toFixed(1)}k`, name]
                        return [`$${numeric}`, name]
                      }}
                    />
                    <Legend />
                    <Line type="monotone" dataKey="sp500" stroke="#22c55e" strokeWidth={2} name="S&P 500" dot={false} />
                    <Line type="monotone" dataKey="gold" stroke="#f59e0b" strokeWidth={2} name="Gold" dot={false} />
                    <Line type="monotone" dataKey="housing" stroke="#3b82f6" strokeWidth={2} name="US Housing" dot={false} />
                    <Line type="monotone" dataKey="bonds" stroke="#8b5cf6" strokeWidth={2} name="US Bonds" dot={false} />
                    <Line type="monotone" dataKey="cash" stroke="#6b7280" strokeWidth={2} strokeDasharray="4 4" name="Cash (Savings)" dot={false} />
                    <Line type="monotone" dataKey="inflation" stroke="#ef4444" strokeWidth={2} strokeDasharray="6 2" name="Inflation Baseline" dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
                <h4 className="font-semibold mb-2">What This Chart Shows:</h4>
                <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">
                  This chart tracks $10,000 invested in each asset class from 2000 through 2025. The red dashed line is
                  the inflation baseline — any asset below it has lost real purchasing power. Stocks (S&P 500) have
                  grown to approximately $74,000 — a 640% nominal return. Gold reached ~$87,000. US housing roughly
                  tripled. Cash savings (grey) barely outpaced inflation and have lost real value in every inflationary
                  period. Bitcoin data begins from 2010 and is excluded from this view to preserve scale — its returns
                  dwarf all other assets but with extreme volatility.
                </p>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm mt-4">
                  <div className="bg-white dark:bg-gray-700 p-3 rounded">
                    <div className="font-semibold text-green-600">S&P 500 (2000–2025)</div>
                    <div className="text-2xl font-bold">~$74,000</div>
                    <div className="text-xs text-gray-500">+640% nominal</div>
                  </div>
                  <div className="bg-white dark:bg-gray-700 p-3 rounded">
                    <div className="font-semibold text-amber-500">Gold (2000–2025)</div>
                    <div className="text-2xl font-bold">~$87,400</div>
                    <div className="text-xs text-gray-500">+774% nominal</div>
                  </div>
                  <div className="bg-white dark:bg-gray-700 p-3 rounded">
                    <div className="font-semibold text-blue-600">Housing (2000–2025)</div>
                    <div className="text-2xl font-bold">~$33,250</div>
                    <div className="text-xs text-gray-500">+233% nominal</div>
                  </div>
                  <div className="bg-white dark:bg-gray-700 p-3 rounded">
                    <div className="font-semibold text-purple-600">US Bonds (2000–2025)</div>
                    <div className="text-2xl font-bold">~$19,380</div>
                    <div className="text-xs text-gray-500">+94% nominal</div>
                  </div>
                  <div className="bg-white dark:bg-gray-700 p-3 rounded">
                    <div className="font-semibold text-gray-500">Cash Savings (2000–2025)</div>
                    <div className="text-2xl font-bold">~$14,950</div>
                    <div className="text-xs text-gray-500">+50% nominal, real loss</div>
                  </div>
                  <div className="bg-white dark:bg-gray-700 p-3 rounded">
                    <div className="font-semibold text-red-500">Inflation Baseline</div>
                    <div className="text-2xl font-bold">~$18,120</div>
                    <div className="text-xs text-gray-500">+81% — break-even point</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        </LazyChartSection>

        {/* Chart 16: Compound Interest — Nominal vs Real Growth */}
        <LazyChartSection chartId="compound-real-chart" minHeight={760}>
        <div className="mb-12">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h2 className="text-2xl font-bold">
                Compound Interest: Nominal vs Real Growth ({startDate}–{endDate})
              </h2>
              <p className="text-lg text-muted-foreground mt-2">
                How inflation silently erodes compounding returns — $10,000 at 7% annual interest since 1995
              </p>
            </div>
            <Button
              onClick={() => takeScreenshot("compound-real-chart", "compound-interest-real-vs-nominal")}
              disabled={screenshotting === "compound-real-chart"}
              variant="outline"
              size="sm"
            >
              <Camera className="w-4 h-4 mr-2" />
              {screenshotting === "compound-real-chart" ? "Capturing..." : "Screenshot"}
            </Button>
          </div>
          <Card id="compound-real-chart">
            <CardContent className="pt-6">
              <div className="h-64 sm:h-80 md:h-96 mb-6 overflow-hidden">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={filteredCompoundData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="year" />
                    <YAxis
                      tickFormatter={(v) => {
                        if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(1)}M`
                        if (v >= 1_000) return `$${(v / 1_000).toFixed(0)}k`
                        return `$${v}`
                      }}
                    />
                    <Tooltip
                      formatter={(value: any, name: string) => {
                        const numeric = toFiniteNumber(value)
                        return [`$${numeric === null ? "0" : numeric.toLocaleString()}`, name]
                      }}
                    />
                    <Legend />
                    <Area
                      type="monotone"
                      dataKey="contributions"
                      stackId="base"
                      stroke="#94a3b8"
                      fill="#cbd5e1"
                      fillOpacity={0.4}
                      name="Principal ($10,000)"
                    />
                    <Area
                      type="monotone"
                      dataKey="nominalValue"
                      stroke="#3b82f6"
                      fill="#93c5fd"
                      fillOpacity={0.4}
                      name="Nominal Value (7%/yr)"
                    />
                    <Line
                      type="monotone"
                      dataKey="realValue"
                      stroke="#22c55e"
                      strokeWidth={3}
                      dot={false}
                      name="Real Value (Inflation-Adjusted)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
                <h4 className="font-semibold mb-2">What This Chart Shows:</h4>
                <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">
                  $10,000 invested in 1995 at 7% annual interest grows to approximately $76,100 in nominal terms by
                  2025 — impressive on paper. But after adjusting for 30 years of average 2.8% inflation, the real
                  purchasing power of that $76,100 is closer to $32,800 in 1995 dollars. This is the "inflation tax"
                  on compounding: it doesn't stop your money growing, but it silently claims roughly 57% of your
                  apparent gain. The gap between the blue area (nominal) and the green line (real) is what inflation
                  takes from you.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm mt-4">
                  <div className="bg-white dark:bg-gray-700 p-3 rounded">
                    <div className="font-semibold text-blue-600">Nominal Value (2025)</div>
                    <div className="text-2xl font-bold">$76,100</div>
                    <div className="text-xs text-gray-500">30 years at 7%</div>
                  </div>
                  <div className="bg-white dark:bg-gray-700 p-3 rounded">
                    <div className="font-semibold text-green-600">Real Value (2025)</div>
                    <div className="text-2xl font-bold">$32,800</div>
                    <div className="text-xs text-gray-500">Inflation-adjusted (1995 dollars)</div>
                  </div>
                  <div className="bg-white dark:bg-gray-700 p-3 rounded">
                    <div className="font-semibold text-red-500">Inflation's Share</div>
                    <div className="text-2xl font-bold">57%</div>
                    <div className="text-xs text-gray-500">Of apparent gains lost to inflation</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        </LazyChartSection>

        {/* Chart 17: Car Price Inflation vs General CPI */}
        <LazyChartSection chartId="car-inflation-chart" minHeight={760}>
        <div className="mb-12">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h2 className="text-2xl font-bold">
                Car Price Inflation vs General CPI ({startDate}–{endDate})
              </h2>
              <p className="text-lg text-muted-foreground mt-2">
                New and used vehicle prices vs general inflation — index 1995 = 100 (BLS data)
              </p>
            </div>
            <Button
              onClick={() => takeScreenshot("car-inflation-chart", "car-price-inflation-vs-cpi")}
              disabled={screenshotting === "car-inflation-chart"}
              variant="outline"
              size="sm"
            >
              <Camera className="w-4 h-4 mr-2" />
              {screenshotting === "car-inflation-chart" ? "Capturing..." : "Screenshot"}
            </Button>
          </div>
          <Card id="car-inflation-chart">
            <CardContent className="pt-6">
              <div className="h-64 sm:h-80 md:h-96 mb-6 overflow-hidden">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={filteredCarData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="year" />
                    <YAxis domain={[90, 260]} tickFormatter={(v) => `${v}`} />
                    <Tooltip formatter={(value: any, name: string) => [`${formatFixed(value, 1)}`, name]} />
                    <Legend />
                    <Area
                      type="monotone"
                      dataKey="usedCarCPI"
                      stroke="#f97316"
                      fill="#fed7aa"
                      fillOpacity={0.4}
                      name="Used Car Price Index"
                    />
                    <Line
                      type="monotone"
                      dataKey="newCarCPI"
                      stroke="#3b82f6"
                      strokeWidth={2.5}
                      name="New Car Price Index"
                      dot={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="generalCPI"
                      stroke="#ef4444"
                      strokeWidth={2.5}
                      strokeDasharray="5 3"
                      name="General CPI"
                      dot={false}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
              <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
                <h4 className="font-semibold mb-2">What This Chart Shows:</h4>
                <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">
                  New car prices (blue) largely kept pace with general inflation from 1995 to 2019 — manufacturers
                  offset rising costs with efficiency gains and globalised supply chains, keeping real prices nearly
                  flat for 25 years. Then Covid-19 hit. Supply chain disruptions, semiconductor shortages, and
                  surging demand caused new car prices to jump 44% in just two years (2020–2022). Used car prices
                  (orange) were even more dramatic — nearly tripling during the 2021 peak. Both have partially
                  corrected since, but remain well above their pre-pandemic trend. The dashed red line is general
                  CPI for comparison.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm mt-4">
                  <div className="bg-white dark:bg-gray-700 p-3 rounded">
                    <div className="font-semibold text-blue-600">New Cars (1995–2025)</div>
                    <div className="text-2xl font-bold">+43.8%</div>
                    <div className="text-xs text-gray-500">vs +97.2% general inflation</div>
                  </div>
                  <div className="bg-white dark:bg-gray-700 p-3 rounded">
                    <div className="font-semibold text-orange-500">Used Cars (1995–2025)</div>
                    <div className="text-2xl font-bold">+92.1%</div>
                    <div className="text-xs text-gray-500">Peaked +143% in 2022</div>
                  </div>
                  <div className="bg-white dark:bg-gray-700 p-3 rounded">
                    <div className="font-semibold text-red-500">Covid Spike (2020–2022)</div>
                    <div className="text-2xl font-bold">+44% new</div>
                    <div className="text-xs text-gray-500">+112% used in 2 years</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        </LazyChartSection>

        {/* Chart 18: Hidden Inflation — Shrinkflation, Skimpflation & Sneakflation */}
        <LazyChartSection chartId="hidden-inflation-chart" minHeight={760}>
        <div className="mb-12">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h2 className="text-2xl font-bold">
                Hidden Inflation: What Official CPI Misses (2019–2025)
              </h2>
              <p className="text-lg text-muted-foreground mt-2">
                Effective price-per-unit increases from shrinkflation vs official food CPI across product categories
              </p>
            </div>
            <Button
              onClick={() => takeScreenshot("hidden-inflation-chart", "hidden-inflation-shrinkflation")}
              disabled={screenshotting === "hidden-inflation-chart"}
              variant="outline"
              size="sm"
            >
              <Camera className="w-4 h-4 mr-2" />
              {screenshotting === "hidden-inflation-chart" ? "Capturing..." : "Screenshot"}
            </Button>
          </div>
          <Card id="hidden-inflation-chart">
            <CardContent className="pt-6">
              <div className="h-64 sm:h-80 md:h-96 mb-6 overflow-hidden">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={hiddenInflationData} layout="vertical" margin={{ left: 20, right: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" tickFormatter={(v) => `${v}%`} domain={[0, 80]} />
                    <YAxis type="category" dataKey="category" width={120} tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(value: any, name: string) => [`${formatFixed(value, 1)}%`, name]} />
                    <Legend />
                    <Bar dataKey="officialCPI" fill="#3b82f6" name="Official Food CPI Increase" radius={[0, 4, 4, 0]} />
                    <Bar dataKey="effectiveIncrease" fill="#ef4444" name="Effective Price-per-Unit Increase" radius={[0, 4, 4, 0]} />
                    <Bar dataKey="gap" fill="#f97316" name="Hidden Inflation Gap" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
                <h4 className="font-semibold mb-2">What This Chart Shows:</h4>
                <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">
                  Official food CPI (blue) measures the change in shelf price per unit. But when a cereal box shrinks
                  from 500g to 380g while the price stays flat, the cost-per-gram has jumped 32% — invisible to
                  standard CPI. This chart shows, for eight common product categories, the gap between what official
                  inflation figures say and what consumers are actually paying per unit. On average, the effective
                  price-per-unit increase across these categories is approximately 57% from 2019 to 2025 — compared
                  to an official food CPI of around 31% over the same period. That 26-percentage-point gap is the
                  hidden inflation consumers pay but governments don't officially count.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm mt-4">
                  <div className="bg-white dark:bg-gray-700 p-3 rounded">
                    <div className="font-semibold text-blue-600">Avg Official Food CPI Rise</div>
                    <div className="text-2xl font-bold">~31%</div>
                    <div className="text-xs text-gray-500">2019–2025 (BLS)</div>
                  </div>
                  <div className="bg-white dark:bg-gray-700 p-3 rounded">
                    <div className="font-semibold text-red-500">Avg Effective Price-per-Unit</div>
                    <div className="text-2xl font-bold">~57%</div>
                    <div className="text-xs text-gray-500">Including package size reductions</div>
                  </div>
                  <div className="bg-white dark:bg-gray-700 p-3 rounded">
                    <div className="font-semibold text-orange-500">Hidden Inflation Gap</div>
                    <div className="text-2xl font-bold">~26pp</div>
                    <div className="text-xs text-gray-500">What CPI doesn't capture</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        </LazyChartSection>

        <LazyChartSection chartId="spending-category-chart" minHeight={760}>
          <SpendingCategoryChart startDate={startDate} endDate={endDate} />
        </LazyChartSection>

        <LazyChartSection chartId="food-vs-general-chart" minHeight={760}>
          <FoodVsGeneralChart startDate={startDate} endDate={endDate} />
        </LazyChartSection>

        <LazyChartSection chartId="housing-affordability-chart" minHeight={760}>
          <HousingAffordabilityChart startDate={startDate} endDate={endDate} />
        </LazyChartSection>

        <LazyChartSection chartId="core-headline-chart" minHeight={760}>
          <CoreHeadlineChart startDate={startDate} endDate={endDate} />
        </LazyChartSection>

        <LazyChartSection chartId="interest-vs-inflation-chart" minHeight={760}>
          <InterestVsInflationChart startDate={startDate} endDate={endDate} />
        </LazyChartSection>

        <LazyChartSection chartId="uk-inflation-measures-chart" minHeight={760}>
          <UkInflationMeasuresChart startDate={startDate} endDate={endDate} />
        </LazyChartSection>

        <LazyChartSection chartId="subscription-inflation-chart" minHeight={760}>
          <SubscriptionInflationChart startDate={startDate} endDate={endDate} />
        </LazyChartSection>

        {chartsEssay && (
          <section className="mt-20 mb-16 max-w-4xl mx-auto px-4">
            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-8">
              <MarkdownRenderer content={chartsEssay} className="text-gray-700 dark:text-gray-300" />
            </div>
          </section>
        )}

        <section className="mt-20 mb-16 max-w-4xl mx-auto px-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-8">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Methodology & Data Sources</h2>

            <div className="space-y-8">
              {/* Introduction */}
              <div>
                <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
                  Our inflation charts and analytics are built on a foundation of rigorous data collection, statistical
                  analysis, and transparent methodology. We source data exclusively from official government statistical
                  agencies and central banks, ensuring the highest level of accuracy and reliability. This comprehensive
                  approach allows us to present inflation trends spanning over a century of economic history across
                  eight major world currencies.
                </p>
                <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                  Understanding inflation requires more than just raw numbers—it demands context, historical
                  perspective, and careful interpretation. Our methodology section explains how we collect, process, and
                  present this data to provide meaningful insights into purchasing power erosion, currency stability,
                  and long-term economic trends.
                </p>
              </div>

              {/* Data Sources */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">Data Sources</h3>
                <div className="text-gray-700 dark:text-gray-300 space-y-2 leading-relaxed">
                  <p>
                    <strong>US Inflation Data:</strong> Bureau of Labor Statistics (BLS) Consumer Price Index (CPI-U),
                    covering 1913-2025. The CPI-U represents all urban consumers and accounts for approximately 93% of
                    the US population. We use the seasonally adjusted series to eliminate regular seasonal variations
                    and provide clearer trend analysis.
                  </p>
                  <p>
                    <strong>International Data:</strong> OECD Economic Outlook, IMF World Economic Outlook, and national
                    statistical offices including Statistics Canada, Australian Bureau of Statistics, UK Office for
                    National Statistics, Eurostat, Swiss Federal Statistical Office, Statistics Bureau of Japan, and
                    Statistics New Zealand. Each source provides harmonized data that allows for meaningful
                    cross-country comparisons.
                  </p>
                  <p>
                    <strong>Healthcare Inflation:</strong> BLS Medical Care CPI component, tracking healthcare-specific
                    price changes including hospital services, physician services, prescription drugs, and health
                    insurance. This specialized index reveals how healthcare costs have consistently outpaced general
                    inflation, a critical concern for retirement planning and long-term financial security.
                  </p>
                  <p>
                    <strong>Real Estate Data:</strong> Federal Housing Finance Agency (FHFA) House Price Index, which
                    measures changes in single-family home prices across the United States. This index is particularly
                    valuable for understanding how housing costs—typically the largest household expense—have evolved
                    relative to general inflation.
                  </p>
                  <p>
                    <strong>Wage Data:</strong> BLS Average Hourly Earnings for production and nonsupervisory employees,
                    representing approximately 80% of the private sector workforce. This data helps illustrate whether
                    wage growth has kept pace with inflation, a key indicator of living standards and economic
                    well-being.
                  </p>
                  <p>
                    <strong>Cost of Living Measures:</strong> Personal Consumption Expenditures (PCE) and Core PCE from
                    the Bureau of Economic Analysis. The Federal Reserve prefers PCE over CPI because it better reflects
                    actual consumer spending patterns and accounts for substitution effects when prices change.
                  </p>
                </div>
              </div>

              {/* Calculation Methods */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">Calculation Methods</h3>
                <div className="text-gray-700 dark:text-gray-300 space-y-2">
                  <p>
                    <strong>Inflation Rates:</strong> Year-over-year percentage change in CPI, calculated as
                    ((CPI_current - CPI_previous) / CPI_previous) × 100
                  </p>
                  <p>
                    <strong>Purchasing Power:</strong> Inverse relationship to cumulative inflation, showing how $1 from
                    the base year compares to current dollars
                  </p>
                  <p>
                    <strong>Rolling Averages:</strong> 5-year and 10-year moving averages to smooth short-term
                    volatility and highlight long-term trends
                  </p>
                  <p>
                    <strong>Correlation Analysis:</strong> Pearson correlation coefficients calculated over overlapping
                    time periods for currency pairs
                  </p>
                  <p>
                    <strong>Regional Indexing:</strong> All regional data normalized to base year 1996 = 100 for direct
                    comparison across different currencies
                  </p>
                </div>
              </div>

              {/* Statistical Approaches */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">Statistical Approaches</h3>
                <div className="text-gray-700 dark:text-gray-300 space-y-2">
                  <p>
                    <strong>Data Smoothing:</strong> Outliers beyond 3 standard deviations are flagged but retained to
                    preserve historical accuracy
                  </p>
                  <p>
                    <strong>Missing Data:</strong> Linear interpolation used for gaps shorter than 12 months; longer
                    gaps clearly marked
                  </p>
                  <p>
                    <strong>Seasonal Adjustment:</strong> All data uses seasonally adjusted figures where available from
                    source agencies
                  </p>
                  <p>
                    <strong>Currency Weighting:</strong> Regional averages weighted by GDP (PPP) to reflect economic
                    significance
                  </p>
                </div>
              </div>

              {/* Limitations */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">Limitations & Assumptions</h3>
                <div className="text-gray-700 dark:text-gray-300 space-y-2">
                  <p>
                    <strong>Historical Comparability:</strong> CPI methodology has evolved over time; pre-1980 data may
                    not be directly comparable to modern calculations
                  </p>
                  <p>
                    <strong>Geographic Coverage:</strong> International data availability varies by country and time
                    period; some series begin later than others
                  </p>
                  <p>
                    <strong>Base Year Effects:</strong> Choice of base year (1996 for regional comparisons) can
                    influence visual interpretation of trends
                  </p>
                  <p>
                    <strong>Real-Time Updates:</strong> Data reflects most recent official releases; preliminary figures
                    subject to revision
                  </p>
                  <p>
                    <strong>Purchasing Power Calculations:</strong> Assume uniform price changes across all goods and
                    services, which may not reflect individual spending patterns
                  </p>
                </div>
              </div>

              {/* Update Frequency */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">Update Frequency</h3>
                <div className="text-gray-700 dark:text-gray-300">
                  <p>
                    Charts are updated monthly following the release of new CPI data, typically around the 15th of each
                    month. Historical data is periodically reviewed and updated when source agencies publish revisions.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-20 mb-16 max-w-4xl mx-auto px-4">
          <FAQ category="charts" />
        </section>

        {/* Footer */}
        <footer className="mt-20 bg-slate-900 text-white rounded-lg overflow-hidden">
          <div className="max-w-6xl mx-auto">
            <div className="grid md:grid-cols-3 gap-8 p-8">
              {/* About Section */}
              <div>
                <h3 className="text-xl font-bold mb-4">Charts & Analytics</h3>
                <p className="text-slate-300 text-sm leading-relaxed">
                  Interactive inflation charts across 8 currencies from 1913-2025. Visualize purchasing power erosion
                  and currency stability trends.
                </p>
              </div>

              {/* Data Sources */}
              <div>
                <h3 className="text-lg font-semibold mb-4">Data Sources</h3>
                <ul className="space-y-2 text-sm text-slate-300">
                  <li>• US Bureau of Labor Statistics</li>
                  <li>• UK Office for National Statistics</li>
                  <li>• Eurostat</li>
                  <li>• Statistics Canada</li>
                  <li>• Australian Bureau of Statistics</li>
                  <li>• Swiss Federal Statistical Office</li>
                  <li>• Statistics Bureau of Japan</li>
                  <li>• Statistics New Zealand</li>
                </ul>
              </div>

              {/* Quick Links */}
              <div>
                <h3 className="text-lg font-semibold mb-4">Quick Links</h3>
                <ul className="space-y-2 text-sm">
                  {[
                    { href: "/",                                                   label: "Home - Inflation Calculator"       },
                    { href: "/mortgage-calculator",                                label: "Mortgage Calculator"               },
                    { href: "/home-affordability-calculator/inflation-adjusted",   label: "Home Affordability Calculator"     },
                    { href: "/deflation-calculator",                               label: "Deflation Calculator"              },
                    { href: "/shrinkflation-calculator",                           label: "Shrinkflation Calculator"          },
                    { href: "/energy-inflation-calculator",                        label: "Energy Inflation Calculator"       },
                    { href: "/skimpflation-calculator",                            label: "Skimpflation Calculator"           },
                    { href: "/sneakflation-calculator",                            label: "Sneakflation Calculator"           },
                    { href: "/subscription-inflation-calculator",                  label: "Subscription Inflation Calculator" },
                    { href: "/charts",                                             label: "Charts & Analytics"                },
                    { href: "/investment-race-calculator",                         label: "Investment Race Calculator"        },
                    { href: "/global-compound-interest",                           label: "Compound Interest Calculator"      },
                    { href: "/global-net-worth-calculator",                        label: "Global Net Worth Calculator"       },
                    { href: "/ppp-calculator",                                     label: "PPP Calculator"                    },
                    { href: "/auto-loan-calculator",                               label: "Auto Loan Calculator"              },
                    { href: "/salary-calculator",                                  label: "Salary Calculator"                 },
                    { href: "/retirement-calculator",                              label: "Retirement Calculator"             },
                    { href: "/student-loan-calculator",                            label: "Student Loan Calculator"           },
                    { href: "/budget-calculator",                                  label: "Budget Calculator"                 },
                    { href: "/emergency-fund-calculator",                          label: "Emergency Fund Calculator"         },
                    { href: "/roi-calculator",                                     label: "ROI Calculator"                    },
                    { href: "/insurance-inflation-calculator",                     label: "Insurance Inflation Calculator"    },
                    { href: "/legacy-planner",                                     label: "Legacy Planner"                    },
                    { href: "/education-inflation-calculator",                     label: "Education Inflation Calculator"    },
                    { href: "/salary-calculator/regional-cost-of-living",          label: "Regional Cost of Living"           },
                    { href: "/dateflation-calculator",                             label: "Dateflation Calculator"            },
                    { href: "/about",                                              label: "About Us"                          },
                    { href: "/privacy",                                            label: "Privacy Policy"                    },
                    { href: "/terms",                                              label: "Terms of Service"                  },
                  ].map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className="text-slate-300 hover:text-white transition-colors">
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Copyright */}
            <div className="border-t border-slate-800 px-8 py-6 text-center">
              <p className="text-sm text-slate-400">
                All charts are based on official government data sources. Charts are screenshot-ready and shareable.
              </p>
              <p className="text-xs text-slate-500 mt-2">
                {CPI_CODES.map((code) => dataThroughLine(code)).join(" ")}
                {/* </CHANGE> */}
              </p>
            </div>
          </div>
        </footer>
        {/* </CHANGE> */}
      </div>
    </div>
  )
}
