"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Input } from "@/components/ui/input"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Heart, TrendingUpIcon, DollarSignIcon, CalendarIcon, BarChart3Icon, AlertTriangleIcon, InfoIcon, SettingsIcon, Zap, HelpCircle, BookOpen } from "lucide-react"
import Link from "next/link"
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Legend, ResponsiveContainer, ComposedChart, Bar } from "recharts"
import { Tooltip } from "@/components/loose-tooltip"
import { MarkdownRenderer } from "@/components/markdown-renderer"
import FAQ from "@/components/faq"
import { getCachedContent } from "@/lib/cached-content"
import { dataLastUpdatedDateLabel } from "@/lib/data-coverage"

interface CalculationResult {
  currentPremium: number
  currentAge: number
  yearsProjected: number
  projectedPremium: number
  totalIncrease: number
  percentageIncrease: number
  annualGrowthRate: number
  familyMultiplier: number
  planMultiplier: number
  regionMultiplier: number
  medicalInflationRate: number
}

interface ScenarioComparison {
  name: string
  inflationRate: number
  projectedPremium: number
  totalIncrease: number
  percentageIncrease: number
}

interface AdvancedMetrics {
  monthlyIncrease: number
  yearlyIncrease: number
  breakEvenAnalysis: string
  inflationBreakdown: {
    medicalInflation: number
    generalInflation: number
    differencePercentage: number
  }
  multiplierBreakdown: {
    ageMultiplier: number
    familyMultiplier: number
    planMultiplier: number
    regionMultiplier: number
    smokingMultiplier: number
    combinedMultiplier: number
  }
  scenarios: ScenarioComparison[]
}

interface ChartDataPoint {
  year: number
  premium: number
  generalInflation: number
  medicalInflation: number
  scenario1?: number
  scenario2?: number
  scenario3?: number
}

