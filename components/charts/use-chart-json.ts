"use client"

import { useEffect, useState } from "react"
import { fetchChartJson } from "@/lib/charts/chart-fetch"

export function useChartJson<T>(urls: string[]): { data: T[] | null; error: string | null; loading: boolean } {
  const [data, setData] = useState<T[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const key = urls.join("|")

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)

    Promise.all(urls.map((url) => fetchChartJson<T>(url)))
      .then((payload) => {
        if (!cancelled) setData(payload)
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Unable to load chart data")
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
    // urls is represented by a stable joined key
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  return { data, error, loading }
}
