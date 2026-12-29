"use client"

import { useState } from "react"
import { ChartTable } from "./chart-parts"
import { RollingNumber } from "./rolling-number"

type Props = {
  label: string
  value: number
  limit: number
  format?: (value: number) => string
  /** How it's going, in words: "On pace to last until January 8". */
  note?: string
  tone?: "good" | "bad"
}

const RADIUS = 88
const THICK = 22
const LENGTH = Math.PI * RADIUS

/** One number against its limit. Press it and the light goes from what is used to what is left. */
export function Gauge({ label, value, limit, format = (n) => n.toLocaleString("en-US"), note, tone }: Props) {
  const [flipped, setFlipped] = useState(false)
  const over = value > limit
  const left = !over && flipped
  const share = over ? limit / value : limit > 0 ? Math.max(0, value) / limit : 0

  const gap = over ? 10 : 4
  const cut = share <= 0 ? 0 : share >= 1 ? LENGTH : Math.min(LENGTH - THICK - gap, Math.max(THICK, share * LENGTH))
  const arc = (from: number, to: number) => ({ strokeDasharray: `${Math.max(0.01, to - from - THICK)} 999`, strokeDashoffset: -(from + THICK / 2), opacity: to - from < THICK ? 0 : 1 })
  const turn = ((cut + gap / 2) / LENGTH - 1) * Math.PI
  const mark = (r: number) => `${100 + Math.cos(turn) * r} ${100 + Math.sin(turn) * r}`
  const path = `M${100 - RADIUS} 100A${RADIUS} ${RADIUS} 0 0 1 ${100 + RADIUS} 100`
  const line = "transition-[stroke-dasharray,stroke-dashoffset,stroke,opacity] duration-700 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none"

  const face = (
    <>
      <svg viewBox="0 0 200 112" fill="none" strokeWidth={THICK} strokeLinecap="round" className="block h-[round(56cqw,1px)] w-full" aria-hidden="true">
        <path d={path} style={arc(cut ? cut + gap : 0, LENGTH)} className={`${line} ${over ? "stroke-on-ground-alert" : left ? "stroke-on-ground" : "stroke-quiet"}`} />
        <path d={path} style={arc(0, cut)} className={`${line} starting:[stroke-dasharray:.01_999] ${left ? "stroke-on-ground-muted/45" : "stroke-on-ground"}`} />
        {over && <path d={`M${mark(RADIUS - THICK / 2)}L${mark(RADIUS + THICK / 2)}`} strokeWidth="2" className="stroke-on-ground" />}
      </svg>
      <span className="absolute inset-x-0 bottom-[2%] flex flex-col items-center">
        <span className="text-[clamp(32px,17cqw,56px)]">
          <RollingNumber>{format(left ? limit - value : value)}</RollingNumber>
        </span>
        <span className="mt-1.5 flex items-center gap-1.5 text-[16px] leading-6 tracking-[-0.015em] text-on-ground-muted tabular-nums">
          {over ? `${format(value - limit)} over ${format(limit)}` : `${left ? "left" : "used"} of ${format(limit)}`}
          {!over && (
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" className={`transition-transform duration-500 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none ${left ? "-scale-x-100" : ""}`} aria-hidden="true">
              <path d="M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4" />
            </svg>
          )}
        </span>
      </span>
    </>
  )

  return (
    <figure className="@container w-full max-w-80 min-w-0">
      <figcaption className="text-[16px] leading-6 font-medium tracking-[-0.02em]">{label}</figcaption>
      {over ? (
        <div className="relative mt-4">{face}</div>
      ) : (
        <button
          type="button"
          aria-label={`${label}: ${left ? `${format(limit - value)} left` : `${format(value)} used`} of ${format(limit)}. Show what is ${left ? "used" : "left"}.`}
          onClick={() => setFlipped(!flipped)}
          className="relative mt-4 block w-full cursor-pointer rounded-surface outline-none select-none focus-visible:outline-2 focus-visible:outline-offset-6 focus-visible:outline-solid focus-visible:outline-focus"
        >
          {face}
        </button>
      )}
      {note && <p className={`mt-4 text-[16px] leading-6 tracking-[-0.015em] text-pretty ${!tone ? "text-on-ground-muted" : tone === "good" ? "text-on-ground-done" : "text-on-ground-alert"}`}>{note}</p>}
      <ChartTable label={label} head={["Used", "Limit", over ? "Over" : "Left"]} rows={[[format(value), format(limit), format(Math.abs(limit - value))]]} />
    </figure>
  )
}
