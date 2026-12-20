import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { formatMoney, formatPppNumber } from "@/lib/calc/ppp"
import { rankingRows } from "@/lib/ppp/dataset"
import { buildPppFaqs, salaryEquivalentUsd } from "@/lib/ppp/faqs"
import type { WorldBankPppFile } from "@/lib/ppp/dataset"

const FEATURED = ["USA", "IND", "GBR", "CAN", "AUS", "DEU", "FRA", "JPN", "CHE", "CHN", "BRA", "KOR", "SGP", "ARE", "NZL", "MEX", "ZAF", "NLD", "SWE", "ITA", "ESP", "IRL", "NOR", "POL", "TUR", "IDN", "SAU", "ARG", "THA", "MYS", "PHL", "VNM", "EGY", "NGA", "PAK", "BGD", "COL", "CHL", "ISR", "HKG"]

const WORKED = [
  { iso3: "IND", label: "India" },
  { iso3: "GBR", label: "United Kingdom" },
  { iso3: "CAN", label: "Canada" },
  { iso3: "DEU", label: "Germany" },
  { iso3: "AUS", label: "Australia" },
  { iso3: "JPN", label: "Japan" },
  { iso3: "CHE", label: "Switzerland" },
] as const

export function PppSsrContent({ data }: { data: WorldBankPppFile }) {
  const year = data.metadata.latestYear
  const rows = rankingRows(year, "salary")
    .filter((row) => FEATURED.includes(row.iso3) || row.iso3 === "USA")
    .sort((a, b) => FEATURED.indexOf(a.iso3) - FEATURED.indexOf(b.iso3))
    .slice(0, 40)
  const faqs = buildPppFaqs(data)

  return (
    <div className="space-y-8 mt-12">
      <Card className="shadow-xl border-0 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm">
        <CardHeader>
          <CardTitle>{year} Global PPP Reference Table</CardTitle>
          <CardDescription>
            Official World Bank household PPP, GDP PPP, market exchange rates, and price levels for major economies.
            {" "}
            {data.metadata.countryCount} economies are covered in the full dataset. License: {data.metadata.license}.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-gray-100 dark:bg-gray-800">
                  <th className="text-left p-3 font-semibold">Country</th>
                  <th className="text-left p-3 font-semibold">Currency</th>
                  <th className="text-right p-3 font-semibold">Household PPP</th>
                  <th className="text-right p-3 font-semibold">GDP PPP</th>
                  <th className="text-right p-3 font-semibold">Market FX</th>
                  <th className="text-right p-3 font-semibold">Price Level Index</th>
                  <th className="text-right p-3 font-semibold">$100,000 US Salary Equivalent</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, idx) => {
                  const country = data.countries[row.iso3]
                  const salary = salaryEquivalentUsd(data, row.iso3)
                  return (
                    <tr
                      key={row.iso3}
                      className={`border-t border-gray-200 dark:border-gray-700 ${idx % 2 === 0 ? "bg-white dark:bg-gray-900" : "bg-gray-50 dark:bg-gray-800/50"}`}
                    >
                      <td className="p-3 font-medium">
                        {country.flag} {country.name}
                      </td>
                      <td className="p-3">{country.currency}</td>
                      <td className="p-3 text-right font-mono">{row.householdPpp != null ? formatPppNumber(row.householdPpp, 4) : "—"}</td>
                      <td className="p-3 text-right font-mono">{row.gdpPpp != null ? formatPppNumber(row.gdpPpp, 4) : "—"}</td>
                      <td className="p-3 text-right font-mono">{row.fx != null ? formatPppNumber(row.fx, 4) : "—"}</td>
                      <td className="p-3 text-right font-mono">{row.pli != null ? formatPppNumber(row.pli, 1) : "—"}</td>
                      <td className="p-3 text-right font-mono">
                        {salary != null ? formatMoney(salary, country.currency, country.currencySymbol) : "—"}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-3">
            Source: {data.metadata.attribution} Household PPP is PA.NUS.PRVT.PP. GDP PPP is PA.NUS.PPP. Market FX is PA.NUS.FCRF.
            Price Level Index is PA.NUS.PRVT.PLI (United States = 100). Download{" "}
            <a href="/data/worldbank-ppp.json" className="text-blue-600 hover:underline">
              /data/worldbank-ppp.json
            </a>
            .
          </p>
        </CardContent>
      </Card>

      <Card className="shadow-xl border-0 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm">
        <CardHeader>
          <CardTitle>Worked salary examples: $100,000 in the United States ({year})</CardTitle>
          <CardDescription>
            Household consumption PPP equivalents for the most common relocation and remote-work comparisons.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-gray-700 dark:text-gray-300">
          {WORKED.map((item) => {
            const country = data.countries[item.iso3]
            const salary = salaryEquivalentUsd(data, item.iso3)
            const gdp = country?.latest.gdpPpp
            const fx = country?.latest.fx
            const pli = country?.latest.privatePli
            if (!country || salary == null) return null
            return (
              <p key={item.iso3}>
                <strong>
                  US→{item.label}:
                </strong>{" "}
                $100,000 in the United States matches about {formatMoney(salary, country.currency, country.currencySymbol)} in{" "}
                {country.name} using {year} household PPP
                {country.latest.privatePpp != null ? ` (${formatPppNumber(country.latest.privatePpp, 4)} ${country.currency} per international $)` : ""}.
                GDP PPP is {gdp != null ? formatPppNumber(gdp, 4) : "unavailable"}, the official exchange rate is{" "}
                {fx != null ? formatPppNumber(fx, 4) : "unavailable"} {country.currency} per US$, and the household price level index is{" "}
                {pli != null ? formatPppNumber(pli, 1) : "unavailable"}.{" "}
                <Link
                  href={`/ppp-calculator?from=USA&to=${item.iso3}&amount=100000&year=${year}&mode=salary`}
                  className="text-blue-600 hover:underline"
                >
                  Open this comparison
                </Link>
                .
              </p>
            )
          })}
        </CardContent>
      </Card>

      <Card className="shadow-xl border-0 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm">
        <CardHeader>
          <CardTitle>PPP Calculator FAQ</CardTitle>
          <CardDescription>Answers that match the structured FAQ data on this page.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {faqs.map((faq) => (
            <div key={faq.question}>
              <h3 className="font-semibold text-gray-900 dark:text-white">{faq.question}</h3>
              <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">{faq.answer}</p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
