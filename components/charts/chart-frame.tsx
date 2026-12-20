"use client"

import { useState, type ReactNode } from "react"
import { Camera } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"

interface ChartFrameProps {
  chartId: string
  title: string
  subtitle: string
  filename: string
  children: ReactNode
}

export function ChartFrame({ chartId, title, subtitle, filename, children }: ChartFrameProps) {
  const [screenshotting, setScreenshotting] = useState(false)

  const takeScreenshot = async () => {
    setScreenshotting(true)
    try {
      const element = document.getElementById(chartId)
      if (element) {
        const html2canvas = (await import("html2canvas")).default
        const canvas = await html2canvas(element, {
          backgroundColor: "#ffffff",
          scale: 2,
          useCORS: true,
        })
        const link = document.createElement("a")
        link.download = `${filename}.png`
        link.href = canvas.toDataURL()
        link.click()
      }
    } catch (error) {
      console.error("Screenshot failed:", error)
    } finally {
      setScreenshotting(false)
    }
  }

  return (
    <div className="mb-12">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h2 className="text-2xl font-bold">{title}</h2>
          <p className="text-lg text-muted-foreground mt-2">{subtitle}</p>
        </div>
        <Button onClick={takeScreenshot} disabled={screenshotting} variant="outline" size="sm">
          <Camera className="w-4 h-4 mr-2" />
          {screenshotting ? "Capturing..." : "Screenshot"}
        </Button>
      </div>
      <Card id={chartId}>
        <CardContent className="pt-6">{children}</CardContent>
      </Card>
    </div>
  )
}

export function ChartPlot({ children }: { children: ReactNode }) {
  return <div className="h-64 sm:h-80 md:h-96 mb-6 overflow-hidden">{children}</div>
}

export function ChartExplainer({
  children,
  stats,
  dataThrough,
}: {
  children: ReactNode
  stats?: ReactNode
  dataThrough?: string
}) {
  return (
    <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
      <h4 className="font-semibold mb-2">What This Chart Shows:</h4>
      <div className="text-sm text-gray-600 dark:text-gray-300 mb-3">{children}</div>
      {stats}
      {dataThrough ? (
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-3">{dataThrough}</p>
      ) : null}
    </div>
  )
}

export function StatCard({
  label,
  value,
  hint,
  tone = "blue",
}: {
  label: string
  value: string
  hint?: string
  tone?: "blue" | "red" | "purple" | "orange" | "green" | "yellow"
}) {
  const toneClass = {
    blue: "text-blue-600",
    red: "text-red-600",
    purple: "text-purple-600",
    orange: "text-orange-500",
    green: "text-green-600",
    yellow: "text-yellow-600",
  }[tone]

  return (
    <div className="bg-white dark:bg-gray-700 p-3 rounded">
      <div className={`font-semibold ${toneClass}`}>{label}</div>
      <div className="text-2xl font-bold">{value}</div>
      {hint ? <div className="text-xs text-gray-500">{hint}</div> : null}
    </div>
  )
}

export function PillButton({
  active,
  onClick,
  children,
  color,
  disabled,
}: {
  active: boolean
  onClick: () => void
  children: ReactNode
  color?: string
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
        active
          ? "border-transparent text-white shadow-sm"
          : disabled
            ? "border-gray-200 dark:border-gray-700 text-gray-400 dark:text-gray-600 opacity-50 cursor-not-allowed"
            : "border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-gray-400 dark:hover:border-gray-500"
      }`}
      style={active ? { backgroundColor: color ?? "#2563eb", borderColor: color ?? "#2563eb" } : undefined}
    >
      {children}
    </button>
  )
}

export function ChartSkeleton() {
  return <div className="mb-12 rounded-lg bg-white dark:bg-gray-800 shadow-lg animate-pulse" style={{ minHeight: 704 }} />
}

export function ChartError({ message }: { message: string }) {
  return (
    <div className="mb-12 bg-white dark:bg-gray-800 rounded-lg p-6 shadow-lg">
      <p className="text-sm text-gray-600 dark:text-gray-300">{message}</p>
    </div>
  )
}
