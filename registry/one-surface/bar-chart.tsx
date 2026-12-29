"use client"

import { useState } from "react"
import { ChartFrame, niceSteps } from "./chart-frame"
import { Scrub } from "./scrub"

export type Bar = { label: string; value: number }

type Props = {
  label: string
  /** In order of time, or another order that means something. */
  bars: Bar[]
  /** The number at rest, such as the total. Defaults to the last bar. */
  headline?: string
  note?: string
  tone?: "good" | "bad"
  format?: (value: number) => string
  /** Shorter numbers for the side. */
  tick?: (value: number) => string
  empty?: string
}

/** Separate amounts side by side, such as sales per month. The last bar is lit until you point at another. */
export function BarChart({ label, bars, headline, note, tone, format = (n) => n.toLocaleString("en-US"), tick = format, empty = "Nothing to show yet." }: Props) {
  const [picked, setAt] = useState<number>()
  const at = picked === undefined || picked >= bars.length ? undefined : picked
  const steps = niceSteps(bars.map((b) => b.value))
  const low = steps[0]
  const reach = steps.at(-1)! - low
  const zero = (-low / reach) * 100
  const now = at ?? bars.length - 1

  return (
    <ChartFrame
      label={label}
      headline={at === undefined ? (headline ?? format(bars[now]?.value ?? 0)) : format(bars[at].value)}
      reading={at !== undefined}
      note={at === undefined ? note : bars[at].label}
      tone={tone}
      steps={steps}
      tick={tick}
      bottom={bars.map((b) => b.label)}
      x={(i) => ((i + 0.5) / bars.length) * 100}
      empty={empty}
      head={["Name", label]}
      rows={bars.map((b) => [b.label, format(b.value)])}
    >
      <div className="absolute inset-0 flex">
        {bars.map((b, i) => (
          <span key={i} className="relative min-w-0 flex-1">
            <span
              className={`absolute left-1/2 w-[min(24px,calc(100%-2px))] -translate-x-1/2 transition-[height,scale,background-color] duration-500 ease-out motion-reduce:transition-none starting:scale-y-0 ${b.value < 0 ? "origin-top rounded-b" : "origin-bottom rounded-t"} ${i === now ? "bg-on-ground" : "bg-[color-mix(in_srgb,var(--on-ground-muted)_55%,var(--ground))]"}`}
              style={{
                height: b.value ? `max(2px, ${(Math.abs(b.value) / reach) * 100}%)` : 0,
                transitionDuration: at === undefined ? undefined : "120ms",
                ...(b.value < 0 ? { top: `${100 - zero}%` } : { bottom: `${zero}%` }),
              }}
            />
          </span>
        ))}
      </div>
      <Scrub label={label} count={bars.length} at={at} onMove={setAt} read={(i) => `${bars[i].label}: ${format(bars[i].value)}`} />
    </ChartFrame>
  )
}
