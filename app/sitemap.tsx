import type { MetadataRoute } from "next"
import { getSiteUrl } from "@/lib/site-url"
import { dataLastUpdatedIso } from "@/lib/data-coverage"

const dataModified = new Date(dataLastUpdatedIso)
/** Last content commit that was not a CPI refresh. Kept stable so lastmod is not the build clock. */
const staticModified = new Date("2026-12-11T14:36:15.000Z")

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getSiteUrl()

  return [
    {
      url: baseUrl,
      lastModified: dataModified,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${baseUrl}/salary-calculator`,
      lastModified: dataModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/salary-calculator/regional-cost-of-living`,
      lastModified: dataModified,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/retirement-calculator`,
      lastModified: dataModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/deflation-calculator`,
      lastModified: dataModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/shrinkflation-calculator`,
      lastModified: dataModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/legacy-planner`,
      lastModified: dataModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/student-loan-calculator`,
      lastModified: dataModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/mortgage-calculator`,
      lastModified: dataModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/home-affordability-calculator/inflation-adjusted`,
      lastModified: dataModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/auto-loan-calculator`,
      lastModified: dataModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/emergency-fund-calculator`,
      lastModified: dataModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/budget-calculator`,
      lastModified: dataModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/roi-calculator`,
      lastModified: dataModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/ppp-calculator`,
      lastModified: dataModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/insurance-inflation-calculator`,
      lastModified: dataModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/global-net-worth-calculator`,
      lastModified: dataModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/global-compound-interest`,
      lastModified: dataModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/investment-race-calculator`,
      lastModified: dataModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/energy-inflation-calculator`,
      lastModified: dataModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/skimpflation-calculator`,
      lastModified: dataModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/sneakflation-calculator`,
      lastModified: dataModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/dateflation-calculator`,
      lastModified: dataModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/subscription-inflation-calculator`,
      lastModified: dataModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/lifestyle-inflation-calculator`,
      lastModified: dataModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/education-inflation-calculator`,
      lastModified: dataModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/charts`,
      lastModified: dataModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/about`,
      lastModified: staticModified,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${baseUrl}/accessibility`,
      lastModified: staticModified,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/llms.txt`,
      lastModified: dataModified,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${baseUrl}/llms-full.txt`,
      lastModified: dataModified,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${baseUrl}/sitemap.xml`,
      lastModified: dataModified,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${baseUrl}/privacy`,
      lastModified: staticModified,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${baseUrl}/terms`,
      lastModified: staticModified,
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ]
}
