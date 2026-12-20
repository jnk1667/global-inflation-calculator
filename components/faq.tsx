"use client"

import { useState, useEffect, useRef } from "react"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { HelpCircle } from "lucide-react"
import { getCachedContent } from "@/lib/cached-content"

interface FAQItem {
  id: string
  question: string
  answer: string
  category: string
  tags: string[]
}

interface StaticFAQ {
  id?: string
  question: string
  answer: string
}

interface FAQProps {
  category?: string
  limit?: number
  title?: string
  items?: StaticFAQ[]
}

function normalizeFaqItems(raw: unknown, category?: string): FAQItem[] {
  const list = Array.isArray(raw)
    ? raw
    : raw && typeof raw === "object" && Array.isArray((raw as { faqs?: unknown }).faqs)
      ? (raw as { faqs: unknown[] }).faqs
      : []

  return list
    .map((item, index) => {
      if (!item || typeof item !== "object") return null
      const faq = item as Partial<FAQItem>
      if (!faq.question || !faq.answer) return null
      return {
        id: faq.id || String(index + 1),
        question: faq.question,
        answer: faq.answer,
        category: faq.category || category || "general",
        tags: Array.isArray(faq.tags) ? faq.tags : [],
      }
    })
    .filter((item): item is FAQItem => item !== null)
}

async function loadLocalFaqFallback(category?: string): Promise<FAQItem[]> {
  try {
    const response = await fetch("/data/faqs.json")
    if (response.ok) {
      const localFaqs = normalizeFaqItems(await response.json(), category)
      if (localFaqs.length > 0) return localFaqs
    }
  } catch {
    // Fall through to in-component defaults
  }

  if (category && typeof category === "string") {
    const matched = defaultFAQs.filter((faq) => faq.category === category)
    if (matched.length > 0) return matched
  }

  return defaultFAQs
}

const defaultFAQs: FAQItem[] = [
  {
    id: "1",
    question: "Will Inflation ever go down?",
    answer:
      "Inflation rates can decrease (called disinflation) or even become negative (deflation), but this is relatively rare in modern economies. Central banks typically target a low, positive inflation rate (around 2%) as it indicates healthy economic growth.",
    category: "economics",
    tags: ["deflation", "trends", "economics"],
  },
  {
    id: "2",
    question: "How often is the data updated?",
    answer:
      "We update our inflation data monthly when new official statistics are released by government agencies. Historical data is also reviewed and corrected when revisions are published by central banks and statistical offices.",
    category: "data",
    tags: ["updates", "frequency", "data sources"],
  },
  {
    id: "3",
    question: "How accurate is your inflation data?",
    answer:
      "Our calculations are based on official government data from central banks and statistical agencies. However, inflation affects different goods and services differently, so individual experiences may vary from the national average.",
    category: "accuracy",
    tags: ["accuracy", "data quality", "limitations"],
  },
  {
    id: "4",
    question: "Why Inflation happens?",
    answer:
      "Inflation occurs due to various factors including increased demand for goods and services, rising production costs, monetary policy decisions, supply chain disruptions, and changes in consumer behavior. It's a complex economic phenomenon with multiple contributing factors.",
    category: "economics",
    tags: ["causes", "economics", "monetary policy"],
  },
  {
    id: "5",
    question: "What is Purchasing Power Parity (PPP)?",
    answer:
      "Purchasing Power Parity is an economic theory that compares different countries' currencies through a 'basket of goods' approach. It suggests that exchange rates should adjust so that identical goods cost the same in different countries when prices are converted to a common currency.",
    category: "concepts",
    tags: ["PPP", "definition", "economics"],
  },
]

function staticFaqItems(items: StaticFAQ[], category?: string): FAQItem[] {
  return items.map((item, index) => ({
    id: item.id || String(index),
    question: item.question,
    answer: item.answer,
    category: category || "general",
    tags: [],
  }))
}