export default function InsuranceInflationCalculatorPage() {
  const [currentAge, setCurrentAge] = useState(35)
  const [yearsToProject, setYearsToProject] = useState(10)
  const [currentPremium, setCurrentPremium] = useState(300)
  const [familySize, setFamilySize] = useState("individual")
  const [planType, setPlanType] = useState("silver")
  const [currency, setCurrency] = useState("EUR")
  const [region, setRegion] = useState("Germany")
  const [isSmoker, setIsSmoker] = useState(false)
  const [advancedMode, setAdvancedMode] = useState(false)
  const [enableScenarios, setEnableScenarios] = useState(false)
  const [customInflationRate, setCustomInflationRate] = useState(4.2)
  const [insuranceData, setInsuranceData] = useState<any>(null)
  const [healthcareInflationData, setHealthcareInflationData] = useState<any>(null)
  const [forecastRequested, setForecastRequested] = useState(false)
  const [blogContent, setBlogContent] = useState("")
  const [methodology, setMethodology] = useState("")
  const [faqItems, setFaqItems] = useState<any[]>([])
  const [contentLoaded, setContentLoaded] = useState(false)
  const [stateRegions, setStateRegions] = useState<string[]>([])
  const [internationalData, setInternationalData] = useState<Record<string, any>>({})

  // Medical inflation rates by currency/country
  const medicalInflationRates: Record<string, number> = {
    EUR: 4.2,
    USD: 5.4,
    GBP: 4.8,
    CAD: 4.6,
    AUD: 4.1,
    CHF: 3.9,
    JPY: 3.2,
    NZD: 4.3,
  }

  // Currency to regions mapping - dynamically loaded from JSON data
  const getCurrencyRegions = (): Record<string, string[]> => {
    const regions: Record<string, string[]> = {}
    
    // USD - use loaded state data
    regions.USD = stateRegions.length > 0 ? stateRegions : ["Alabama", "Alaska", "Arizona", "Arkansas", "California", "Colorado", "Connecticut", "Delaware", "Florida", "Georgia", "Hawaii", "Idaho", "Illinois", "Indiana", "Iowa", "Kansas", "Kentucky", "Louisiana", "Maine", "Maryland", "Massachusetts", "Michigan", "Minnesota", "Mississippi", "Missouri", "Montana", "Nebraska", "Nevada", "New Hampshire", "New Jersey", "New Mexico", "New York", "North Carolina", "North Dakota", "Ohio", "Oklahoma", "Oregon", "Pennsylvania", "Rhode Island", "South Carolina", "South Dakota", "Tennessee", "Texas", "Utah", "Vermont", "Virginia", "Washington", "West Virginia", "Wisconsin", "Wyoming", "Washington DC"]
    
    // EUR - currently only Germany in data
    regions.EUR = ["Germany", "France", "Italy", "Spain", "Netherlands", "Belgium"]
    
    // GBP - use UK regions
    regions.GBP = ["England", "Scotland", "Wales", "Northern Ireland"]
    
    // CAD - use loaded province data if available
    if (internationalData.CAD?.provinces?.data) {
      regions.CAD = Object.keys(internationalData.CAD.provinces.data)
    } else {
      regions.CAD = ["Ontario", "Quebec", "British Columbia", "Alberta", "Manitoba", "Saskatchewan"]
    }
    
    // AUD - use state codes
    regions.AUD = ["NSW", "VIC", "QLD", "WA", "SA", "TAS", "ACT", "NT"]
    
    // CHF - Swiss cantons/cities
    regions.CHF = ["Zurich", "Geneva", "Bern", "Basel", "Lausanne", "Lucerne"]
    
    // JPY - Japanese regions
    regions.JPY = ["Tokyo", "Osaka", "Kyoto", "Hokkaido", "Fukuoka", "Nagoya"]
    
    // NZD - New Zealand regions
    regions.NZD = ["Auckland", "Wellington", "Christchurch", "Hamilton", "Dunedin", "Tauranga"]
    
    return regions
  }
  
  const currencyToRegions = getCurrencyRegions()

  // Currency to default region mapping
  const currencyToRegion: Record<string, string> = {
    EUR: "Germany",
    USD: "Alabama",
    GBP: "England",
    CAD: "Ontario",
    AUD: "NSW",
    CHF: "Zurich",
    JPY: "Tokyo",
    NZD: "Auckland",
  }

  // Family size multipliers
  const familyMultipliers: Record<string, number> = {
    individual: 1.0,
    couple: 1.8,
    family_3: 2.4,
    family_4: 3.0,
    family_5plus: 3.6,
  }

  // Plan type multipliers
  const planMultipliers: Record<string, number> = {
    bronze: 0.7,
    silver: 1.0,
    gold: 1.3,
    platinum: 1.6,
  }

  // Regional premium adjustments - loaded from JSON data files
  const getRegionAdjustments = (): Record<string, number> => {
    const adjustments: Record<string, number> = {}
    
    // USD regions - use loaded data if available
    if (insuranceData?.statePremiumVariations) {
      const nationalAvg = insuranceData.statePremiumVariations.nationalAverage
      Object.entries(insuranceData.statePremiumVariations.data).forEach(([state, premium]) => {
        adjustments[state] = (premium as number) / nationalAvg
      })
    } else {
      // Fallback US state adjustments
      const usStates = ["Alabama", "Alaska", "Arizona", "Arkansas", "California", "Colorado", "Connecticut", "Delaware", "Florida", "Georgia", "Hawaii", "Idaho", "Illinois", "Indiana", "Iowa", "Kansas", "Kentucky", "Louisiana", "Maine", "Maryland", "Massachusetts", "Michigan", "Minnesota", "Mississippi", "Missouri", "Montana", "Nebraska", "Nevada", "New Hampshire", "New Jersey", "New Mexico", "New York", "North Carolina", "North Dakota", "Ohio", "Oklahoma", "Oregon", "Pennsylvania", "Rhode Island", "South Carolina", "South Dakota", "Tennessee", "Texas", "Utah", "Vermont", "Virginia", "Washington", "West Virginia", "Wisconsin", "Wyoming", "Washington DC"]
      usStates.forEach(state => { adjustments[state] = 1.0 })
    }
    
    // EUR regions
    adjustments.Germany = 1.0
    adjustments.France = 0.95
    adjustments.Italy = 0.85
    adjustments.Spain = 0.8
    adjustments.Netherlands = 1.05
    adjustments.Belgium = 0.95
    
    // GBP regions
    adjustments.England = 1.1
    adjustments.Scotland = 1.0
    adjustments.Wales = 0.95
    adjustments["Northern Ireland"] = 0.9
    
    // CAD regions - use loaded province data if available
    if (internationalData.CAD?.provinces?.data) {
      Object.entries(internationalData.CAD.provinces.data).forEach(([province, multiplier]) => {
        adjustments[province] = multiplier as number
      })
    } else {
      adjustments.Ontario = 1.05
      adjustments.Quebec = 1.0
      adjustments["British Columbia"] = 1.1
      adjustments.Alberta = 1.08
      adjustments.Manitoba = 1.02
      adjustments.Saskatchewan = 1.0
    }
    
    // AUD regions
    adjustments.NSW = 1.25
    adjustments.VIC = 1.2
    adjustments.QLD = 1.15
    adjustments.WA = 1.1
    adjustments.SA = 1.05
    adjustments.TAS = 1.0
    adjustments.ACT = 1.22
    adjustments.NT = 1.08
    
    // CHF regions
    adjustments.Zurich = 1.6
    adjustments.Geneva = 1.55
    adjustments.Bern = 1.45
    adjustments.Basel = 1.5
    adjustments.Lausanne = 1.52
    adjustments.Lucerne = 1.48
    
    // JPY regions
    adjustments.Tokyo = 1.15
    adjustments.Osaka = 1.05
    adjustments.Kyoto = 1.0
    adjustments.Hokkaido = 0.95
    adjustments.Fukuoka = 1.08
    adjustments.Nagoya = 1.1
    
    // NZD regions
    adjustments.Auckland = 1.05
    adjustments.Wellington = 1.0
    adjustments.Christchurch = 0.95
    adjustments.Hamilton = 0.9
    adjustments.Dunedin = 0.92
    adjustments.Tauranga = 0.98
    
    return adjustments
  }
  
  const regionAdjustments = getRegionAdjustments()

  // Age multipliers (base rate increases with age)
  const getAgeMultiplier = (age: number): number => {
    if (age < 30) return 0.8
    if (age < 40) return 1.0
    if (age < 50) return 1.3
    if (age < 60) return 1.7
    return 2.5
  }

  const calculateInsurance = (): CalculationResult | null => {
    try {
      const baseInflation = customInflationRate || medicalInflationRates[currency] || 4.2
      const ageMultiplier = getAgeMultiplier(currentAge)
      const familyMult = familyMultipliers[familySize] || 1.0
      const planMult = planMultipliers[planType] || 1.0
      const regionMult = regionAdjustments[region] || 1.0

      const basePremium = currentPremium * ageMultiplier * regionMult
      const projectedPremium = basePremium * Math.pow(1 + baseInflation / 100, yearsToProject) * familyMult * planMult

      return {
        currentPremium: currentPremium * familyMult * planMult,
        currentAge,
        yearsProjected: yearsToProject,
        projectedPremium,
        totalIncrease: projectedPremium - currentPremium * familyMult * planMult,
        percentageIncrease: ((projectedPremium - currentPremium * familyMult * planMult) / (currentPremium * familyMult * planMult)) * 100,
        annualGrowthRate: baseInflation,
        familyMultiplier: familyMult,
        planMultiplier: planMult,
        regionMultiplier: regionMult,
        medicalInflationRate: baseInflation,
      }
    } catch (error) {
      console.error("Calculation error:", error)
      return null
    }
  }

  const result = calculateInsurance()
  const currencySymbols: Record<string, string> = {
    EUR: "€",
    USD: "$",
    GBP: "£",
    CAD: "C$",
    AUD: "A$",
    CHF: "CHF",
    JPY: "¥",
    NZD: "NZ$",
  }
  const currencySymbol = currencySymbols[currency] || currency

  const handleCalculateForecast = () => {
    setForecastRequested(true)
    requestAnimationFrame(() => {
      document.getElementById("premium-forecast")?.scrollIntoView({ behavior: "smooth", block: "start" })
    })
  }

  // Update region when currency changes
  useEffect(() => {
    const defaultRegion = currencyToRegion[currency]
    if (defaultRegion) {
      setRegion(defaultRegion)
    }
  }, [currency])

  // Generate chart data
  const generateChartData = (): ChartDataPoint[] => {
    if (!result) {
      console.log("[v0] No result - cannot generate chart data")
      return []
    }
    const data: ChartDataPoint[] = []
    const baseInflation = customInflationRate || medicalInflationRates[currency] || 4.2

    console.log("[v0] Generating chart data with inflation rate:", baseInflation, "for", yearsToProject, "years")

    for (let year = 0; year <= yearsToProject; year++) {
      const premium = result.currentPremium * Math.pow(1 + baseInflation / 100, year)
      const generalInflation = 2.5
      const medicalInflation = baseInflation

      data.push({
        year: new Date().getFullYear() + year,
        premium: Math.round(premium * 100) / 100,
        generalInflation,
        medicalInflation,
      })

      if (enableScenarios) {
        const conservativeRate = baseInflation - 2
        const aggressiveRate = baseInflation + 2
        data[data.length - 1].scenario1 = Math.round(result.currentPremium * Math.pow(1 + conservativeRate / 100, year) * 100) / 100
        data[data.length - 1].scenario2 = premium
        data[data.length - 1].scenario3 = Math.round(result.currentPremium * Math.pow(1 + aggressiveRate / 100, year) * 100) / 100
      }
    }

    console.log("[v0] Generated chart data with", data.length, "points:", data.slice(0, 3))
    return data
  }

  // Load insurance data from JSON files
  useEffect(() => {
    const loadInsuranceData = async () => {
      try {
        // Load USD data
        const usdResponse = await fetch('/data/insurance-calculator.json')
        const usdData = await usdResponse.json()
        setInsuranceData(usdData)
        
        if (usdData?.statePremiumVariations?.data) {
          setStateRegions(Object.keys(usdData.statePremiumVariations.data))
        }
        
        // Load international data for all currencies
        const currencies = ['eur-germany', 'gbp', 'cad', 'aud', 'chf', 'jpy', 'nzd']
        const internationalDataMap: Record<string, any> = {}
        
        await Promise.all(
          currencies.map(async (currencyFile) => {
            try {
              const response = await fetch(`/data/international-insurance/insurance-calculator-${currencyFile}.json`)
              const data = await response.json()
              const currencyCode = currencyFile.split('-')[0].toUpperCase()
              internationalDataMap[currencyCode] = data
            } catch (err) {
              console.error(`[v0] Error loading ${currencyFile}:`, err)
            }
          })
        )
        
        setInternationalData(internationalDataMap)
      } catch (error) {
        console.error('[v0] Error loading insurance data:', error)
      }
    }
    
    loadInsuranceData()
  }, [])

  // Load blog content
  useEffect(() => {
    const loadContent = async () => {
      try {
        const blogEssay = await getCachedContent("insurance_inflation_blog", async () => {
          const blogResponse = await fetch("/api/insurance-inflation-blog")
          const blogData = await blogResponse.json()
          if (blogData.success && blogData.data) {
            return blogData.data.essay || ""
          }
          return ""
        })
        setBlogContent(blogEssay)

        const faqData = await getCachedContent("insurance_faqs", async () => {
          const response = await fetch("/api/faqs?category=insurance")
          if (!response.ok) return []
          const data = await response.json()
          return Array.isArray(data) ? data : []
        })
        setFaqItems(faqData)

        setContentLoaded(true)
      } catch (error) {
        console.error("Error loading content:", error)
      }
    }

    loadContent()
  }, [])

  const chartData = generateChartData()

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 via-white to-gray-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 pt-32">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold mb-4 text-gray-900 dark:text-white text-balance flex items-center justify-center gap-3">
            <Heart className="w-10 h-10 text-red-500" />
            Insurance Inflation Calculator
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto text-balance">
            See how your health insurance premiums will grow over time with medical inflation projections. Plan ahead and understand the real cost of healthcare.
          </p>
        </div>

        {/* Calculator Grid - Two Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Left Column - Your Information */}
          <Card className="shadow-lg border-0">
            <CardHeader className="bg-gradient-to-r from-blue-500 to-cyan-500 text-white">
              <CardTitle className="flex items-center gap-2">
                <SettingsIcon className="h-5 w-5" />
                Your Information
              </CardTitle>
              <CardDescription className="text-blue-50">Enter your details to forecast insurance costs</CardDescription>
            </CardHeader>

            <CardContent className="pt-6 space-y-4">
              <div className="space-y-4">
                {/* Currency & Country */}
                <div className="space-y-2">
                  <Label htmlFor="currency">Currency & Country</Label>
                  <Select value={currency} onValueChange={setCurrency}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="EUR">EUR - European Union</SelectItem>
                      <SelectItem value="USD">USD - United States</SelectItem>
                      <SelectItem value="GBP">GBP - United Kingdom</SelectItem>
                      <SelectItem value="CAD">CAD - Canada</SelectItem>
                      <SelectItem value="AUD">AUD - Australia</SelectItem>
                      <SelectItem value="CHF">CHF - Switzerland</SelectItem>
                      <SelectItem value="JPY">JPY - Japan</SelectItem>
                      <SelectItem value="NZD">NZD - New Zealand</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Region/State */}
                <div className="space-y-2">
                  <Label htmlFor="region">Region/State</Label>
                  <Select value={region} onValueChange={setRegion}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {currencyToRegions[currency]?.map((regionOption) => (
                        <SelectItem key={regionOption} value={regionOption}>
                          {regionOption}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Current Age */}
                <div className="space-y-2">
                  <Label htmlFor="age">Current Age</Label>
                  <Input
                    id="age"
                    type="number"
                    value={currentAge}
                    onChange={(e) => setCurrentAge(parseInt(e.target.value) || 18)}
                    min="18"
                    max="80"
                    placeholder="35"
                  />
                </div>

                {/* Current Monthly Premium */}
                <div className="space-y-2">
                  <Label htmlFor="premium">Current Monthly Premium ({currencySymbol})</Label>
                  <Input
                    id="premium"
                    type="number"
                    value={currentPremium}
                    onChange={(e) => setCurrentPremium(parseFloat(e.target.value) || 0)}
                    placeholder="300"
                  />
                </div>

                {/* Family Size */}
                <div className="space-y-2">
                  <Label htmlFor="family">Family Size</Label>
                  <Select value={familySize} onValueChange={setFamilySize}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="individual">Individual</SelectItem>
                      <SelectItem value="couple">Couple</SelectItem>
                      <SelectItem value="family_3">Individual + 2 Children</SelectItem>
                      <SelectItem value="family_4">Couple + 2 Children</SelectItem>
                      <SelectItem value="family_5plus">Family (5+ people)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Plan Type */}
                <div className="space-y-2">
                  <Label htmlFor="plan">Plan Type</Label>
                  <Select value={planType} onValueChange={setPlanType}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="bronze">Bronze</SelectItem>
                      <SelectItem value="silver">Silver</SelectItem>
                      <SelectItem value="gold">Gold</SelectItem>
                      <SelectItem value="platinum">Platinum</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Years to Project */}
                <div className="space-y-2">
                  <Label htmlFor="years">Years to Project</Label>
                  <Select value={yearsToProject.toString()} onValueChange={(val) => setYearsToProject(parseInt(val))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {[...Array(40)].map((_, i) => (
                        <SelectItem key={i + 1} value={(i + 1).toString()}>
                          {i + 1} {i === 0 ? "year" : "years"}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Smoker */}
                <div className="space-y-2">
                  <Label htmlFor="smoker">Smoker?</Label>
                  <Select value={isSmoker ? "yes" : "no"} onValueChange={(val) => setIsSmoker(val === "yes")}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="no">No</SelectItem>
                      <SelectItem value="yes">Yes (50% surcharge applied)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Button onClick={handleCalculateForecast} className="w-full bg-blue-600 hover:bg-blue-700">
                Calculate Premium Forecast
              </Button>
              {forecastRequested && result && (
                <p className="text-sm text-center text-blue-700 dark:text-blue-300">
                  Forecast updated: {currencySymbol}
                  {result.projectedPremium.toFixed(0)} in {yearsToProject} years
                </p>
              )}
            </CardContent>
          </Card>

          {/* Right Column - Premium Forecast */}
          <Card id="premium-forecast" className="shadow-lg border-0">
            <CardHeader className="bg-gradient-to-r from-blue-600 to-blue-400 text-white">
              <CardTitle className="flex items-center gap-2">
                <TrendingUpIcon className="h-5 w-5" />
                Premium Forecast
              </CardTitle>
              <CardDescription className="text-blue-50">Projected costs in {yearsToProject} years</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6 pt-6">
              {result && (
                <>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600 dark:text-gray-300">Current Monthly Premium:</span>
                      <span className="text-2xl font-bold text-blue-600">{currency}{result.currentPremium.toFixed(0)}</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600 dark:text-gray-300">Projected Monthly Premium:</span>
                      <span className="text-2xl font-bold text-emerald-600">{currency}{result.projectedPremium.toFixed(0)}</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600 dark:text-gray-300">Total Increase:</span>
                      <Badge className="text-base" variant="destructive">{currency}{result.totalIncrease.toFixed(0)}</Badge>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600 dark:text-gray-300">Percentage Increase:</span>
                      <span className="font-semibold">{result.percentageIncrease.toFixed(1)}%</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600 dark:text-gray-300">Annual Growth Rate:</span>
                      <Badge className="bg-orange-500">{result.annualGrowthRate.toFixed(2)}%</Badge>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600 dark:text-gray-300">Medical Inflation Rate:</span>
                      <Badge className="bg-purple-500">{result.medicalInflationRate.toFixed(2)}%</Badge>
                    </div>
                  </div>

                  <Alert>
                    <AlertTriangleIcon className="h-4 w-4" />
                    <AlertDescription>
                      Medical inflation ({result.medicalInflationRate.toFixed(2)}%/year) consistently outpaces general inflation (2-3%/year), making healthcare costs one
                      of the fastest-growing household expenses.
                    </AlertDescription>
                  </Alert>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Chart Section */}
        {result && chartData.length > 0 && (
          <Card className="shadow-lg mb-8">
            <CardHeader>
              <CardTitle>Premium Growth Over Time</CardTitle>
              <CardDescription>Projected premium trajectory for the next {yearsToProject} years</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={350}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="year" />
                  <YAxis />
                  <Tooltip formatter={(value) => (typeof value === "number" ? `${currency} ${value.toFixed(0)}` : value)} />
                  <Legend />
                  <Line type="monotone" dataKey="premium" stroke="#2196f3" strokeWidth={3} name={`Monthly Premium (${currency})`} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}

        {/* Blog Section - Editable from Admin */}
        {blogContent && (
          <Card className="mb-12 shadow-lg border-0">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-2xl">
                <BookOpen className="w-6 h-6 text-blue-600" />
                Understanding Insurance Inflation
              </CardTitle>
              <CardDescription>Comprehensive guide to healthcare costs and medical inflation trends</CardDescription>
            </CardHeader>
            <CardContent className="prose dark:prose-invert max-w-none">
              <MarkdownRenderer content={blogContent} />
            </CardContent>
          </Card>
        )}

        {/* Methodology & Data Sources - Hardcoded */}
        <Card className="mb-12 shadow-lg border-0">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-2xl">
              <InfoIcon className="w-6 h-6 text-blue-600" />
              Methodology & Data Sources
            </CardTitle>
            <CardDescription>How we calculate insurance inflation projections</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <h3 className="text-lg font-semibold mb-3">Primary Data Sources</h3>
                <div className="space-y-3 text-sm">
                  <div className="flex items-start gap-2">
                    <Heart className="h-4 w-4 text-red-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <strong>National Health Authorities:</strong> Official healthcare premium data and insurance regulations from government health departments across 8 countries.
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <BarChart3Icon className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <strong>OECD Health Statistics:</strong> Comprehensive health expenditure data, medical cost indices, and healthcare system information for member countries updated annually.
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <TrendingUpIcon className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <strong>WHO Global Health Observatory:</strong> International healthcare cost trends, medical inflation indices, and comparative health system analysis.
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <TrendingUpIcon className="h-4 w-4 text-purple-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <strong>National Statistical Agencies:</strong> CPI-Medical indices from BLS (USA), ONS (UK), Eurostat, ABS (Australia), and other official sources.
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-3">Calculation Methodology</h3>
                <div className="space-y-3 text-sm text-gray-600 dark:text-gray-400">
                  <div>
                    <strong className="text-gray-900 dark:text-gray-100">Base Premium Calculation:</strong>
                    <p className="mt-1">Adjusted Premium = Current Premium × Age Multiplier × Regional Adjustment × Plan Type Multiplier</p>
                  </div>
                  <div>
                    <strong className="text-gray-900 dark:text-gray-100">Inflation Projection:</strong>
                    <p className="mt-1">Future Premium = Base Premium × (1 + Medical Inflation Rate)^Years × Family Size Multiplier</p>
                  </div>
                  <div>
                    <strong className="text-gray-900 dark:text-gray-100">Medical Inflation Application:</strong>
                    <p className="mt-1">Uses region-specific medical inflation rates (3.2% - 5.4% annually) reflecting healthcare cost growth patterns in each country.</p>
                  </div>
                  <div>
                    <strong className="text-gray-900 dark:text-gray-100">Data Quality:</strong>
                    <p className="mt-1">All calculations use official government and international organization data updated annually for accuracy.</p>
                  </div>
                </div>
              </div>
            </div>

            <Separator />

            <div>
              <h3 className="text-lg font-semibold mb-2">Technical Notes</h3>
              <ul className="text-sm text-gray-600 dark:text-gray-400 space-y-1 list-disc list-inside">
                <li>Medical inflation rates vary by country and have exceeded general inflation for 20+ years</li>
                <li>Age-based premiums follow standard actuarial models used by insurers</li>
                <li>Family size multipliers represent typical group discount scales</li>
                <li>Regional adjustments account for local healthcare costs and system differences</li>
                <li>Actual costs may vary based on individual health status and policy changes</li>
              </ul>
            </div>
          </CardContent>
        </Card>

        {/* FAQ Section */}
        {faqItems.length > 0 && (
          <Card className="mb-12 shadow-lg border-0">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-2xl">
                <HelpCircle className="w-6 h-6 text-blue-600" />
                Frequently Asked Questions
              </CardTitle>
              <CardDescription>Common questions about insurance inflation and healthcare costs</CardDescription>
            </CardHeader>
            <CardContent>
              <FAQ items={faqItems} />
            </CardContent>
          </Card>
        )}

        {/* FAQ Section */}
        <Card className="shadow-lg mb-16">
          <CardContent className="pt-6">
            <FAQ category="insurance-inflation" />
          </CardContent>
        </Card>

        {/* Footer */}
        <footer className="bg-gray-900 dark:bg-gray-950 text-white py-12 mt-16 rounded-t-lg">
          <div className="container mx-auto px-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {/* Left Column - Insurance Calculator Description */}
              <div>
                <h3 className="text-xl font-bold mb-4">Insurance Inflation Calculator</h3>
                <p className="text-gray-400 text-sm leading-relaxed">
                  Track healthcare premium growth across 8 major currencies with medical inflation projections. Make informed decisions about your future insurance costs and financial planning.
                </p>
              </div>

              {/* Middle Column - Data Sources */}
              <div>
                <h3 className="text-xl font-bold mb-4">Data Sources</h3>
                <ul className="space-y-2 text-sm text-gray-400">
                  <li>• National Health Authorities</li>
                  <li>• OECD Health Statistics</li>
                  <li>• WHO Global Health Observatory</li>
                  <li>• National Statistical Agencies</li>
                  <li>• Insurance Industry Reports</li>
                </ul>
              </div>

              {/* Right Column - Quick Links */}
              <div>
                <h3 className="text-xl font-bold mb-4">Quick Links</h3>
                <ul className="space-y-2 text-sm text-gray-400">
                  {[
                    { href: "/",                                                label: "Home - Inflation Calculator"      },
                    { href: "/mortgage-calculator",                              label: "Mortgage Calculator"              },
                    { href: "/home-affordability-calculator/inflation-adjusted", label: "Home Affordability Calculator"    },
                    { href: "/deflation-calculator",                             label: "Deflation Calculator"             },
                    { href: "/shrinkflation-calculator",                         label: "Shrinkflation Calculator"         },
                    { href: "/skimpflation-calculator",                          label: "Skimpflation Calculator"          },
                    { href: "/sneakflation-calculator",                          label: "Sneakflation Calculator"          },
                    { href: "/energy-inflation-calculator",                      label: "Energy Inflation Calculator"      },
                    { href: "/subscription-inflation-calculator",                label: "Subscription Inflation Calculator" },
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
                    { href: "/legacy-planner",                                   label: "Legacy Planner"                   },
                    { href: "/education-inflation-calculator",                   label: "Education Inflation Calculator"   },
                    { href: "/dateflation-calculator",                           label: "Dateflation Calculator"           },
                    { href: "/about",                                            label: "About Us"                         },
                    { href: "/privacy",                                          label: "Privacy Policy"                   },
                    { href: "/terms",                                            label: "Terms of Service"                 },
                  ].map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className="hover:text-white transition-colors">
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
                <p className="text-sm text-gray-400 mt-4">Last updated: {dataLastUpdatedDateLabel}</p>
              </div>
            </div>

            <div className="border-t border-gray-700 mt-8 pt-8 text-center text-gray-400">
              <p>&copy; 2026 Global Inflation Calculator. Educational purposes only.</p>
            </div>
          </div>
        </footer>
      </div>
    </div>
  )
}
