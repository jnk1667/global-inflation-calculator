import type { Metadata } from "next"
import { JsonLd } from "@/components/json-ld"
import GlobalCompoundInterestPage from "./GlobalCompoundInterestPage"
import { currencyFreshness, inflationRateNumber, inflationRatePhrase } from "@/lib/data-coverage"

export const metadata: Metadata = {
  title: "Global Compound Interest Calculator | 8 Currencies",
  description:
    "Free compound interest calculator with inflation adjustment. Calculate returns across 8 currencies (USD, EUR, GBP, CAD, AUD, CHF, JPY, NZD) via official data.",
  keywords: [
    "compound interest calculator with inflation",
    "inflation adjusted compound interest calculator",
    "global compound interest calculator",
    "real returns calculator",
    "compound interest calculator multi currency",
    "purchasing power calculator",
    "compound interest calculator with monthly contributions",
    "free compound interest calculator with inflation",
    "nominal vs real returns calculator",
    "compound interest calculator EUR GBP USD",
  ],
  openGraph: {
    title: "Global Compound Interest Calculator | Inflation-Adjusted",
    description:
      "Calculate compound interest with real inflation adjustment across 8 currencies. See real vs nominal returns using official BLS inflation data.",
    url: "https://www.globalinflationcalculator.com/global-compound-interest",
    type: "website",
    siteName: "Global Inflation Calculator",
    
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Global Compound Interest Calculator with Inflation",
    description:
      "Calculate real returns with inflation adjustment across 8 currencies using official BLS data. Free calculator with monthly contributions.",
    
  },
  alternates: {
    canonical: "https://www.globalinflationcalculator.com/global-compound-interest",
  },
  robots: {
    index: true,
    follow: true,
  },
}