export default function FAQ({ category, limit, title, items }: FAQProps) {
  const heading = title || "Frequently Asked Questions"
  const [faqs, setFaqs] = useState<FAQItem[]>(() => (items ? staticFaqItems(items, category) : []))
  const [loading, setLoading] = useState(!items)
  const [error, setError] = useState<string | null>(null)
  
  // Stabilize category and limit to prevent unnecessary refetches
  const stableCategory = useRef(category)
  const stableLimit = useRef(limit)
  
  // Only update refs if values actually changed
  if (stableCategory.current !== category) {
    stableCategory.current = category
  }
  if (stableLimit.current !== limit) {
    stableLimit.current = limit
  }

  const staticItemsKey = items?.map((item) => `${item.id ?? ""}:${item.question}:${item.answer}`).join("\n") ?? ""

  useEffect(() => {
    if (items) {
      setFaqs(staticFaqItems(items, category))
      setLoading(false)
      return
    }

    const loadFAQs = async () => {
      try {
        setLoading(true)
        setError(null)

        // Create cache key based on category
        const cacheKey = `faq_${category || "all"}_${limit || "all"}`

        // Use cached content with 24-hour expiry to reduce edge requests
        const data = await getCachedContent(cacheKey, async () => {
          // Try to fetch from API first
          const url = category ? `/api/faqs?category=${encodeURIComponent(category)}` : "/api/faqs"

          try {
            const response = await fetch(url)

            if (response.ok) {
              const apiData = await response.json()
              if (Array.isArray(apiData) && apiData.length > 0) {
                return apiData
              }
            }
          } catch {
            // API unreachable — use local fallback below
          }

          return loadLocalFaqFallback(category)
        })

        // Apply limit after caching
        const limitedData = typeof limit === "number" && limit > 0 ? data.slice(0, limit) : data
        setFaqs(limitedData)
      } catch (err) {
        console.error("Error loading FAQs:", err)
        setError("Failed to load FAQ data")
        setFaqs([])
      } finally {
        setLoading(false)
      }
    }

    loadFAQs()
    // staticItemsKey tracks the FAQ copy. The items array itself is often inline.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, limit, staticItemsKey])

  if (loading) {
    return (
      <div className="space-y-4" style={{ minHeight: "280px", contain: "layout" }}>
        <div>
          <h3 className="flex items-center gap-2 text-lg font-semibold mb-2">
            <HelpCircle className="h-5 w-5" />
            {heading}
          </h3>
          <p className="text-sm text-muted-foreground mb-4">Common questions about inflation and our calculator</p>
        </div>
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse">
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4 mb-2"></div>
              <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="space-y-4">
        <div>
          <h3 className="flex items-center gap-2 text-lg font-semibold mb-2">
            <HelpCircle className="h-5 w-5" />
            {heading}
          </h3>
          <p className="text-sm text-muted-foreground mb-4">Common questions about inflation and our calculator</p>
        </div>
        <div className="text-center text-red-600 dark:text-red-400 py-8">
          <p>{error}</p>
          <p className="text-sm mt-2">Please try refreshing the page.</p>
        </div>
      </div>
    )
  }

  if (faqs.length === 0) {
    return (
      <div className="space-y-4">
        <div>
          <h3 className="flex items-center gap-2 text-lg font-semibold mb-2">
            <HelpCircle className="h-5 w-5" />
            {heading}
          </h3>
          <p className="text-sm text-muted-foreground mb-4">Common questions about inflation and our calculator</p>
        </div>
        <div className="text-center text-gray-500 dark:text-gray-400 py-8">
          <p>No FAQ items found for the selected category.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4" style={{ minHeight: "280px", contain: "layout" }}>
      <div>
        <h3 className="flex items-center gap-2 text-lg font-semibold mb-2">
          <HelpCircle className="h-5 w-5" />
          Frequently Asked Questions
        </h3>
        <p className="text-sm text-muted-foreground mb-4">Common questions about inflation and our calculator</p>
      </div>

      <Accordion type="single" collapsible className="w-full">
        {faqs.map((faq) => (
          <AccordionItem key={faq.id} value={faq.id}>
            <AccordionTrigger className="text-left">{faq.question}</AccordionTrigger>
            <AccordionContent>
              <p className="text-sm text-foreground/90">{faq.answer}</p>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  )
}
