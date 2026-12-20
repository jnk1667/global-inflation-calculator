import { formatMoney, pppConvert } from "@/lib/calc/ppp"
import { convertWithWorldBank, WORLD_BANK_PPP, type WorldBankPppFile } from "@/lib/ppp/dataset"

export interface PppFaq {
  question: string
  answer: string
}

function salaryExample(data: WorldBankPppFile, to: string, year: number): string {
  const result = convertWithWorldBank(100000, "USA", to, year, "salary")
  if (!result) return "a published World Bank household PPP conversion"
  return `${formatMoney(result.converted, result.toCountry.currency, result.toCountry.currencySymbol)} (${result.to.year} household PPP)`
}

export function buildPppFaqs(data: WorldBankPppFile = WORLD_BANK_PPP): PppFaq[] {
  const year = data.metadata.latestYear
  const count = data.metadata.countryCount
  const uk = salaryExample(data, "GBR", year)
  const canada = salaryExample(data, "CAN", year)
  const germany = salaryExample(data, "DEU", year)
  const australia = salaryExample(data, "AUS", year)
  const japan = salaryExample(data, "JPN", year)
  const swiss = salaryExample(data, "CHE", year)
  const ukHousehold = data.countries.GBR?.latest.privatePpp
  const ukFx = data.countries.GBR?.latest.fx
  const ukGdp = data.countries.GBR?.latest.gdpPpp
  const ukPli = data.countries.GBR?.latest.gdpPli
  const swissPli = data.countries.CHE?.latest.gdpPli

  return [
    {
      question: "What is Purchasing Power Parity (PPP)?",
      answer:
        `Purchasing Power Parity compares currencies by the local cost of a common basket of goods and services. A PPP conversion factor is local currency units per international dollar. If the United Kingdom's ${year} household PPP is about ${ukHousehold != null ? ukHousehold.toFixed(2) : "0.70"}, then £${ukHousehold != null ? ukHousehold.toFixed(2) : "0.70"} buys a similar basket to $1 in the United States.`,
    },
    {
      question: "What salary in the United Kingdom matches $100,000 in the United States?",
      answer: `Using World Bank household consumption PPP (PA.NUS.PRVT.PP) for ${year}, $100,000 in the United States matches about ${uk} in the United Kingdom. That figure is a national average purchasing-power equivalent, not a market-exchange-rate conversion.`,
    },
    {
      question: "How do I convert a US salary to the UK, Canada, Germany, Australia, Japan, or Switzerland?",
      answer: `On the same ${year} household PPP basis, $100,000 in the United States matches about ${uk} in the United Kingdom, ${canada} in Canada, ${germany} in Germany, ${australia} in Australia, ${japan} in Japan, and ${swiss} in Switzerland.`,
    },
    {
      question: "Why is PPP different from the market exchange rate?",
      answer: `Market exchange rates price currencies in financial markets. PPP prices a basket of goods. The United Kingdom's ${year} official exchange rate is about ${ukFx != null ? ukFx.toFixed(2) : "0.76"} pounds per US dollar, while its GDP PPP factor is about ${ukGdp != null ? ukGdp.toFixed(2) : "0.68"} and its GDP price level index is about ${ukPli != null ? ukPli.toFixed(1) : "89.2"} (United States = 100). Switzerland's ${year} GDP price level index is about ${swissPli ?? 112}.`,
    },
    {
      question: "Should I use household PPP or GDP PPP for salaries?",
      answer:
        "Use household/private consumption PPP (PA.NUS.PRVT.PP) for salaries, remote work, and cost-of-living comparisons. Use GDP PPP (PA.NUS.PPP) for macroeconomic comparisons of national output. This calculator defaults to household PPP.",
    },
    {
      question: "What countries does this PPP calculator cover?",
      answer: `The calculator uses World Bank World Development Indicators for ${count} economies, with annual series from 1990 through ${year}. If a requested year is unpublished for a country, the calculator uses that country's latest available year and shows the year on the result.`,
    },
    {
      question: "How is the SaaS regional pricing table calculated?",
      answer:
        "A US base price is multiplied by each country's household PPP conversion factor, then rounded with the selected style (.99 charm prices, nearest whole unit, or raw). Prices stay in local currency and use official World Bank household PPP, not scraped commercial cost-of-living indexes.",
    },
    {
      question: "Where does the data come from?",
      answer:
        "Primary PPP, price-level, and exchange-rate series are World Bank World Development Indicators, licensed CC-BY 4.0. The Big Mac cross-check uses The Economist Big Mac Index dataset, licensed MIT. OECD PPP figures, when shown, are a dated static snapshot.",
    },
  ]
}

export function salaryEquivalentUsd(data: WorldBankPppFile, iso3: string, amount = 100000): number | null {
  const country = data.countries[iso3]
  const factor = country?.latest.privatePpp
  if (!factor) return null
  return pppConvert(amount, 1, factor)
}
