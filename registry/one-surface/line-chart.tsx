"use client"

import { useState } from "react"
import { ChartFrame, niceSteps } from "./chart-frame"
import { Scrub } from "./scrub"

export type Point = {
  label: string
  /** Null leaves a gap, for a time with no data. */
  value: number | null
  /** The same moment in the period you compare with. */
  before?: number | null
}

type Props = {
  label: string
  /** Oldest first. */
  points: Point[]
  /** The number at rest, such as the total. Defaults to the latest value. */
  headline?: string
  /** The line under it at rest: "12% more than November". */
  note?: string
  tone?: "good" | "bad"
  /** Names for this period and the one before, such as ["December", "November"]. */
  names?: [string, string]
  format?: (value: number) => string
  /** Shorter numbers for the side. */
  tick?: (value: number) => string
  /** Starts the side at the lowest value instead of zero, for small changes in a big number. */
  close?: boolean
  empty?: string
}

/** How one number moved over time, with the period before it if you have one. */
export function LineChart({ label, points, headline, note, tone, names = ["Now", "Before"], format = (n) => n.toLocaleString("en-US"), tick = format, close, empty = "Nothing to show yet." }: Props) {
  const [picked, setAt] = useState<number>()
  const at = picked === undefined || picked >= points.length ? undefined : picked
  const compared = points.some((p) => p.before != null)
  const steps = niceSteps(points.flatMap((p) => [p.value, p.before]).filter((v) => v != null), !close)
  const low = steps[0]
  const reach = steps.at(-1)! - low

  const x = (i: number) => (points.length > 1 ? (i / (points.length - 1)) * 100 : 100)
  const y = (value: number) => 100 - ((value - low) / reach) * 100
  const say = (value?: number | null) => (value == null ? "No data" : format(value))

  const path = (key: "value" | "before") =>
    points.reduce((d, p, i) => {
      const value = p[key]
      if (value == null) return d
      const place = `${x(i)} ${y(value)}`
      return `${d}${i && points[i - 1][key] != null ? "L" : `M${place}L`}${place}`
    }, "")

  const latest = points.findLastIndex((p) => p.value != null)
  const now = at ?? latest
  const point = points[now]
  const lit = points.length ? x(now) : 100

  const lines = (
    <>
      {compared && <path d={path("before")} vectorEffect="non-scaling-stroke" className="stroke-on-ground-muted/65" />}
      <path d={path("value")} vectorEffect="non-scaling-stroke" strokeWidth="2.5" className="stroke-on-ground" />
    </>
  )

  return (
    <ChartFrame
      label={label}
      headline={at === undefined ? (headline ?? say(point?.value)) : say(point.value)}
      reading={at !== undefined}
      note={at === undefined ? note : `${point.label}${compared ? `, ${say(point.before)} in ${names[1]}` : ""}`}
      tone={tone}
      legend={
        compared
          ? [
              { name: names[0], className: "bg-on-ground" },
              { name: names[1], className: "bg-on-ground-muted/65" },
            ]
          : undefined
      }
      steps={steps}
      tick={tick}
      bottom={points.map((p) => p.label)}
      x={x}
      empty={empty}
      head={compared ? ["When", ...names] : ["When", label]}
      rows={latest < 0 ? [] : points.map((p) => [p.label, say(p.value), ...(compared ? [say(p.before)] : [])])}
    >
      <span className={`absolute inset-y-0 w-px -translate-x-1/2 bg-on-ground/30 transition-opacity duration-150 ${at === undefined ? "opacity-0" : ""}`} style={{ left: `${lit}%` }} />
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`absolute inset-0 size-full overflow-visible transition-opacity duration-150 ${at === undefined ? "opacity-0" : "opacity-35"}`} aria-hidden="true">
        {lines}
      </svg>
      <div
        className={`absolute inset-0 transition-[clip-path] ease-out motion-reduce:transition-none starting:[clip-path:inset(-8px_100%_-8px_-8px)] ${at === undefined ? "duration-700" : "duration-75"}`}
        style={{ clipPath: `inset(-8px ${lit === 100 ? "-8px" : `${100 - lit}%`} -8px -8px)` }}
      >
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-full overflow-visible" aria-hidden="true">
          {lines}
        </svg>
      </div>
      {point?.value != null && (
        <span className="absolute size-2.5 -translate-1/2 rounded-full bg-on-ground outline-3 outline-ground transition-opacity delay-500 duration-200 motion-reduce:transition-none starting:opacity-0" style={{ left: `${lit}%`, top: `${y(point.value)}%` }} />
      )}
      <Scrub label={label} count={points.length} at={at} onMove={setAt} fit="points" read={(i) => `${points[i].label}: ${say(points[i].value)}${compared ? `, ${say(points[i].before)} in ${names[1]}` : ""}`} />
    </ChartFrame>
  )
}
