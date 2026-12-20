import type { Metadata } from "next"
import { Suspense } from "react"
import Link from "next/link"
import { JsonLd } from "@/components/json-ld"
import PPPCalculatorPage from "./PPPCalculatorPage"
import { PppSsrContent } from "./ppp-ssr-content"
import { WORLD_BANK_PPP, BIG_MAC_INDEX } from "@/lib/ppp/dataset"
import { buildPppFaqs } from "@/lib/ppp/faqs"

const countryCount = WORLD_BANK_PPP.metadata.countryCount
const latestYear = WORLD_BANK_PPP.metadata.latestYear

export const metadata: Metadata = {
  title: "PPP Calculator | Purchasing Power Parity — Compare Costs Across Countries",
  description: `Free purchasing power parity (PPP) calculator. Compare salaries and cost of living across ${countryCount} economies using official World Bank household PPP and GDP PPP data through ${latestYear}.`,
  keywords:
    "ppp calculator, purchasing power parity calculator, purchasing power calculator, currency comparison, cost of living comparison, salary purchasing power, World Bank PPP, international cost comparison",
  openGraph: {
    title: "PPP Calculator | Purchasing Power Parity — Compare Costs Across Countries",
    description: `Compare real purchasing power across ${countryCount} economies with official World Bank WDI PPP data through ${latestYear}.`,
    url: "https://www.globalinflationcalculator.com/ppp-calculator",
    siteName: "Global Inflation Calculator",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "PPP Calculator | Purchasing Power Parity — Compare Costs Across Countries",
    description: `Free PPP calculator covering ${countryCount} economies with World Bank household PPP, GDP PPP, and price level indexes.`,
  },
  alternates: {
    canonical: "https://www.globalinflationcalculator.com/ppp-calculator",
  },
}

