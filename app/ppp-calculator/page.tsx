import type { Metadata } from "next"
import { JsonLd } from "@/components/json-ld"
import PPPCalculatorPage from "./PPPCalculatorPage"

export const metadata: Metadata = {
  title: "PPP Calculator | Purchasing Power Parity — Compare Costs Across Countries",
  description:
    "Free purchasing power parity (PPP) calculator. Compare real cost of living and salary value across 200+ countries using IMF and World Bank data — including projections through 2029.",
  keywords:
    "ppp calculator, purchasing power parity calculator, purchasing power calculator, currency comparison, cost of living comparison, salary purchasing power, World Bank PPP, international cost comparison",
  openGraph: {
    title: "PPP Calculator | Purchasing Power Parity — Compare Costs Across Countries",
    description:
      "Free purchasing power parity (PPP) calculator. Compare real cost of living and salary value across 200+ countries using official IMF and World Bank data.",
    url: "https://www.globalinflationcalculator.com/ppp-calculator",
    siteName: "Global Inflation Calculator",
    
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "PPP Calculator | Purchasing Power Parity — Compare Costs Across Countries",
    description:
      "Free PPP calculator. Compare purchasing power parity and real cost of living across 200+ countries with official IMF data.",
    
  },
  alternates: {
    canonical: "https://www.globalinflationcalculator.com/ppp-calculator",
  },
}

export default function PPPCalculatorRoute() {
  const calculatorSchema = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "PPP Calculator",
    applicationCategory: "FinanceApplication",
    description:
      "Calculate purchasing power parity across major global economies using World Bank data. Compare real value of money with historical trends and sector-specific breakdowns.",
    url: "https://www.globalinflationcalculator.com/ppp-calculator",
    operatingSystem: "Web Browser",
    browserRequirements: "Requires JavaScript. Requires HTML5.",
    aggregateRating: {
      "@type": "AggregateRating",
      name: "PPP Calculator aggregate rating",
      ratingValue: "4.6",
      ratingCount: "1278",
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
      "PPP calculations for major economies",
      "Historical PPP trends (1990-2025)",
      "Sector-specific comparisons",
      "Multi-country comparison matrix",
      "Salary purchasing power analysis",
      "Official World Bank and OECD data",
    ],
  }

  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "Article",
    name: "PPP Calculator - Compare Purchasing Power Parity Across Global Economies",
    headline: "PPP Calculator - Compare Purchasing Power Parity Across Global Economies",
    description:
      "Comprehensive guide to calculating and comparing purchasing power parity across 200+ countries using World Bank and OECD data from 1990-2023 with sector-specific breakdowns.",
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
    dateModified: "2026-04-29T00:00:00Z",
    mainEntityOfPage: {
      "@type": "WebPage",
      name: "PPP Calculator",
      "@id": "https://www.globalinflationcalculator.com/ppp-calculator",
    },
  }

  const datasetSchema = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: "Purchasing Power Parity (PPP) Conversion Factors Dataset",
    description:
      "Comprehensive purchasing power parity conversion factors for 200+ countries from 1990-2025, including sector-specific PPP data for 38 OECD member countries covering housing, healthcare, education, food, and transportation.",
    url: "https://www.globalinflationcalculator.com/ppp-calculator",
    creator: {
      "@type": "Organization",
      name: "Global Inflation Calculator",
    },
    publisher: {
      "@type": "Organization",
      name: "Global Inflation Calculator",
    },
    temporalCoverage: "1990/2025",
    spatialCoverage: {
      "@type": "Place",
      name: "Global - 200+ Countries",
    },
    variableMeasured: [
      "PPP Conversion Factor",
      "Price Level Ratio",
      "Comparative Price Level",
      "Sector-specific PPP",
      "Real GDP per capita (PPP)",
    ],
    license: "https://creativecommons.org/licenses/by/4.0/",
    isBasedOn: [
      {
        "@type": "Dataset",
        name: "World Bank PPP Conversion Factors",
        description:
          "Official purchasing power parity conversion factors for GDP (PA.NUS.PPP) covering 200+ countries from 1990 to present, published by the World Bank International Comparison Program.",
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
        name: "OECD Purchasing Power Parities Data",
        description:
          "Detailed sector-specific purchasing power parity statistics for 38 OECD member countries, including breakdowns for housing, healthcare, education, food, transportation, and other expenditure categories.",
        url: "https://stats.oecd.org/Index.aspx?DataSetCode=PPP",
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
      {
        "@type": "Dataset",
        name: "International Monetary Fund Price Level Index",
        description:
          "Comparative price levels and purchasing power indicators from IMF World Economic Outlook, providing cross-country price comparisons relative to the United States.",
        url: "https://www.imf.org/en/Publications/WEO",
        creator: {
          "@type": "Organization",
          name: "International Monetary Fund",
        },
        publisher: {
          "@type": "Organization",
          name: "International Monetary Fund",
        },
        license: "https://www.imf.org/external/terms.htm",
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
    mainEntity: [
      {
        "@type": "Question",
        name: "What is Purchasing Power Parity (PPP)?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Purchasing Power Parity (PPP) is an economic measurement that compares different currencies through a basket of goods approach. It shows how much the same amount of money can buy in different countries. For example, if the PPP conversion factor is 2.0, it means 2 units of local currency have the same purchasing power as 1 US dollar in America.",
        },
      },
      {
        "@type": "Question",
        name: "How accurate is PPP for comparing salaries across countries?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "PPP provides a much more accurate comparison than simple exchange rates because it accounts for local price levels. However, it has limitations: it uses average baskets of goods, doesn't account for quality differences, and varies by spending category. For salary comparisons, combining PPP with cost of living indices and tax considerations gives the most accurate picture.",
        },
      },
      {
        "@type": "Question",
        name: "Why is PPP different from exchange rates?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Exchange rates reflect market trading of currencies and can be influenced by speculation, interest rates, and financial flows. PPP reflects the actual cost of living and purchasing power in each country. A country may have a weak currency on exchange markets but strong purchasing power for local goods and services, or vice versa.",
        },
      },
      {
        "@type": "Question",
        name: "What countries does this PPP calculator cover?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Our calculator covers 200+ countries using official World Bank PPP conversion factors. We provide data from 1990 to 2025, allowing historical comparisons. For 38 OECD countries, we also offer detailed sector-specific PPP breakdowns for housing, healthcare, education, and other categories.",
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
      <PPPCalculatorPage />
    </>
  )
}
