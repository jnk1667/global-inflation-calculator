import type { Metadata } from "next"
import { JsonLd } from "@/components/json-ld"
import ChartsPage from "./ChartsPage"
import { CPI_CODES, dataThroughLine } from "@/lib/data-coverage"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export const metadata: Metadata = {
  title: "Inflation Charts | Historical Inflation Rate by Year — 8 Currencies",
  description:
    "Interactive historical inflation charts for USD, GBP, EUR and 5 more currencies from 1913–2026. See inflation rate by year, purchasing power over time, healthcare vs general inflation, and decade-by-decade trends.",
  keywords: [
    "inflation chart",
    "historical inflation chart",
    "inflation rate by year",
    "us inflation chart",
    "inflation over time",
    "inflation charts",
    "purchasing power chart",
    "inflation visualization",
    "historical inflation data",
    "inflation trends",
    "global inflation calculator",
    "currency comparison",
    "inflation rate distribution",
    "healthcare inflation chart",
    "rolling average inflation",
  ],
  alternates: {
    canonical: "https://www.globalinflationcalculator.com/charts",
  },
  openGraph: {
    title: "Inflation Charts | Historical Inflation Rate by Year — 8 Currencies",
    description:
      "Interactive historical inflation charts for USD, GBP, EUR and 5 more currencies from 1913–2026. See inflation rate by year, purchasing power trends, and decade-by-decade analysis.",
    url: "https://www.globalinflationcalculator.com/charts",
    siteName: "Global Inflation Calculator",
    type: "website",
    
  },
  twitter: {
    card: "summary_large_image",
    title: "Inflation Charts | Historical Inflation Rate by Year — 8 Currencies",
    description:
      "Interactive historical inflation charts for USD, GBP, EUR and more. Inflation rate by year from 1913 to 2026.",
    
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
}

export default function Page() {
  const webAppSchema = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Inflation Charts & Analytics",
    applicationCategory: "FinanceApplication",
    description:
      "Interactive inflation charts and analytics tool visualizing historical inflation data across 8 currencies from 1913-2025.",
    url: "https://www.globalinflationcalculator.com/charts",
    operatingSystem: "Web Browser",
    browserRequirements: "Requires JavaScript. Requires HTML5.",
    aggregateRating: {
      "@type": "AggregateRating",
      name: "Inflation Charts & Analytics aggregate rating",
      ratingValue: "4.7",
      ratingCount: "1543",
      bestRating: "5",
      worstRating: "1",
    },
    offers: {
      "@type": "Offer",
      name: "Free",
      price: "0",
      priceCurrency: "USD",
    },
  }

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    name: "Charts Breadcrumbs",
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
        name: "Charts",
        item: "https://www.globalinflationcalculator.com/charts",
      },
    ],
  }

  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "Article",
    name: "Inflation Charts & Analytics - Visualize Currency Trends Across Time",
    headline: "Inflation Charts & Analytics - Visualize Currency Trends Across Time",
    description:
      "Interactive inflation charts and analytics across 8 currencies from 1913-2025. Visualize purchasing power erosion, currency stability, healthcare inflation, and historical trends.",
    image: {
      "@type": "ImageObject",
      name: "Charts preview image",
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
    datePublished: "2024-01-20T00:00:00Z",
    dateModified: "2026-04-29T00:00:00Z",
    mainEntityOfPage: {
      "@type": "WebPage",
      name: "Charts",
      "@id": "https://www.globalinflationcalculator.com/charts",
    },
  }

  const datasetSchema = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: "Multi-Currency Inflation Visualization Dataset",
    description:
      "Comprehensive visualization dataset for inflation rates, purchasing power changes, currency stability rankings, and cross-currency correlations from 1913-2025.",
    url: "https://www.globalinflationcalculator.com/charts",
    creator: {
      "@type": "Organization",
      name: "Global Inflation Calculator",
    },
    publisher: {
      "@type": "Organization",
      name: "Global Inflation Calculator",
    },
    temporalCoverage: "1913/2025",
    spatialCoverage: {
      "@type": "Place",
      name: "Global - 8 Major Currencies",
    },
    variableMeasured: [
      "Annual Inflation Rate",
      "Cumulative Inflation",
      "Purchasing Power Index",
      "Healthcare Inflation",
      "Wage Growth",
      "Food and Grocery CPI",
      "House Prices and Incomes",
      "Core and Headline Inflation",
      "Real Interest Rate",
      "UK CPI RPI and CPIH",
      "Subscription Prices",
    ],
    license: "https://creativecommons.org/licenses/by/4.0/",
    isBasedOn: [
      {
        "@type": "Dataset",
        name: "Bureau of Labor Statistics CPI",
        description: "U.S. Consumer Price Index time series data including urban consumers (CPI-U), core inflation, and detailed expenditure category inflation rates from 1913 to present.",
        url: "https://www.bls.gov/cpi/",
        creator: {
          "@type": "Organization",
          name: "U.S. Bureau of Labor Statistics",
        },
        publisher: {
          "@type": "Organization",
          name: "U.S. Bureau of Labor Statistics",
        },
        license: "https://www.usa.gov/government-works",
      },
      {
        "@type": "Dataset",
        name: "Federal Reserve Economic Data (FRED)",
        description: "Economic time series for inflation analysis including CPI, PCE, GDP deflator, and cross-country purchasing power parity data from the Federal Reserve Bank of St. Louis.",
        url: "https://fred.stlouisfed.org/",
        creator: {
          "@type": "Organization",
          name: "Federal Reserve Bank of St. Louis",
        },
        publisher: {
          "@type": "Organization",
          name: "Federal Reserve Bank of St. Louis",
        },
        license: "https://fred.stlouisfed.org/legal/",
      },
      {
        "@type": "Dataset",
        name: "Office for National Statistics UK",
        description: "UK inflation time series including Consumer Prices Index (CPI), CPIH, Retail Prices Index (RPI), and component price indices from 1947 to present.",
        url: "https://www.ons.gov.uk/",
        creator: {
          "@type": "Organization",
          name: "UK Office for National Statistics",
        },
        publisher: {
          "@type": "Organization",
          name: "UK Office for National Statistics",
        },
        license: "http://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/",
      },
      {
        "@type": "Dataset",
        name: "Eurostat",
        description: "Harmonised Index of Consumer Prices (HICP) for visualization and cross-country comparison across all European Union member states from 1996 onwards.",
        url: "https://ec.europa.eu/eurostat/",
        creator: {
          "@type": "Organization",
          name: "Eurostat - European Commission",
        },
        publisher: {
          "@type": "Organization",
          name: "Eurostat - European Commission",
        },
        license: "https://creativecommons.org/licenses/by/4.0/",
      },
      {
        "@type": "Dataset",
        name: "OECD Statistics",
        description: "International inflation and purchasing power parity statistics covering OECD member countries, including CPI, healthcare costs, and cost of living indices.",
        url: "https://stats.oecd.org/",
        creator: {
          "@type": "Organization",
          name: "Organisation for Economic Co-operation and Development",
        },
        publisher: {
          "@type": "Organization",
          name: "Organisation for Economic Co-operation and Development",
        },
        license: "https://www.oecd.org/en/about/terms-conditions.html",
      },
    ],
  }

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    name: "Inflation Charts FAQ",
    mainEntity: [
      {
        "@type": "Question",
        name: "What inflation data do the charts show?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "The charts display historical inflation rates across multiple countries from 1913 to 2025, sourced from official government statistics bureaus including the US Bureau of Labor Statistics, UK Office for National Statistics, Eurostat, Statistics Canada, Australian Bureau of Statistics, and other central banks worldwide.",
        },
      },
      {
        "@type": "Question",
        name: "How do I compare inflation across countries?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Use the interactive charts to select multiple countries and view their inflation rates side by side. The comparison feature helps you understand how different economies experience inflation differently due to monetary policy, economic conditions, and regional factors. You can filter by date range to focus on specific periods.",
        },
      },
      {
        "@type": "Question",
        name: "What time periods can I analyze?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "The charts cover inflation data from 1913 to 2025, allowing you to analyze over a century of inflation trends. You can zoom into specific periods like the Great Depression, post-war inflation, the 1970s stagflation, the 2008 financial crisis, or recent pandemic-era inflation spikes.",
        },
      },
      {
        "@type": "Question",
        name: "How often is the inflation data updated?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "The inflation data is updated monthly with the latest releases from official government sources. Historical data remains stable, while current year data is refreshed as new CPI reports are published by national statistics bureaus, typically within the first two weeks of each month.",
        },
      },
      {
        "@type": "Question",
        name: "Can I download or export the chart data?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Yes, you can export chart data and visualizations for your own analysis or presentations. The charts are interactive and allow you to hover over data points to see specific values, making it easy to extract the information you need for research, reports, or financial planning.",
        },
      },
    ],
  }

  return (
    <>
      <JsonLd id="schema-webapp" data={webAppSchema} />
      <JsonLd id="schema-breadcrumb" data={breadcrumbSchema} />
      <JsonLd id="schema-article" data={articleSchema} />
      <JsonLd id="schema-dataset" data={datasetSchema} />
      <JsonLd id="schema-faq" data={faqSchema} />
      <section aria-label="Inflation data freshness" className="container mx-auto px-4 pt-28 max-w-4xl text-sm text-gray-700 dark:text-gray-200">
        <ul className="space-y-1">
          {CPI_CODES.map((code) => (
            <li key={code}>{dataThroughLine(code)}</li>
          ))}
        </ul>
      </section>
      <ChartsPage />

      <noscript>
        <div className="container mx-auto px-4 py-12 max-w-4xl">
          <header>
            <Card className="bg-white shadow-lg border-0 mb-8">
              <CardHeader>
                <CardTitle className="text-2xl">Charts & Analytics</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="mb-4">
                  Explore comprehensive inflation charts and analytics across multiple currencies from 1913-2025.
                </p>

                <section aria-label="Available charts">
                  <h3 className="font-semibold mb-2">Available Charts:</h3>
                  <ul className="space-y-2">
                    <li>• USD Inflation Journey</li>
                    <li>• Annual Inflation Rate by Year</li>
                    <li>• Healthcare vs General Inflation Gap</li>
                    <li>• Cost of Living Analysis</li>
                    <li>• Multi-Currency Comparison</li>
                    <li>• Decade-by-Decade Inflation Analysis</li>
                    <li>• Inflation Rate Distribution</li>
                    <li>• Cross-Currency Correlation Matrix</li>
                    <li>• Regional Inflation Comparison</li>
                    <li>• Energy Price Inflation</li>
                    <li>• Real Wages vs Inflation</li>
                    <li>• Asset Returns vs Inflation</li>
                    <li>• Education Cost Explosion</li>
                    <li>• Healthcare Cost Deep Dive</li>
                    <li>• Investment Race: Which Asset Beat Inflation?</li>
                    <li>• Compound Interest: Nominal vs Real Growth</li>
                    <li>• Car Price Inflation vs General CPI</li>
                    <li>• Hidden Inflation: What Official CPI Misses</li>
                    <li>• Inflation by Spending Category</li>
                    <li>• Food &amp; Grocery Inflation vs General Inflation</li>
                    <li>• House Prices vs Incomes</li>
                    <li>• Core vs Headline Inflation</li>
                    <li>• Interest Rates vs Inflation</li>
                    <li>• UK CPI vs RPI vs CPIH</li>
                    <li>• Subscription Price Increases vs Inflation</li>
                  </ul>
                </section>

                <nav className="mt-6" aria-label="Navigation">
                  <h3 className="font-semibold mb-2">Related Calculators:</h3>
                  <ul className="space-y-2">
                    <li>
                      <Link href="/" className="text-blue-600 hover:underline">
                        Inflation Calculator — USD, GBP, EUR &amp; More
                      </Link>
                    </li>
                    <li>
                      <Link href="/ppp-calculator" className="text-blue-600 hover:underline">
                        PPP Calculator — Purchasing Power Parity
                      </Link>
                    </li>
                    <li>
                      <Link href="/salary-calculator" className="text-blue-600 hover:underline">
                        Salary Inflation Calculator — Real Wage Adjustment
                      </Link>
                    </li>
                    <li>
                      <Link href="/deflation-calculator" className="text-blue-600 hover:underline">
                        Deflation Calculator — Gold, Silver &amp; Scarce Assets
                      </Link>
                    </li>
                    <li>
                      <Link href="/investment-race-calculator" className="text-blue-600 hover:underline">
                        Investment Race Calculator — Beat Inflation?
                      </Link>
                    </li>
                    <li>
                      <Link href="/global-net-worth-calculator" className="text-blue-600 hover:underline">
                        Global Net Worth Calculator
                      </Link>
                    </li>
                    <li>
                      <Link href="/global-compound-interest" className="text-blue-600 hover:underline">
                        Compound Interest Calculator — Inflation Adjusted
                      </Link>
                    </li>
                    <li>
                      <Link href="/retirement-calculator" className="text-blue-600 hover:underline">
                        Retirement Calculator
                      </Link>
                    </li>
                    <li>
                      <Link href="/mortgage-calculator" className="text-blue-600 hover:underline">
                        Mortgage Calculator
                      </Link>
                    </li>
                    <li>
                      <Link href="/education-inflation-calculator" className="text-blue-600 hover:underline">
                        Education Inflation Calculator
                      </Link>
                    </li>
                    <li>
                      <Link href="/energy-inflation-calculator" className="text-blue-600 hover:underline">
                        Energy Inflation Calculator
                      </Link>
                    </li>
                    <li>
                      <Link href="/shrinkflation-calculator" className="text-blue-600 hover:underline">
                        Shrinkflation Calculator
                      </Link>
                    </li>
                    <li>
                      <Link href="/about" className="text-blue-600 hover:underline">
                        About Global Inflation Calculator
                      </Link>
                    </li>
                  </ul>
                </nav>

                <p className="text-sm text-gray-600 mt-6">
                  This page requires JavaScript to display interactive charts. Please enable JavaScript in your browser.
                </p>
              </CardContent>
            </Card>
          </header>
        </div>
      </noscript>
    </>
  )
}