export default function Page() {
  const calculatorSchema = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Global Compound Interest Calculator",
    applicationCategory: "FinanceApplication",
    description:
      "Calculate compound interest with inflation adjustment across 8 major currencies using official Bureau of Labor Statistics inflation data. Shows real vs nominal returns.",
    url: "https://www.globalinflationcalculator.com/global-compound-interest",
    operatingSystem: "Web Browser",
    browserRequirements: "Requires JavaScript. Requires HTML5.",
    aggregateRating: {
      "@type": "AggregateRating",
      name: "Global Compound Interest Calculator aggregate rating",
      ratingValue: "4.9",
      ratingCount: "2143",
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
      "Compound interest with inflation adjustment",
      "Real vs nominal returns comparison",
      "8 currency support (USD, EUR, GBP, CAD, AUD, CHF, JPY, NZD)",
      "Monthly contribution calculations",
      "Purchasing power analysis",
      "Official BLS inflation data (1913-2026)",
      "Investment strategy comparison",
    ],
  }

  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "Article",
    name: "Global Compound Interest Calculator - See Real Returns After Inflation",
    headline: "Global Compound Interest Calculator - See Real Returns After Inflation",
    description:
      "Comprehensive compound interest calculator showing how inflation erodes investment returns across 8 currencies. Calculate real purchasing power using official BLS inflation data from 1913-2026.",
    image: {
      "@type": "ImageObject",
      name: "Global Compound Interest Calculator preview image",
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
    datePublished: "2024-03-20T00:00:00Z",
    dateModified: "2026-04-29T00:00:00Z",
    mainEntityOfPage: {
      "@type": "WebPage",
      name: "Global Compound Interest Calculator",
      "@id": "https://www.globalinflationcalculator.com/global-compound-interest",
    },
  }

  const datasetSchema = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: "Multi-Currency Compound Interest and Inflation Dataset",
    description:
      "Comprehensive dataset combining compound interest calculations with official inflation rates across 8 major currencies (USD, EUR, GBP, CAD, AUD, CHF, JPY, NZD). Historical inflation data from 1913-2026, investment return benchmarks, and purchasing power analysis.",
    url: "https://www.globalinflationcalculator.com/global-compound-interest",
    creator: {
      "@type": "Organization",
      name: "Global Inflation Calculator",
    },
    publisher: {
      "@type": "Organization",
      name: "Global Inflation Calculator",
    },
    temporalCoverage: "1913/2026",
    spatialCoverage: {
      "@type": "Place",
      name: "Global - 8 major currencies",
    },
    variableMeasured: [
      "Compound Interest Growth",
      "Inflation-Adjusted Returns",
      "Real vs Nominal Investment Values",
      "Purchasing Power Over Time",
      "Multi-Currency Return Comparison",
      "Investment Strategy Performance",
    ],
    license: "https://creativecommons.org/licenses/by/4.0/",
    isBasedOn: [
      {
        "@type": "Dataset",
        name: "Bureau of Labor Statistics Consumer Price Index - Multi-Currency",
        description:
          `Official 12-month inflation rates: ${inflationRatePhrase()}.`,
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
        name: "S&P 500 Historical Returns Data",
        description:
          "Long-term stock market returns (10.5% average annual from 1928-2024) used to compare compound interest growth against inflation erosion. Essential for understanding real investment returns.",
        url: "https://www.spglobal.com/spdji/en/indices/equity/sp-500/",
        creator: {
          "@type": "Organization",
          name: "S&P Dow Jones Indices",
        },
        publisher: {
          "@type": "Organization",
          name: "S&P Dow Jones Indices",
        },
        license: "https://www.spglobal.com/en/terms-of-use",
      },
      {
        "@type": "Dataset",
        name: "U.S. Treasury Rates - February 2026",
        description:
          "Current Treasury rates for safe investment benchmarks: 3.67% (high-yield savings/3-month bills), 4.03% (I-Bonds with inflation protection), 4.5% (10-year notes). Used for conservative compound interest scenarios.",
        url: "https://home.treasury.gov/resource-center/data-chart-center/interest-rates",
        creator: {
          "@type": "Organization",
          name: "U.S. Department of the Treasury",
        },
        publisher: {
          "@type": "Organization",
          name: "U.S. Department of the Treasury",
        },
        license: "https://www.usa.gov/government-works",
      },
      {
        "@type": "Dataset",
        name: "Bond Market Historical Returns",
        description:
          "Long-term bond market returns (5% average annual) providing conservative investment benchmarks for compound interest calculations with lower volatility than stocks.",
        url: "https://www.treasury.gov/resource-center/data-chart-center/interest-rates/Pages/default.aspx",
        creator: {
          "@type": "Organization",
          name: "U.S. Department of the Treasury",
        },
        publisher: {
          "@type": "Organization",
          name: "U.S. Department of the Treasury",
        },
        license: "https://www.usa.gov/government-works",
      },
    ],
  }

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    name: "Global Compound Interest Calculator Breadcrumbs",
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
        name: "Global Compound Interest Calculator",
        item: "https://www.globalinflationcalculator.com/global-compound-interest",
      },
    ],
  }

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    name: "Global Compound Interest Calculator FAQ",
    mainEntity: [
      {
        "@type": "Question",
        name: "How does inflation affect compound interest?",
        acceptedAnswer: {
          "@type": "Answer",
          text: `Inflation reduces the purchasing power of your investment returns. While compound interest grows your money nominally, inflation erodes what those units can buy. For example, with 7% investment returns and ${inflationRateNumber("USD")}% US inflation, the simple real return is ${(7 - inflationRateNumber("USD")).toFixed(1)}%. The calculator shows nominal returns and real returns from the official price index.`,
        },
      },
      {
        "@type": "Question",
        name: "What is the difference between nominal and real returns?",
        acceptedAnswer: {
          "@type": "Answer",
          text: `Nominal returns are the percentage gains in the account. Real returns are what remain after inflation. If you earn 7% and US inflation is ${inflationRateNumber("USD")}% (${currencyFreshness("USD")?.latestPeriod}), the simple gap is ${(7 - inflationRateNumber("USD")).toFixed(1)} percentage points, about $${Math.round(100000 * ((7 - inflationRateNumber("USD")) / 100)).toLocaleString("en-US")} of purchasing power on $100,000 rather than $7,000.`,
        },
      },
      {
        "@type": "Question",
        name: "Which currency offers the best compound interest growth with inflation considered?",
        acceptedAnswer: {
          "@type": "Answer",
          text: `Latest 12-month inflation rates are ${inflationRatePhrase()}. Investment returns matter as well as the inflation rate. Compare the currencies in the calculator rather than assuming an older ranking still holds.`,
        },
      },
      {
        "@type": "Question",
        name: "How do I calculate compound interest with monthly contributions and inflation?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "The formula is: FV = P(1+r)^t + PMT × [((1+r)^t - 1) / r], then adjust for inflation using: Real FV = Nominal FV / (1 + inflation)^t. Where P = principal, r = annual return rate, t = years, PMT = monthly contribution. For example: $10,000 initial + $500/month for 20 years at 7% returns = $282,000 nominal. The real value divides that nominal result by inflation over the same years, using the official index for the selected currency. Our calculator handles all this math automatically using official BLS inflation data for accurate real return calculations across 8 currencies.",
        },
      },
      {
        "@type": "Question",
        name: "What investment return rate should I use for compound interest calculations?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Conservative: 4-5% (bonds, treasury notes, CDs) - Lower risk, lower returns. Moderate: 6-7% (balanced portfolio, 60% stocks/40% bonds) - Medium risk/return. Aggressive: 8-10% (stock-heavy portfolio, S&P 500 averages 10.5%) - Higher risk/return. As of February 2026, current rates: High-yield savings 3.67%, I-Bonds 4.03%, 10-year Treasury 4.5%, S&P 500 historical 10.5%. Your choice depends on risk tolerance and time horizon. Longer time horizons (20+ years) can handle stock market volatility for higher returns. Our calculator includes preset rates from current Treasury data and historical market returns.",
        },
      },
      {
        "@type": "Question",
        name: "Why is understanding real returns important for long-term investing?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Real returns determine whether you're actually building wealth or just keeping pace with rising prices. Over decades, inflation compounds dramatically - $100,000 today becomes worth only $53,000 in purchasing power after 20 years at 2.8% inflation. If your investments don't significantly outpace inflation, you're losing purchasing power despite nominal gains. For retirement planning across 30-40 years, understanding real returns is critical. Our calculator uses 113 years of BLS inflation data (1913-2026) to show exactly how inflation erodes your wealth, helping you set realistic return targets. A 3% real return (after inflation) doubles your purchasing power in 24 years.",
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
      <GlobalCompoundInterestPage />
    </>
  )
}
