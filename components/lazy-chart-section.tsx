"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"

interface LazyChartSectionProps {
  chartId: string
  minHeight?: number
  children: ReactNode
}

export function LazyChartSection({ chartId, minHeight = 720, children }: LazyChartSectionProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const node = containerRef.current
    if (!node) return

    if (typeof IntersectionObserver === "undefined") {
      setVisible(true)
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { rootMargin: "320px 0px" },
    )

    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  return (
    <div
      ref={containerRef}
      id={visible ? undefined : chartId}
      style={{ minHeight: visible ? undefined : minHeight }}
    >
      {visible ? (
        children
      ) : (
        <div className="mb-12" aria-hidden="true">
          <div className="h-8 w-72 max-w-full rounded bg-gray-200 dark:bg-gray-700 animate-pulse mb-4" />
          <div
            className="rounded-lg bg-white dark:bg-gray-800 shadow-lg animate-pulse"
            style={{ height: Math.max(minHeight - 56, 420) }}
          />
        </div>
      )}
    </div>
  )
}
