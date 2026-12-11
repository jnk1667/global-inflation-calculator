"use client"

import { Tooltip as RechartsTooltip, type TooltipProps } from "recharts"

type LooseTooltipProps = Omit<TooltipProps<number, string>, "formatter" | "labelFormatter"> & {
  formatter?: (value: any, name: any, item?: any, index?: any, payload?: any) => any
  labelFormatter?: (label: any, payload?: any) => any
}

/** Recharts 3 tooltip props are stricter than the formatters this app already uses. */
export function Tooltip(props: LooseTooltipProps) {
  return <RechartsTooltip {...(props as any)} />
}
