"use client"

import { useState } from "react"
import { Reader } from "./chart-parts"

type Props = {
  /** What is being read, such as "Orders, last 14 days". */
  label: string
  /** Oldest first. */
  points: { label: string; value: number }[]
  /** Bars for separate amounts, a line for something that moves. */
  shape?: "line" | "bars"
  format?: (value: number) => string
  /** The word after the number at rest, such as "today". While reading it says when. */
  note?: string
  /** Puts the number after the drawing, so both line up down a list of rows. */
  end?: boolean
}

/** A drawing as tall as a word, with its number beside it. Touch it and it stands up to be read. */
export function Sparkline({ label, points, shape = "line", format = (n) => n.toLocaleString("en-US"), note, end }: Props) {
  const [picked, setAt] = useState<number>()
  const count = points.length
  const at = picked === undefined || picked >= count ? undefined : picked
  const values = points.map((p) => p.value)
  const low = Math.min(...values, shape === "bars" ? 0 : Infinity)
  const reach = Math.max(...values, shape === "bars" ? 0 : -Infinity) - low
  const x = (i: number) => (i / (count - 1)) * 100
  const y = (value: number) => (reach ? 100 - ((value - low) / reach) * 100 : 50)
  const now = at ?? count - 1
  const reading = at !== undefined

  const number = count ? format(values[now]) : "None yet"
  const longest = (words: string[]) => words.reduce((a, b) => (b.length > a.length ? b : a), "")
  const words = end ? (
    <span className="relative inline-block min-w-[3.4em] text-right tabular-nums">
      <span className={`block font-medium transition-transform duration-300 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none ${reading ? "-translate-y-2.5" : ""}`}>{number}</span>
      <span aria-hidden="true" className={`absolute top-1/2 right-0 mt-0.5 text-[14px] leading-5 font-normal tracking-[-0.01em] text-on-ground-muted transition-opacity duration-150 ${reading ? "" : "opacity-0"}`}>
        {points[now]?.label}
      </span>
    </span>
  ) : (
    <span className="inline-grid tabular-nums">
      <span aria-hidden="true" className="invisible -mr-[.4em] h-0 whitespace-nowrap">
        {longest(values.map(format))}
        <span className="pl-[.3em]">{longest(points.map((p) => p.label))}</span>
      </span>
      <span className="whitespace-nowrap">
        <span className="font-medium">{number}</span>
        {(reading || note) && count > 0 && <span className="pl-[.3em] text-on-ground-muted">{reading ? points[at].label : note}</span>}
      </span>
    </span>
  )
  if (count < 2) return words

  const line = <polyline points={points.map((p, i) => `${x(i)},${y(p.value)}`).join(" ")} vectorEffect="non-scaling-stroke" />
  const drawing = (
    <span className={`relative inline-block h-[1.5em] w-[4.5em] shrink-0 self-center ${end ? "" : "mx-[.35em]"}`}>
      <span aria-hidden="true" className={`absolute inset-x-0 bottom-[.3em] h-[.9em] origin-bottom transition-[height,bottom] duration-300 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none ${reading ? "bottom-[.05em]! h-[1.4em]!" : ""}`}>
        {shape === "line" ? (
          <>
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" fill="none" stroke="var(--on-ground)" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={`absolute inset-0 size-full overflow-visible transition-opacity duration-150 ${reading ? "opacity-35" : "opacity-0"}`}>
              {line}
            </svg>
            <span className={`absolute inset-0 transition-[clip-path] ease-out motion-reduce:transition-none starting:[clip-path:inset(-4px_100%_-4px_-4px)] ${reading ? "duration-75" : "duration-700"}`} style={{ clipPath: `inset(-4px ${x(now) === 100 ? "-4px" : `${100 - x(now)}%`} -4px -4px)` }}>
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" fill="none" stroke="var(--on-ground)" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="size-full overflow-visible">
                {line}
              </svg>
            </span>
            <span className="absolute size-1.75 -translate-1/2 rounded-full bg-on-ground outline-2 outline-ground transition-opacity delay-500 duration-200 motion-reduce:transition-none starting:opacity-0" style={{ left: `${x(now)}%`, top: `${y(values[now])}%` }} />
          </>
        ) : (
          <span className="flex h-full items-end gap-px">
            {points.map((p, i) => (
              <span
                key={i}
                className={`min-w-0 flex-1 origin-bottom rounded-[1px] transition-[scale,background-color] duration-300 ease-out motion-reduce:transition-none starting:scale-y-0 ${i === now ? "bg-on-ground" : "bg-on-ground-muted/60"}`}
                style={{ height: reach ? `max(2px, ${((p.value - low) / reach) * 100}%)` : 2 }}
              />
            ))}
          </span>
        )}
      </span>
      <Reader
        label={label}
        count={count}
        at={at}
        onMove={setAt}
        read={(i) => `${points[i].label}: ${format(values[i])}`}
        find={(part) => (shape === "line" ? Math.round(part * (count - 1)) : Math.floor(part * count))}
        className="inset-x-0 top-1/2 h-11 -translate-y-1/2 focus-visible:outline-offset-0!"
      />
    </span>
  )

  if (end)
    return (
      <span className="inline-flex items-center gap-3 whitespace-nowrap">
        {drawing}
        {words}
      </span>
    )
  return (
    <span className="inline-flex max-w-full flex-wrap items-baseline">
      {words}
      {drawing}
    </span>
  )
}
