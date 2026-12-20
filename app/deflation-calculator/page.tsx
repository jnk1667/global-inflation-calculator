import type { Metadata } from "next"
import { JsonLd } from "@/components/json-ld"
import DeflationCalculatorPage from "./DeflationCalculatorPage"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

const siteUrl = (() => {
  const envUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim()
  if (envUrl && (envUrl.startsWith("http://") || envUrl.startsWith("https://"))) {
    return envUrl
  }
  return "https://www.globalinflationcalculator.com"
})()

export const metadata: Metadata = {
  title: "Deflation Calculator | Track Purchasing Power Growth",
  description:
    "Calculate how deflationary assets like Gold, Silver, Crude Oil preserve purchasing power. Historical data 1985-2025 with real market prices.",
  keywords: [
    "deflation calculator",
    "best inflation calculator online",
    "purchasing power",
    "purchasing power growth",
    "gold appreciation calculator",
    "silver price calculator",
    "scarce assets",
    "deflationary assets",
    "asset scarcity calculator",
    "inflation hedge",
    "wealth preservation",
    "commodity calculator",
    "gold vs inflation",
    "precious metals calculator",
    "crude oil calculator",
  ],
  authors: [{ name: "Global Inflation Calculator" }],
  creator: "Global Inflation Calculator",
  publisher: "Global Inflation Calculator",
  metadataBase: new URL(siteUrl),
  alternates: {
    canonical: `${siteUrl}/deflation-calculator`,
  },
  openGraph: {
    title: "Deflation Calculator - Track Purchasing Power Growth",
    description:
      "Calculate how deflationary assets like Gold, Silver, and Crude Oil preserve purchasing power over time. Historical data from 1985-2025.",
    url: `${siteUrl}/deflation-calculator`,
    siteName: "Global Inflation Calculator",
    type: "website",
    
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Deflation Calculator - Track Purchasing Power Growth",
    description: "Calculate how deflationary assets preserve purchasing power over time. Gold, Silver, Crude Oil data.",
    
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

export default function DeflationCalculator() {
  const calculatorSchema = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Deflation Calculator",
    applicationCategory: "FinanceApplication",
    description:
      "Calculate purchasing power growth with deflationary assets like Gold, Silver, Crude Oil, Bitcoin, and Ethereum from 1985-2025.",
    url: `${siteUrl}/deflation-calculator`,
    operatingSystem: "Web Browser",
    browserRequirements: "Requires JavaScript. Requires HTML5.",
    aggregateRating: {
      "@type": "AggregateRating",
      name: "Deflation Calculator aggregate rating",
      ratingValue: "4.7",
      ratingCount: "1834",
      bestRating: "5",
      worstRating: "1",
    },
    offers: {
      "@type": "Offer",
      name: "Free",
      price: "0",
      priceCurrency: "USD",
    },
    featureList: [
      "Gold price tracking (1985-2025)",
      "Silver price tracking (1985-2025)",
      "Crude Oil (WTI) analysis (1985-2025)",
      "Bitcoin analysis (2013-2025)",
      "Ethereum analysis (2015-2025)",
      "Purchasing power growth calculator",
      "Deflation vs inflation comparison",
      "Scarcity mechanisms dashboard",
    ],
  }

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    name: "Deflation Calculator Breadcrumbs",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: siteUrl,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Deflation Calculator",
        item: `${siteUrl}/deflation-calculator`,
      },
    ],
  }

  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "Article",
    name: "Deflation Calculator - Track Purchasing Power Growth with Scarce Assets",
    headline: "Deflation Calculator - Track Purchasing Power Growth with Scarce Assets",
    description:
      "Learn how deflationary assets like Gold, Silver, Crude Oil, Bitcoin, and Ethereum help preserve and grow purchasing power over time through scarcity mechanisms.",
    image: {
      "@type": "ImageObject",
      name: "Deflation Calculator preview image",
      url: `${siteUrl}/opengraph-image`,
      width: 1200,
      height: 630,
    },
    author: {
      "@type": "Organization",
      name: "Global Inflation Calculator",
      url: siteUrl,
    },
    publisher: {
      "@type": "Organization",
      name: "Global Inflation Calculator",
      logo: {
        "@type": "ImageObject",
        name: "Global Inflation Calculator logo",
        url: `${siteUrl}/favicon-96x96.png`,
      },
    },
    datePublished: "2024-01-15T00:00:00Z",
    dateModified: "2026-04-29T00:00:00Z",
    mainEntityOfPage: {
      "@type": "WebPage",
      name: "Deflation Calculator",
      "@id": `${siteUrl}/deflation-calculator`,
    },
  }

  const datasetSchema = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: "Deflationary Asset Historical Price Data",
    description:
      "Historical price data for scarce assets including Gold (1985-2025), Silver (1985-2025), Crude Oil WTI (1985-2025), Bitcoin (2013-2025), and Ethereum (2015-2025).",
    url: `${siteUrl}/deflation-calculator`,
    creator: {
      "@type": "Organization",
      name: "Global Inflation Calculator",
    },
    publisher: {
      "@type": "Organization",
      name: "Global Inflation Calculator",
    },
    temporalCoverage: "1985/2025",
    variableMeasured: ["Gold Price", "Silver Price", "Crude Oil Price", "Bitcoin Price", "Ethereum Price"],
    license: "https://creativecommons.org/licenses/by/4.0/",
    isBasedOn: [
      {
        "@type": "Dataset",
        name: "London Bullion Market Association (LBMA) Gold Price",
        description: "Official daily gold and silver price fixings from the London Bullion Market, the global reference price for precious metals since 1919.",
        url: "https://www.lbma.org.uk/prices-and-data/precious-metal-prices",
        creator: {
          "@type": "Organization",
          name: "ICE Benchmark Administration",
        },
        publisher: {
          "@type": "Organization",
          name: "ICE Benchmark Administration",
        },
        license: "https://www.lbma.org.uk/prices-and-data/lbma-gold-price",
      },
      {
        "@type": "Dataset",
        name: "US Energy Information Administration (EIA) Crude Oil Data",
        description: "Historical West Texas Intermediate (WTI) crude oil spot prices and petroleum market statistics from 1985 to present, published by the U.S. Department of Energy.",
        url: "https://www.eia.gov/petroleum/",
        creator: {
          "@type": "Organization",
          name: "U.S. Energy Information Administration",
        },
        publisher: {
          "@type": "Organization",
          name: "U.S. Energy Information Administration",
        },
        license: "https://www.usa.gov/government-works",
      },
      {
        "@type": "Dataset",
        name: "Federal Reserve Economic Data (FRED)",
        description: "Comprehensive commodity price indices, precious metals pricing, and asset valuation data maintained by the Federal Reserve Bank of St. Louis.",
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
    ],
  }

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    name: "Deflation Calculator FAQ",
    mainEntity: [
      {
        "@type": "Question",
        name: "What is the deflation calculator?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "The deflation calculator helps you understand how the purchasing power of money changes over time due to deflation. It allows you to compare the value of money between different time periods, accounting for negative inflation rates.",
        },
      },
      {
        "@type": "Question",
        name: "How does deflation affect my money?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "During deflation, prices decrease over time, which means your money can buy more goods and services in the future. This increases the real value of your savings and fixed-income investments. However, deflation can also lead to economic challenges like reduced spending and lower business revenues.",
        },
      },
      {
        "@type": "Question",
        name: "How accurate is the deflation calculator?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "The calculator uses historical deflation data from reliable sources like the Bureau of Labor Statistics and Federal Reserve. While it provides accurate historical calculations, it cannot predict future deflation rates. Past performance does not guarantee future results.",
        },
      },
      {
        "@type": "Question",
        name: "What is the difference between deflation and inflation?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Deflation is when prices decrease over time, making money more valuable. Inflation is when prices increase over time, making money less valuable. Both affect purchasing power but in opposite directions. The deflation calculator helps you understand periods when deflation occurred.",
        },
      },
    ],
  }

  return (
    <>
      <JsonLd id="schema-calculator" data={calculatorSchema} />
      <JsonLd id="schema-breadcrumb" data={breadcrumbSchema} />
      <JsonLd id="schema-article" data={articleSchema} />
      <JsonLd id="schema-dataset" data={datasetSchema} />
      <JsonLd id="schema-faq" data={faqSchema} />
      <DeflationCalculatorPage />

      <noscript>
        <div className="container mx-auto px-4 py-12 max-w-4xl">
          <header>
            <Card className="bg-white shadow-lg border-0 mb-8">
              <CardHeader>
                <CardTitle className="text-2xl">Deflation Calculator - Purchasing Power Growth</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="mb-4">
                  Calculate how deflationary assets like Gold, Silver, Crude Oil, Bitcoin, and Ethereum help you
                  preserve and grow the purchasing power of your wealth over time.
                </p>

                <section aria-label="Supported assets">
                  <h3 className="font-semibold mb-2">Supported Assets:</h3>
                  <ul className="space-y-2">
                    <li>🥇 Gold - Historical data from 1985-2025</li>
                    <li>🥈 Silver - Historical data from 1985-2025</li>
                    <li>🛢️ Crude Oil (WTI) - Historical data from 1985-2025</li>
                    <li>₿ Bitcoin - Historical data from 2013-2025</li>
                    <li>Ξ Ethereum - Historical data from 2015-2025</li>
                  </ul>
                </section>

                <section className="mt-6" aria-label="Calculator features">
                  <h3 className="font-semibold mb-2">Features:</h3>
                  <ul className="space-y-2">
                    <li>• Purchasing Power Growth Calculator - Track asset appreciation vs inflation</li>
                    <li>• Deflation vs Inflation Comparison - Compare deflationary and inflationary assets</li>
                    <li>• Scarcity Mechanisms Dashboard - Understand supply dynamics</li>
                    <li>• Historical price data and trends</li>
                    <li>• Real-time calculations using official market data</li>
                    <li>• Educational content on wealth preservation</li>
                  </ul>
                </section>

                <section className="mt-6" aria-label="Understanding deflation">
                  <h3 className="font-semibold mb-2">What Are Deflationary Assets?</h3>
                  <p className="mb-3">
                    Deflationary assets are scarce resources with limited or decreasing supply. Unlike fiat currencies
                    that can be printed infinitely, these assets maintain or increase their purchasing power over time
                    due to their scarcity.
                  </p>
                  <div className="space-y-3">
                    <div>
                      <h4 className="font-medium">Precious Metals (Gold & Silver)</h4>
                      <p className="text-sm text-gray-600">
                        Limited supply, expensive to mine, historically used as stores of value for thousands of years.
                      </p>
                    </div>
                    <div>
                      <h4 className="font-medium">Commodities (Crude Oil)</h4>
                      <p className="text-sm text-gray-600">
                        Finite natural resources with increasing extraction costs and declining reserves.
                      </p>
                    </div>
                    <div>
                      <h4 className="font-medium">Cryptocurrencies (Bitcoin & Ethereum)</h4>
                      <p className="text-sm text-gray-600">
                        Programmatically limited supply with predictable issuance schedules and deflationary mechanisms.
                      </p>
                    </div>
                  </div>
                </section>

                <nav className="mt-6" aria-label="Navigation">
                  <h3 className="font-semibold mb-2">Other Tools:</h3>
                  <ul className="space-y-2">
                    <li>
                      <Link href="/" className="text-blue-600 hover:underline">
                        Home - Inflation Calculator
                      </Link>
                    </li>
                    <li>
                      <Link href="/charts" className="text-blue-600 hover:underline">
                        Charts & Analytics
                      </Link>
                    </li>
                    <li>
                      <Link href="/salary-calculator" className="text-blue-600 hover:underline">
                        Salary Calculator
                      </Link>
                    </li>
                    <li>
                      <Link href="/retirement-calculator" className="text-blue-600 hover:underline">
                        Retirement Calculator
                      </Link>
                    </li>
                    <li>
                      <Link href="/about" className="text-blue-600 hover:underline">
                        About Us
                      </Link>
                    </li>
                  </ul>
                </nav>

                <p className="text-sm text-gray-600 mt-6">
                  This calculator requires JavaScript to function. Please enable JavaScript in your browser to use the
                  interactive features.
                </p>
              </CardContent>
            </Card>
          </header>
        </div>
      </noscript>
    </>
  )
}
