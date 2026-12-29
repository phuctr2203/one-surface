"use client"

import { useId } from "react"

type Props = {
  label: string
  /** From 0 to 1. Omit when you can't tell how long it will take. */
  value?: number
  /** What is left or used, in words: "12 of 40 files". */
  detail?: string
  /** Use done when it has finished, and alert when it stopped or is nearly full. */
  tone?: "plain" | "done" | "alert"
}

/** How far along something is, or how much of a limit is used. */
export function Progress({ label, value, detail, tone = "plain" }: Props) {
  const id = useId()
  const part = value === undefined ? undefined : Math.min(1, Math.max(0, value))
  const fill = { plain: "bg-on-ground", done: "bg-on-ground-done", alert: "bg-on-ground-alert" }[tone]
  return (
    <div className="w-full">
      <div className="flex justify-between gap-4 text-[16px] leading-6 tracking-[-0.02em]">
        <span id={id} className="font-medium">
          {label}
        </span>
        {part !== undefined && <span className="tabular-nums">{Math.round(part * 100)}%</span>}
      </div>
      <div
        role="progressbar"
        aria-labelledby={id}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={part === undefined ? undefined : Math.round(part * 100)}
        aria-valuetext={detail}
        className="mt-2 h-2 overflow-hidden rounded-full bg-quiet"
      >
        <div
          className={`h-full rounded-full transition-[width,background-color] duration-500 ease-out motion-reduce:transition-none ${fill} ${part === undefined ? "w-1/3 animate-travel motion-reduce:w-full motion-reduce:animate-pulse" : ""}`}
          style={part === undefined ? undefined : { width: part ? `max(8px, ${part * 100}%)` : 0 }}
        />
      </div>
      {detail && <p className={`mt-2 text-[14px] leading-5 tracking-[-0.01em] tabular-nums ${tone === "alert" ? "text-on-ground-alert" : "text-on-ground-muted"}`}>{detail}</p>}
    </div>
  )
}
