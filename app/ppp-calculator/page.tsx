import type { Metadata } from "next"
import { Suspense } from "react"
import Link from "next/link"
import { JsonLd } from "@/components/json-ld"
import FAQ from "@/components/faq"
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
          <div className="mt-16 mb-8">
            <FAQ
              category="ppp-calculator"
              items={faqs.map((faq, index) => ({
                id: String(index + 1),
                question: faq.question,
                answer: faq.answer,
              }))}
            />
          </div>
          <footer className="bg-gray-900 dark:bg-gray-950 text-white py-12 mt-16 rounded-t-lg">
            <div className="container mx-auto px-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div>
                  <h3 className="text-xl font-bold mb-4">PPP Calculator</h3>
                  <p className="text-gray-400 text-sm leading-relaxed">
                    Compare the real purchasing power of money across {countryCount} economies using official World Bank
                    household PPP and GDP PPP data. Historical trends from 1990 through {latestYear}.
                  </p>
                </div>
                <div>
                  <h3 className="text-xl font-bold mb-4">Data Sources</h3>
                  <ul className="space-y-2 text-sm text-gray-400">
                    <li>• World Bank World Development Indicators (CC-BY 4.0)</li>
                    <li>• The Economist Big Mac Index (MIT)</li>
                    <li>• OECD Purchasing Power Parities</li>
                    <li>• Bureau of Labor Statistics (BLS)</li>
                  </ul>
                </div>
                <div>
                  <h3 className="text-xl font-bold mb-4">Quick Links</h3>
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
                        <Link href={l.href} className="text-gray-400 hover:text-white transition-colors">
                          {l.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              <div className="mt-8 pt-8 border-t border-gray-800 text-center">
                <p className="text-gray-500 text-sm">
                  © 2026 Global Inflation Calculator. Educational purposes only.
                </p>
              </div>
            </div>
          </footer>
        </div>
      </div>
    </>
  )
}