export default function PPPCalculatorRoute() {
  const faqs = buildPppFaqs(WORLD_BANK_PPP)

  const calculatorSchema = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "PPP Calculator",
    applicationCategory: "FinanceApplication",
    description: `Calculate purchasing power parity across ${countryCount} economies using World Bank household PPP and GDP PPP, with market exchange rates, price level indexes, historical series, and SaaS regional pricing.`,
    url: "https://www.globalinflationcalculator.com/ppp-calculator",
    operatingSystem: "Web Browser",
    browserRequirements: "Requires JavaScript. Requires HTML5.",
    offers: {
      "@type": "Offer",
      name: "Free",
      price: "0",
      priceCurrency: "USD",
    },
    featureList: [
      `PPP calculations for ${countryCount} economies`,
      "Household consumption PPP for salaries",
      "GDP PPP for macroeconomic comparisons",
      `Historical PPP trends (1990-${latestYear})`,
      "Price level index ranking table",
      "SaaS regional pricing table",
      "Big Mac Index cross-check",
    ],
  }

  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "Article",
    name: "PPP Calculator - Compare Purchasing Power Parity Across Global Economies",
    headline: "PPP Calculator - Compare Purchasing Power Parity Across Global Economies",
    description: `Guide to calculating purchasing power parity across ${countryCount} economies using World Bank WDI data from 1990-${latestYear}.`,
    image: {
      "@type": "ImageObject",
      name: "PPP Calculator preview image",
      url: "https://www.globalinflationcalculator.com/opengraph-image",
      width: 1200,
      height: 630,
    },
    author: {
      "@type": "Organization",
      name: "Global Inflation Calculator",
      url: "https://www.globalinflationcalculator.com",
    },
    publisher: {
      "@type": "Organization",
      name: "Global Inflation Calculator",
      logo: {
        "@type": "ImageObject",
        name: "Global Inflation Calculator logo",
        url: "https://www.globalinflationcalculator.com/favicon-96x96.png",
      },
    },
    datePublished: "2024-01-10T00:00:00Z",
    dateModified: "2026-12-20T00:00:00Z",
    mainEntityOfPage: {
      "@type": "WebPage",
      name: "PPP Calculator",
      "@id": "https://www.globalinflationcalculator.com/ppp-calculator",
    },
  }

  const datasetSchema = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: "World Bank Purchasing Power Parity Dataset",
    description: `World Bank WDI PPP conversion factors, price level indexes, official exchange rates, and GDP per capita PPP for ${countryCount} economies from 1990-${latestYear}, plus The Economist Big Mac Index for ${BIG_MAC_INDEX.metadata.countryCount} countries.`,
    url: "https://www.globalinflationcalculator.com/ppp-calculator",
    creator: {
      "@type": "Organization",
      name: "Global Inflation Calculator",
    },
    publisher: {
      "@type": "Organization",
      name: "Global Inflation Calculator",
    },
    temporalCoverage: `1990/${latestYear}`,
    spatialCoverage: {
      "@type": "Place",
      name: `Global - ${countryCount} economies`,
    },
    variableMeasured: [
      "Household consumption PPP conversion factor",
      "GDP PPP conversion factor",
      "Price level index",
      "Official exchange rate",
      "GDP per capita PPP",
      "Big Mac implied PPP",
    ],
    license: "https://creativecommons.org/licenses/by/4.0/",
    distribution: [
      {
        "@type": "DataDownload",
        name: "World Bank PPP JSON",
        encodingFormat: "application/json",
        contentUrl: "https://www.globalinflationcalculator.com/data/worldbank-ppp.json",
      },
      {
        "@type": "DataDownload",
        name: "Big Mac Index JSON",
        encodingFormat: "application/json",
        contentUrl: "https://www.globalinflationcalculator.com/data/big-mac-index.json",
      },
    ],
    isBasedOn: [
      {
        "@type": "Dataset",
        name: "World Bank World Development Indicators PPP series",
        description:
          "Official PPP conversion factors for GDP (PA.NUS.PPP) and household consumption (PA.NUS.PRVT.PP), price level indexes, and official exchange rates.",
        url: "https://data.worldbank.org/indicator/PA.NUS.PPP",
        creator: {
          "@type": "Organization",
          name: "The World Bank",
        },
        publisher: {
          "@type": "Organization",
          name: "The World Bank",
        },
        license: "https://creativecommons.org/licenses/by/4.0/",
      },
      {
        "@type": "Dataset",
        name: "The Economist Big Mac Index",
        description: "Big Mac local prices, dollar prices, and implied PPP published by The Economist.",
        url: "https://github.com/TheEconomist/big-mac-data",
        creator: {
          "@type": "Organization",
          name: "The Economist",
        },
        publisher: {
          "@type": "Organization",
          name: "The Economist",
        },
        license: "https://opensource.org/licenses/MIT",
      },
    ],
  }

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    name: "PPP Calculator Breadcrumbs",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: "https://www.globalinflationcalculator.com",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "PPP Calculator",
        item: "https://www.globalinflationcalculator.com/ppp-calculator",
      },
    ],
  }

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    name: "PPP Calculator FAQ",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  }

  return (
    <>
      <JsonLd id="schema-calculator" data={calculatorSchema} />
      <JsonLd id="schema-breadcrumb" data={breadcrumbSchema} />
      <JsonLd id="schema-article" data={articleSchema} />
      <JsonLd id="schema-dataset" data={datasetSchema} />
      <JsonLd id="schema-faq" data={faqSchema} />
      <div className="bg-gradient-to-b from-blue-50 via-white to-gray-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 pt-24 sm:pt-32">
        <div className="container mx-auto px-3 sm:px-4 pt-6 sm:pt-8 max-w-7xl">
          <div className="text-center mb-8 sm:mb-12">
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-4 text-gray-900 dark:text-white text-balance px-2">
              Purchasing Power Parity Calculator
            </h1>
            <p className="text-base sm:text-lg md:text-xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto text-balance px-4">
              Compare salaries and prices across {countryCount} economies with official World Bank household PPP, GDP PPP, market exchange rates, and price level indexes through {latestYear}.
            </p>
          </div>
        </div>
      </div>
      <Suspense fallback={<div className="min-h-screen pt-8 text-center text-gray-500">Loading PPP calculator…</div>}>
        <PPPCalculatorPage />
      </Suspense>
      <div className="bg-gradient-to-b from-gray-50 to-white dark:from-gray-900 dark:to-gray-800">
        <div className="container mx-auto px-3 sm:px-4 pb-8 max-w-7xl">
          <PppSsrContent data={WORLD_BANK_PPP} />
          <footer className="bg-gray-900 dark:bg-gray-950 text-white py-12 mt-16 rounded-t-lg">
            <div className="container mx-auto px-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div>
                  <h3 className="text-xl font-bold mb-4">PPP Calculator</h3>
                  <p className="text-gray-400 text-sm leading-relaxed">
                    Compare purchasing power across {countryCount} economies with World Bank PPP factors from 1990 to {latestYear}.
                  </p>
                  <h4 className="text-lg font-semibold mb-3 mt-6 text-blue-400">Related Tools</h4>
                  <ul className="space-y-2 text-sm">
                    <li>
                      <Link href="/salary-calculator" className="text-gray-400 hover:text-white">
                        Salary Calculator
                      </Link>
                    </li>
                    <li>
                      <Link href="/charts" className="text-gray-400 hover:text-white">
                        Charts & Analytics
                      </Link>
                    </li>
                  </ul>
                </div>
                <div>
                  <h3 className="text-xl font-bold mb-4">Data Sources</h3>
                  <ul className="space-y-2 text-sm text-gray-400">
                    <li>• World Bank World Development Indicators (CC-BY 4.0)</li>
                    <li>• The Economist Big Mac Index (MIT)</li>
                    <li>• OECD PPP snapshot 2026-04-29</li>
                    <li>• Site CPI series for the inflation combo</li>
                  </ul>
                </div>
                <div>
                  <h3 className="text-xl font-bold mb-4">Quick Links</h3>
                  <ul className="space-y-2 text-sm">
                    <li>
                      <Link href="/salary-calculator" className="text-gray-400 hover:text-white">
                        Salary Calculator
                      </Link>
                    </li>
                    <li>
                      <Link href="/charts" className="text-gray-400 hover:text-white">
                        Charts & Analytics
                      </Link>
                    </li>
                    <li>
                      <Link href="/ppp-calculator" className="text-gray-400 hover:text-white">
                        PPP Calculator
                      </Link>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </footer>
        </div>
      </div>
    </>
  )
}
