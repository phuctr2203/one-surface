"use client"

import { useState } from "react"
import { addDays, dayFormat, monthOf, readDay } from "./calendar"
import { ChartEmpty, ChartHead, ChartTable, Reader, useBox } from "./chart-parts"

type Props = {
  label: string
  /** Days with something in them, as { day: "2026-12-24", value: 14 }. Missing days count as none. */
  days: { day: string; value: number }[]
  /** The last day on show. Defaults to the latest one you give. */
  end?: string
  /** The number at rest. Defaults to the total. */
  headline?: string
  note?: string
  format?: (value: number) => string
  locale?: string
  /** 1 is Monday, 0 is Sunday. */
  weekStart?: 0 | 1
  empty?: string
}

const SMALLEST = 17
const LARGEST = 24
const SIDE = 44

/** A year of days as dots that grow with the amount. Point at one to read it, and the run of busy days it belongs to lights up. */
export function ActivityHeatmap({ label, days, end, headline, note, format = (n) => n.toLocaleString("en-US"), locale = "en-US", weekStart = 1, empty = "Each day will show here as a dot." }: Props) {
  const { ref, width } = useBox<HTMLDivElement>()
  const [picked, setPicked] = useState<string>()

  if (!days.length) return <ChartEmpty label={label}>{empty}</ChartEmpty>

  const amounts = new Map(days.map((d) => [d.day, d.value]))
  const last = end ?? days.reduce((a, d) => (d.day > a ? d.day : a), days[0].day)
  const weeks = width ? Math.max(4, Math.min(53, Math.floor((width - SIDE) / SMALLEST))) : 53
  const cell = Math.min(LARGEST, (width - SIDE) / weeks)
  const first = addDays(last, -((readDay(last).getUTCDay() - weekStart + 7) % 7) - (weeks - 1) * 7)
  const shown = Array.from({ length: weeks * 7 }, (_, i) => addDays(first, i)).filter((d) => d <= last)
  const top = Math.max(...shown.map((d) => amounts.get(d) ?? 0), Number.MIN_VALUE)
  const total = shown.reduce((sum, d) => sum + (amounts.get(d) ?? 0), 0)

  const at = picked === undefined ? -1 : shown.indexOf(picked)
  const busy = (i: number) => (amounts.get(shown[i]) ?? 0) > 0
  let from = at
  let to = at
  if (at >= 0 && busy(at)) {
    while (busy(from - 1)) from--
    while (busy(to + 1)) to++
  }

  const text = (day: string, options: Intl.DateTimeFormatOptions) => dayFormat(locale, options).format(readDay(day))
  const name = (day: string) => text(day, { weekday: "long", month: "long", day: "numeric" })
  const place = (i: number) => ({ cx: (Math.floor(i / 7) + 0.5) * cell, cy: ((i % 7) + 0.5) * cell })
  const run = to > from ? `, day ${at - from + 1} of ${to - from + 1} in a row` : ""

  const months = shown.filter((d, i) => d.endsWith("-01") && Math.floor(i / 7) <= weeks - 2)
  const byMonth = [...new Set(shown.map(monthOf))].map((m) => {
    const own = shown.filter((d) => monthOf(d) === m)
    const best = own.reduce((a, d) => ((amounts.get(d) ?? 0) > (amounts.get(a) ?? 0) ? d : a), own[0])
    return [text(`${m}-01`, { month: "long", year: "numeric" }), format(own.reduce((sum, d) => sum + (amounts.get(d) ?? 0), 0)), `${name(best)}, ${format(amounts.get(best) ?? 0)}`]
  })

  return (
    <figure className="@container w-full min-w-0">
      <ChartHead label={label} headline={at < 0 ? (headline ?? format(total)) : format(amounts.get(shown[at]) ?? 0)} reading={at >= 0} note={at < 0 ? (note ?? `Since ${text(first, { month: "long", day: "numeric", year: "numeric" })}`) : `${name(shown[at])}${run}`} />
      <div ref={ref} className="mt-6 text-[14px] leading-5 tracking-[-0.01em] text-on-ground-muted" style={{ minHeight: 7 * SMALLEST + 36 }}>
        {width > 0 && (
          <>
            <div className="relative" style={{ width: weeks * cell, height: 7 * cell }}>
              <svg width={weeks * cell} height={7 * cell} className="block overflow-visible" aria-hidden="true">
                {shown.map((d, i) => {
                  const size = Math.sqrt(Math.max(0, amounts.get(d) ?? 0) / top)
                  const lit = at >= 0 && i >= from && i <= to
                  return (
                    <circle
                      key={d}
                      {...place(i)}
                      r={size ? cell * (0.16 + size * 0.34) : 1.5}
                      fill={lit ? "var(--on-ground)" : size ? `color-mix(in srgb, var(--on-ground) ${Math.round(38 + size * 62)}%, var(--ground))` : "var(--on-ground-muted)"}
                      style={{ transition: `scale 600ms cubic-bezier(.22,1,.36,1) ${Math.floor(i / 7) * 9}ms, fill 150ms, opacity 150ms` }}
                      className={`origin-center [transform-box:fill-box] motion-reduce:transition-none! starting:scale-0 ${size ? "" : "opacity-60"} ${at >= 0 && !lit ? "opacity-30!" : ""}`}
                    />
                  )
                })}
                {at >= 0 && <circle {...place(at)} r={cell / 2 + 3} fill="none" stroke="var(--on-ground)" strokeWidth="2" />}
              </svg>
              {[1, 3, 5].map((row) => (
                <span key={row} aria-hidden="true" className="absolute left-full w-11 -translate-y-1/2 text-right" style={{ top: ((row - weekStart + 7) % 7) * cell + cell / 2 }}>
                  {text(addDays("2026-12-20", row), { weekday: "short" })}
                </span>
              ))}
              <Reader
                label={label}
                count={shown.length}
                at={at < 0 ? undefined : at}
                onMove={(i) => setPicked(i === undefined ? undefined : shown[i])}
                read={(i) => `${name(shown[i])}: ${format(amounts.get(shown[i]) ?? 0)}${i === at ? run : ""}`}
                find={(x, y) => Math.floor(x * weeks) * 7 + Math.floor(y * 7)}
                across={7}
                down={1}
                className="-inset-0.5"
              />
            </div>
            <div aria-hidden="true" className="relative mt-4 h-5">
              {months.map((d) => (
                <span key={d} className={`absolute transition-colors duration-150 ${at >= 0 && monthOf(shown[at]) === monthOf(d) ? "text-on-ground" : ""}`} style={{ left: Math.floor(shown.indexOf(d) / 7) * cell }}>
                  {text(d, { month: "short" })}
                </span>
              ))}
            </div>
          </>
        )}
      </div>
      <ChartTable label={label} head={["Month", "Total", "Busiest day"]} rows={byMonth} />
    </figure>
  )
}
