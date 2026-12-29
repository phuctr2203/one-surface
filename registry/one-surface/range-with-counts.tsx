"use client"

import { useId, useRef, useState, type PointerEvent } from "react"
import { FieldNote, noteId } from "./field"
import { RollingNumber } from "./rolling-number"

const END = 24

type Props = {
  label: string
  /** The value of every item, such as the price of each home. */
  items: number[]
  value: [number, number]
  onChange: (value: [number, number]) => void
  min?: number
  max?: number
  step?: number
  /** One and many: ["home", "homes"]. */
  noun?: [string, string]
  /** How a value reads, such as (n) => `$${n}`. */
  format?: (value: number) => string
  hint?: string
}

/** Two ends to pull over bars that show how many things sit at each value. The bars change color exactly at the edges. */
export function RangeWithCounts({ label, items, value, onChange, step = 1, min = items.length ? Math.floor(Math.min(...items) / step) * step : 0, max = Math.max(min + step, items.length ? Math.ceil(Math.max(...items) / step) * step : 0), noun = ["item", "items"], format = String, hint }: Props) {
  const id = useId()
  const box = useRef<HTMLDivElement>(null)
  const grab = useRef<{ end: 0 | 1 | "both"; x: number; from: [number, number] }>(undefined)
  const [held, setHeld] = useState<0 | 1 | "both">()

  const reach = max - min
  const part = (v: number) => Math.min(1, Math.max(0, (v - min) / reach))
  const [low, high] = value
  const count = items.filter((n) => n >= low && n <= high).length

  const steps = Math.max(1, Math.round(reach / step))
  const wide = Math.ceil(steps / 30) * step
  const bars = Array.from({ length: Math.max(1, Math.ceil(reach / wide)) }, () => 0)
  for (const n of items) if (n >= min && n <= max) bars[Math.min(bars.length - 1, Math.floor((n - min) / wide))]++
  const top = Math.max(1, ...bars)

  const snap = (v: number) => Math.min(max, Math.max(min, min + Math.round((v - min) / step) * step))
  const set = (a: number, b: number) => {
    if (a !== low || b !== high) onChange([a, b])
  }
  const perPixel = () => reach / (box.current!.clientWidth - END * 2)

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const { left } = box.current!.getBoundingClientRect()
    const scale = perPixel()
    const at = min + (e.clientX - left - END) * scale
    const near = (Math.abs(at - low) === Math.abs(at - high) ? at > high : Math.abs(at - low) > Math.abs(at - high)) ? 1 : 0
    const inside = at > low + 30 * scale && at < high - 30 * scale
    const far = at < low - 30 * scale || at > high + 30 * scale
    const from: [number, number] = far ? (near ? [low, snap(at)] : [snap(at), high]) : [low, high]
    grab.current = { end: inside ? "both" : near, x: e.clientX, from }
    if (far) set(...from)
  }

  const onPointerMove = (e: PointerEvent) => {
    const g = grab.current
    if (!g || Math.abs(e.clientX - g.x) < (held === undefined ? 3 : 0)) return
    setHeld(g.end)
    const by = (e.clientX - g.x) * perPixel()
    const [a, b] = g.from
    if (g.end === "both") {
      const start = snap(Math.min(max - (b - a), Math.max(min, a + by)))
      return set(start, Math.min(max, start + (b - a)))
    }
    /** When the ends meet, the one that is pushed past takes over. */
    const moved = snap((g.end ? b : a) + by)
    const still = g.end ? a : b
    set(Math.min(moved, still), Math.max(moved, still))
  }
  const stop = () => {
    grab.current = undefined
    setHeld(undefined)
  }

  const side = (v: number, reversed = false) => `calc((100% - ${END * 2}px) * ${reversed ? 1 - part(v) : part(v)}`
  const motion = held === undefined ? "duration-300 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none" : "duration-0"
  const chart = (color: string) => (
    <span className={`absolute inset-x-6 top-5 bottom-0 flex gap-[3px] ${color}`}>
      {bars.map((n, i) => (
        <span key={i} style={{ height: n ? `${8 + (n / top) * 92}%` : 3 }} className="min-w-0 flex-1 self-end rounded-t-[3px] bg-current transition-[height] duration-500 ease-out motion-reduce:transition-none" />
      ))}
    </span>
  )
  const ends = [
    { name: "Lowest", at: low, from: min, to: high, change: (v: number) => set(v, high) },
    { name: "Highest", at: high, from: low, to: max, change: (v: number) => set(low, v) },
  ]

  return (
    <div role="group" aria-label={label} className="@container flex w-full flex-col">
      <p className="px-5 text-[14px] leading-5 font-medium tracking-[-0.01em]">{label}</p>
      <p className="mt-2 flex items-end gap-[.22em] px-5 text-[clamp(36px,13cqw,52px)] leading-none font-medium tracking-[-0.055em]">
        <RollingNumber quick>{String(count)}</RollingNumber>
        {count === 1 ? noun[0] : noun[1]}
      </p>
      <p className="mt-2 mb-5 px-5 text-[16px] leading-6 tracking-[-0.015em] text-on-ground-muted tabular-nums">
        from {format(low)} to {format(high)}
      </p>
      <div
        ref={box}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={stop}
        onPointerCancel={stop}
        className="relative h-40 touch-pan-y overflow-clip rounded-surface bg-quiet select-none"
      >
        {chart("text-on-ground-muted/50")}
        <div
          aria-hidden="true"
          style={{ clipPath: `inset(0 ${side(high, true)}) 0 ${side(low)}) round 24px)` }}
          className={`absolute inset-0 bg-surface transition-[clip-path] ${motion}`}
        >
          <span style={{ clipPath: `inset(0 ${side(high, true)} + ${END}px) 0 ${side(low)} + ${END}px))` }} className={`absolute inset-0 transition-[clip-path] ${motion}`}>
            {chart("text-ink")}
          </span>
        </div>
        <span style={{ left: `${side(low)})`, right: `${side(high, true)})` }} className="absolute inset-y-0 cursor-grab active:cursor-grabbing" />
        {ends.map((end, i) => (
          <label key={end.name} style={{ left: `${side(end.at)} + ${i ? END : 0}px)` }} className={`group/end absolute inset-y-0 w-6 cursor-ew-resize transition-[left] pointer-coarse:before:absolute pointer-coarse:before:inset-y-0 pointer-coarse:before:-inset-x-2.5 ${motion}`}>
            <input
              type="range"
              aria-label={`${end.name}, ${label}`}
              aria-valuetext={`${format(end.at)}, ${count} ${count === 1 ? noun[0] : noun[1]}`}
              aria-describedby={noteId(id, { hint })}
              min={min}
              max={max}
              step={step}
              value={end.at}
              onChange={(e) => end.change(Math.min(end.to, Math.max(end.from, e.target.valueAsNumber)))}
              className="pointer-events-none absolute size-full opacity-0"
            />
            <span
              className={`absolute top-1/2 left-1/2 w-1 -translate-1/2 rounded-full bg-ink outline-2 outline-offset-3 outline-transparent transition-[height] duration-200 ease-out group-has-[:focus-visible]/end:outline-focus motion-reduce:transition-none ${held === i || held === "both" ? "h-12" : "h-6 group-hover/end:h-8"}`}
            />
          </label>
        ))}
      </div>
      <div className="relative mx-6 mt-2 h-5 text-[14px] leading-5 tracking-[-0.01em] tabular-nums" aria-hidden="true">
        {[false, true].map((bright) => (
          <span
            key={String(bright)}
            style={bright ? { clipPath: `inset(0 ${(1 - part(high)) * 100}% 0 ${part(low) * 100}%)` } : undefined}
            className={`absolute inset-0 transition-[clip-path] ${motion} ${bright ? "bg-ground font-medium text-on-ground" : "font-medium text-on-ground-muted"}`}
          >
            {[0, 1, 2, 3, 4].map((i) => (
              <span key={i} style={{ left: `${i * 25}%`, translate: `${i * -25}%` }} className={`absolute ${i % 2 ? "@max-sm:hidden" : ""}`}>
                {format(min + (reach * i) / 4)}
              </span>
            ))}
          </span>
        ))}
      </div>
      <FieldNote id={id} hint={hint} />
    </div>
  )
}
