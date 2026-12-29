"use client"

import { useRef, useState } from "react"
import { ChartEmpty, ChartHead, ChartTable, Reader, SHADES, back, curve, useBox, useGlide } from "./chart-parts"

type Props = {
  label: string
  /** The places along the bottom, oldest first. */
  labels: string[]
  /** What the mix is made of, one value per label. Best with three to seven parts. */
  parts: { name: string; values: number[] }[]
  /** The number at rest. Defaults to the latest share of the biggest part. */
  headline?: string
  note?: string
  tone?: "good" | "bad"
  /** How amounts read, such as "4,120 visits". */
  format?: (value: number) => string
  empty?: string
}

const HEIGHT = 300
const SIZES = [30, 24, 19, 15]

/** How a mix changes over time, flowing around the middle, with each name inside its band. Press a band and the others make room, so it runs straight through the middle. */
export function StreamChart({ label, labels, parts, headline, note, tone, format = (n) => n.toLocaleString("en-US"), empty = "Nothing to show yet." }: Props) {
  const { ref, width, wide } = useBox<HTMLDivElement>()
  const [picked, setAt] = useState<number>()
  const [middle, setMiddle] = useState<number>()
  const paths = useRef<(SVGPathElement | null)[]>([])

  const count = labels.length
  const mid = middle !== undefined && middle < parts.length ? middle : undefined
  const at = picked === undefined || picked >= count * parts.length ? undefined : picked
  const lit = at === undefined ? mid : Math.floor(at / count)
  const value = (i: number, t: number) => Math.max(0, parts[i].values[t] ?? 0)
  const sum = (t: number) => parts.reduce((n, _, i) => n + value(i, t), 0)

  /** The parts above and below the one in the middle, about as much on each side. */
  const sides: [number[], number[]] = [[], []]
  if (mid !== undefined) {
    const weigh = (i: number) => parts[i].values.reduce((a, b) => a + b, 0)
    const load = [0, 0]
    const others = parts.map((_, i) => i).filter((i) => i !== mid)
    for (const i of others.sort((a, b) => weigh(b) - weigh(a))) {
      const side = load[0] <= load[1] ? 0 : 1
      sides[side].push(i)
      load[side] += weigh(i)
    }
    sides[0].sort((a, b) => a - b)
    sides[1].sort((a, b) => b - a)
  }
  /** Where a band starts and ends, counted up from the middle line. */
  const span = (i: number, t: number): [number, number] => {
    if (mid === undefined) {
      const under = parts.slice(0, i).reduce((n, _, o) => n + value(o, t), -sum(t) / 2)
      return [under, under + value(i, t)]
    }
    const half = value(mid, t) / 2
    if (i === mid) return [-half, half]
    const side = sides[0].includes(i) ? 0 : 1
    const near = sides[side].slice(0, sides[side].indexOf(i)).reduce((n, o) => n + value(o, t), half)
    return side ? [-near - value(i, t), -near] : [near, near + value(i, t)]
  }

  const times = count > 1 ? labels.map((_, t) => t) : count ? [0, 0] : []
  const xs = times.map((_, n) => (n / (times.length - 1)) * 100)
  const bands = parts.map((_, i) => times.map((t) => span(i, t)))
  const reach = Math.max(...bands.flat(2).map(Math.abs), Number.MIN_VALUE)
  const y = (v: number) => HEIGHT / 2 - (v / reach) * (HEIGHT / 2 - 2)
  const size = times.length

  useGlide(
    bands.flatMap((b) => [...b.map(([low]) => y(low)), ...b.map(([, high]) => y(high))]),
    (now) =>
      parts.forEach((_, i) => {
        const low = now.slice(i * 2 * size, (i * 2 + 1) * size)
        const high = now.slice((i * 2 + 1) * size, (i * 2 + 2) * size)
        paths.current[i]?.setAttribute("d", `${curve(xs, high)}${curve([...xs].reverse(), low.reverse(), "L")}Z`)
      }),
    640,
  )
  if (!count || !parts.length) return <ChartEmpty label={label}>{empty}</ChartEmpty>

  /** The widest part of a band that can hold its name, and the largest size that fits there. */
  const settle = (i: number) => {
    const edge = (x: number, side: 0 | 1) => {
      const place = Math.min(size - 1.0001, Math.max(0, (x / width) * (size - 1)))
      const t = Math.floor(place)
      return y(bands[i][t][side] + (bands[i][t + 1][side] - bands[i][t][side]) * (place - t))
    }
    for (const letters of SIZES) {
      const half = wide(parts[i].name, letters) / 2 + 10
      if (half * 2 > width) continue
      let best = { x: 0, y: 0, room: 0, letters }
      for (let n = 0; n <= 48; n++) {
        const x = half + ((width - half * 2) * n) / 48
        const around = Array.from({ length: 7 }, (_, k) => x - half + (half * k) / 3)
        const [low, high] = [Math.min(...around.map((a) => edge(a, 0))), Math.max(...around.map((a) => edge(a, 1)))]
        if (low - high > best.room) best = { x, y: (low + high) / 2, room: low - high, letters }
      }
      if (best.room > letters * 1.25) return best
    }
  }

  const now = at === undefined ? count - 1 : at % count
  const share = (i: number, t: number) => {
    const part = sum(t) ? (value(i, t) / sum(t)) * 100 : 0
    return part > 0 && part < 1 ? "under 1%" : `${Math.round(part)}%`
  }
  const biggest = parts.reduce((a, _, i) => (value(i, count - 1) > value(a, count - 1) ? i : a), 0)
  const own = lit ?? biggest
  const say = (i: number, t: number) => `${parts[i].name}, ${labels[t]}: ${share(i, t)}, ${format(value(i, t))}`
  const x = count > 1 ? (now / (count - 1)) * 100 : 50

  const find = (px: number, py: number) => {
    const t = Math.round(px * (count - 1))
    const place = py * HEIGHT
    const far = (i: number) => {
      const [low, high] = bands[i][t].map(y)
      return place < high ? high - place : place > low ? place - low : 0
    }
    return parts.reduce((a, _, i) => (far(i) < far(a) ? i : a), 0) * count + t
  }
  const steps = width < 360 ? 2 : 3
  const marks = [...new Set(Array.from({ length: steps + 1 }, (_, n) => Math.round((n * (count - 1)) / steps)))]

  return (
    <figure className="@container w-full min-w-0" onKeyDown={(e) => e.key === "Escape" && setMiddle(undefined)}>
      <ChartHead label={label} headline={lit === undefined ? (headline ?? share(own, now)) : share(own, now)} reading={lit !== undefined} note={lit === undefined ? (note ?? `${parts[own].name}, ${labels[now]}. Press a band to straighten it.`) : `${parts[own].name}, ${labels[now]}, ${format(value(own, now))}`} tone={tone} />
      <div ref={ref} className="mt-6 text-[14px] leading-5 tracking-[-0.01em] text-on-ground-muted">
        <div className="relative" style={{ height: HEIGHT }}>
          <svg viewBox={`0 0 100 ${HEIGHT}`} preserveAspectRatio="none" className="absolute inset-0 size-full transition-[clip-path] duration-900 ease-[cubic-bezier(.22,1,.36,1)] [clip-path:inset(0)] motion-reduce:transition-none starting:[clip-path:inset(0_100%_0_0)]" aria-hidden="true">
            {parts.map((p, i) => (
              <path
                key={p.name}
                ref={(el) => void (paths.current[i] = el)}
                vectorEffect="non-scaling-stroke"
                stroke="var(--ground)"
                strokeWidth="3"
                strokeLinejoin="round"
                className="transition-[fill] duration-200 motion-reduce:transition-none"
                style={{ fill: (lit === undefined ? SHADES[Math.min(i, 4)] : lit === i ? SHADES[0] : back(i % 2 ? 2 : 0)).fill }}
              />
            ))}
          </svg>
          {at !== undefined && <span className="absolute w-0.5 -translate-x-1/2 bg-ground" style={{ left: `${x}%`, top: y(bands[own][now][1]), height: Math.max(0, y(bands[own][now][0]) - y(bands[own][now][1])) }} />}
          {width > 0 &&
            parts.map((p, i) => {
              const spot = settle(i)
              if (!spot) return null
              return (
                <span
                  key={p.name}
                  aria-hidden="true"
                  className="absolute top-0 left-0 px-2 text-[30px] leading-none font-medium tracking-[-0.04em] whitespace-nowrap transition-[transform,color,opacity] duration-640 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none starting:opacity-0"
                  style={{ transform: `translate(${spot.x}px, ${spot.y}px) translate(-50%, -52%) scale(${spot.letters / 30})`, backgroundColor: lit === i ? SHADES[0].fill : undefined, color: (lit === undefined ? SHADES[Math.min(i, 4)] : lit === i ? SHADES[0] : back(0)).text }}
                >
                  {p.name}
                </span>
              )
            })}
          <Reader label={`${label} by part`} count={count * parts.length} at={at} onMove={setAt} start={biggest * count + count - 1} row={count} down={-count} find={find} read={(i) => say(Math.floor(i / count), i % count)} onPress={(i) => setMiddle(mid === Math.floor(i / count) ? undefined : Math.floor(i / count))} className="inset-0" />
        </div>
        <div aria-hidden="true" className="relative mt-4 h-5">
          {marks.map((t) => (
            <span key={t} className="absolute whitespace-nowrap" style={{ left: `${count > 1 ? (t / (count - 1)) * 100 : 50}%`, translate: count < 2 ? "-50%" : !t ? "0" : t === count - 1 ? "-100%" : "-50%" }}>
              {labels[t]}
            </span>
          ))}
        </div>
      </div>
      <ChartTable label={label} head={["When", ...parts.map((p) => p.name)]} rows={labels.map((l, t) => [l, ...parts.map((_, i) => `${share(i, t)}, ${format(value(i, t))}`)])} />
    </figure>
  )
}
