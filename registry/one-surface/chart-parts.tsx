"use client"

import { useCallback, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react"
import { RollingNumber } from "./rolling-number"
import { isStill } from "./motion"

/** Ink from bright to faint, each with the text color that stays readable on it. */
export const SHADES = [
  { fill: "var(--on-ground)", text: "var(--ground)" },
  { fill: "color-mix(in srgb, var(--on-ground) 78%, var(--ground))", text: "var(--ground)" },
  { fill: "color-mix(in srgb, var(--on-ground) 63%, var(--ground))", text: "var(--ground)" },
  { fill: "color-mix(in srgb, var(--on-ground) 27%, var(--ground))", text: "var(--on-ground)" },
  { fill: "color-mix(in srgb, var(--on-ground) 17%, var(--ground))", text: "var(--on-ground)" },
]

/** How a part looks while another one is being read. Its words stay readable. */
export const back = (rank: number) => SHADES[rank < 2 ? 3 : 4]

type HeadProps = {
  label: string
  /** The number on show: the total at rest, or the reading while pointing. */
  headline: string
  reading: boolean
  /** The line under the headline. */
  note?: string
  tone?: "good" | "bad"
}

/** The name, the big number, and the line under it. The number turns into the reading. On phones it keeps room for two lines, so the drawing stays still. */
export function ChartHead({ label, headline, reading, note, tone }: HeadProps) {
  return (
    <>
      <figcaption className="text-[16px] leading-6 font-medium tracking-[-0.02em]">{label}</figcaption>
      <p className="mt-2 flex text-[clamp(40px,14cqw,72px)]">
        <RollingNumber quick={reading}>{headline}</RollingNumber>
      </p>
      <p className={`mt-2 min-h-6 text-[16px] leading-6 tracking-[-0.015em] text-pretty tabular-nums @max-sm:min-h-12 ${reading || !tone ? "text-on-ground-muted" : tone === "good" ? "text-on-ground-done" : "text-on-ground-alert"}`}>{note}</p>
    </>
  )
}

/** True when the mouse really moved, and not when something moved under it. */
export const moved = (e: PointerEvent) => e.pointerType === "mouse" && (e.movementX !== 0 || e.movementY !== 0)

/** Said in place of a chart that has nothing to show. */
export function ChartEmpty({ label, children }: { label: string; children: string }) {
  return (
    <figure className="w-full min-w-0">
      <figcaption className="text-[16px] leading-6 font-medium tracking-[-0.02em]">{label}</figcaption>
      <p className="mt-2 text-[16px] leading-6 tracking-[-0.015em] text-on-ground-muted">{children}</p>
    </figure>
  )
}

/** The same numbers as a table, for screen readers. The first cell names the row. */
export function ChartTable({ label, head, rows }: { label: string; head: string[]; rows: string[][] }) {
  return (
    <div className="sr-only">
      <table>
        <caption>{label}</caption>
        <thead>
          <tr>
            {head.map((h, i) => (
              <th key={i} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([name, ...cells], i) => (
            <tr key={i}>
              <th scope="row">{name}</th>
              {cells.map((c, n) => (
                <td key={n}>{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

type ReaderProps = {
  label: string
  count: number
  at?: number
  onMove: (at?: number) => void
  /** The reading at one place, in words. */
  read: (at: number) => string
  /** Which place is under the pointer. Both x and y go from 0 to 1. */
  find: (x: number, y: number) => number
  /** Where the keys start. Defaults to the last place. */
  start?: number
  /** How far the right and down arrows go. */
  across?: number
  down?: number
  /** Places per row, when places are numbered row after row. Left and right then stay in the row. */
  row?: number
  /** Press, Enter, or space. */
  onPress?: (at: number) => void
  className?: string
}

/** Like Scrub, for drawings that are read in both directions or have parts of different sizes. It can sit in a sentence. */
export function Reader({ label, count, at, onMove, read, find, start = count - 1, across = 1, row, down = row ?? -1, onPress, className = "inset-0" }: ReaderProps) {
  const [held, setHeld] = useState(start)
  const now = Math.min(at ?? held, count - 1)

  const move = (to: number) => {
    const next = Math.min(count - 1, Math.max(0, to))
    setHeld(next)
    onMove(next)
    return next
  }
  const onPointer = (e: PointerEvent) => {
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect()
    const part = (n: number) => Math.min(0.9999, Math.max(0, n))
    return move(find(part((e.clientX - left) / width), part((e.clientY - top) / height)))
  }
  const onKeyDown = (e: KeyboardEvent) => {
    if (onPress && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault()
      return onPress(now)
    }
    const first = row ? now - (now % row) : 0
    const last = row ? first + row - 1 : count - 1
    const to = { ArrowLeft: now - across, ArrowRight: now + across, ArrowDown: now + down, ArrowUp: now - down, Home: first, End: last }[e.key]
    if (to === undefined) return
    e.preventDefault()
    const sideways = e.key === "ArrowLeft" || e.key === "ArrowRight"
    if (to >= (sideways ? first : 0) && to <= (sideways ? last : count - 1)) move(to)
  }

  if (!count) return null
  return (
    <span
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={1}
      aria-valuemax={count}
      aria-valuenow={now + 1}
      aria-valuetext={read(now)}
      onPointerMove={onPointer}
      onPointerDown={onPointer}
      onClick={() => onPress?.(now)}
      onPointerLeave={(e) => e.pointerType === "mouse" && onMove(undefined)}
      onKeyDown={onKeyDown}
      onFocus={(e) => e.currentTarget.matches(":focus-visible") && move(now)}
      onBlur={() => onMove(undefined)}
      className={`absolute block touch-pan-y rounded-lg outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-solid focus-visible:outline-focus ${onPress ? "cursor-pointer" : "cursor-crosshair"} ${className}`}
    />
  )
}

let pen: CanvasRenderingContext2D | null

/** Follows the size of a box, and measures words in its font, so a drawing can decide what fits. The first drawing, also on a server, has no width yet and only guesses words, on the wide side. */
export function useBox<E extends HTMLElement>() {
  const [box, setBox] = useState({ width: 0, height: 0, font: "" })

  const ref = useCallback((el: E | null) => {
    if (!el) return
    const fit = () => setBox({ width: el.clientWidth, height: el.clientHeight, font: getComputedStyle(el).fontFamily })
    fit()
    document.fonts.ready.then(fit)
    const watch = new ResizeObserver(fit)
    watch.observe(el)
    return () => watch.disconnect()
  }, [])

  const wide = (words: string, size = 16) => {
    if (!box.font) return Math.ceil(words.length * size * 0.7)
    pen ??= document.createElement("canvas").getContext("2d")!
    pen.font = `500 ${size}px ${box.font}`
    return Math.ceil(pen.measureText(words).width)
  }
  return { ref, ...box, wide }
}

/** Moves a drawing from one list of numbers to the next. It can be turned around at any point. */
export function useGlide(to: number[], draw: (now: number[]) => void, ms = 520) {
  const now = useRef<number[]>(undefined)
  const paint = useRef(draw)
  const key = to.join()

  useLayoutEffect(() => {
    paint.current = draw
  })
  useLayoutEffect(() => {
    const from = now.current
    if (!from || from.length !== to.length || isStill()) {
      now.current = to
      paint.current(to)
      return
    }
    let frame = 0
    const start = performance.now()
    const step = (time: number) => {
      const part = Math.min(1, Math.max(0, (time - start) / ms))
      const eased = 1 - (1 - part) ** 4
      now.current = to.map((v, i) => from[i] + (v - from[i]) * eased)
      paint.current(now.current)
      if (part < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [key, ms])
}

/** A smooth line through every point that never swings past one. Give the points backwards to draw it backwards. */
export function curve(xs: number[], ys: number[], move = "M") {
  const last = xs.length - 1
  const slope = (i: number) => (ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i])
  const lean = xs.map((_, i) => {
    if (!last) return 0
    if (!i) return slope(0)
    if (i === last) return slope(last - 1)
    const [a, b] = [slope(i - 1), slope(i)]
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b)
  })
  const n = (v: number) => Number(v.toFixed(2))
  return xs.slice(1).reduce((d, x, i) => {
    const third = (x - xs[i]) / 3
    return `${d}C${n(xs[i] + third)} ${n(ys[i] + lean[i] * third)} ${n(x - third)} ${n(ys[i + 1] - lean[i + 1] * third)} ${n(x)} ${n(ys[i + 1])}`
  }, `${move}${n(xs[0])} ${n(ys[0])}`)
}

/** Moves places apart until none is closer than the gap, and keeps them between 0 and size. */
export function spread(wanted: number[], gap: number, size: number) {
  const step = Math.min(gap, size / Math.max(1, wanted.length - 1))
  const order = wanted.map((_, i) => i).sort((a, b) => wanted[a] - wanted[b])
  const groups: { sum: number; count: number }[] = []
  order.forEach((at, i) => {
    let own = { sum: wanted[at] - i * step, count: 1 }
    for (let up = groups.at(-1); up && up.sum / up.count > own.sum / own.count; up = groups.at(-1)) {
      groups.pop()
      own = { sum: own.sum + up.sum, count: own.count + up.count }
    }
    groups.push(own)
  })
  const room = size - (wanted.length - 1) * step
  const starts = groups.flatMap((g) => Array<number>(g.count).fill(Math.min(room, Math.max(0, g.sum / g.count))))
  const places: number[] = []
  order.forEach((at, i) => (places[at] = starts[i] + i * step))
  return places
}
