"use client"

import { useRef, useState } from "react"
import { ChartEmpty, ChartHead, ChartTable, Reader, SHADES, curve, moved, spread, useGlide } from "./chart-parts"

type Props = {
  label: string
  /** The places along the bottom, oldest first. */
  labels: string[]
  /** What adds up, from the ground up. One value per label. Best with two to five parts. */
  parts: { name: string; values: number[] }[]
  /** The number at rest. Defaults to the latest total. */
  headline?: string
  note?: string
  tone?: "good" | "bad"
  format?: (value: number) => string
  empty?: string
}

const HEIGHT = 288
const TAP = 44

/** Parts that add up over time. Press one and it drops to the ground, where its own shape can be read, while the total stays the same. */
export function StackedArea({ label, labels, parts, headline, note, tone, format = (n) => n.toLocaleString("en-US"), empty = "Nothing to show yet." }: Props) {
  const [picked, setAt] = useState<number>()
  const [dropped, setDropped] = useState<number>()
  const [near, setNear] = useState<number>()
  const paths = useRef<(SVGPathElement | null)[]>([])

  const count = labels.length
  const down = dropped !== undefined && dropped < parts.length ? dropped : undefined
  const at = picked === undefined || picked >= count * parts.length ? undefined : picked
  const time = at === undefined ? undefined : at % count
  const lit = near ?? down ?? (at === undefined ? undefined : Math.floor(at / count))

  const order = parts.map((_, i) => i).sort((a, b) => Number(b === down) - Number(a === down) || a - b)
  const sum = (t: number) => parts.reduce((n, p) => n + (p.values[t] ?? 0), 0)
  const top = Math.max(...labels.map((_, t) => sum(t)), Number.MIN_VALUE)
  /** Where part i starts and ends at one time, from 0 at the ground to 1 at the highest total. */
  const band = (i: number, t: number) => {
    const under = order.slice(0, order.indexOf(i)).reduce((n, o) => n + (parts[o].values[t] ?? 0), 0)
    return [under / top, (under + (parts[i].values[t] ?? 0)) / top]
  }

  const xs = count > 1 ? labels.map((_, t) => (t / (count - 1)) * 100) : [0, 100]
  const times = count > 1 ? labels.map((_, t) => t) : [0, 0]
  const size = xs.length
  useGlide(
    count ? parts.flatMap((_, i) => [0, 1].flatMap((side) => times.map((t) => 100 - band(i, t)[side] * 100))) : [],
    (now) =>
      parts.forEach((_, i) => {
        const low = now.slice(i * 2 * size, (i * 2 + 1) * size)
        const high = now.slice((i * 2 + 1) * size, (i * 2 + 2) * size)
        paths.current[i]?.setAttribute("d", `${curve(xs, high)}${curve([...xs].reverse(), low.reverse(), "L")}Z`)
      }),
  )
  if (!count || !parts.length) return <ChartEmpty label={label}>{empty}</ChartEmpty>

  const now = time ?? count - 1
  const places = spread(parts.map((_, i) => HEIGHT * (1 - (band(i, count - 1)[0] + band(i, count - 1)[1]) / 2)), TAP + 2, HEIGHT - TAP / 2 - 2)
  const own = near ?? down
  const reading = time !== undefined || own !== undefined
  const amount = own === undefined ? sum(now) : (parts[own].values[now] ?? 0)
  const x = count > 1 ? (now / (count - 1)) * 100 : 100

  const find = (px: number, py: number) => {
    const t = Math.round(px * (count - 1))
    const height = 1 - py
    const hit = order.find((i) => height <= band(i, t)[1]) ?? order.at(-1)!
    return hit * count + t
  }
  const drop = (i: number) => {
    setDropped(down === i ? undefined : i)
    setNear(undefined)
  }
  const say = (i: number, t: number) => `${parts[i].name}, ${labels[t]}: ${format(parts[i].values[t] ?? 0)} of ${format(sum(t))}`

  return (
    <figure className="@container w-full min-w-0" onKeyDown={(e) => e.key === "Escape" && setDropped(undefined)}>
      <ChartHead label={label} headline={reading ? format(amount) : (headline ?? format(amount))} reading={reading} note={!reading ? note : own === undefined ? labels[now] : `${parts[own].name}, ${labels[now]}`} tone={tone} />
      <div className="mt-6 grid grid-cols-[minmax(0,1fr)_84px] gap-x-3 @sm:grid-cols-[minmax(0,1fr)_112px] @sm:gap-x-4" style={{ height: HEIGHT }}>
        <div className="relative border-b border-on-ground/25">
          <span className={`absolute inset-y-0 w-px -translate-x-1/2 bg-on-ground/40 transition-opacity duration-150 ${time === undefined ? "opacity-0" : ""}`} style={{ left: `${x}%` }} />
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full transition-[clip-path] duration-900 ease-[cubic-bezier(.22,1,.36,1)] [clip-path:inset(0)] motion-reduce:transition-none starting:[clip-path:inset(0_100%_0_0)]" aria-hidden="true">
            {order
              .toReversed()
              .map((i) => (
                <path
                  key={parts[i].name}
                  ref={(el) => void (paths.current[i] = el)}
                  vectorEffect="non-scaling-stroke"
                  stroke="var(--ground)"
                  strokeWidth="3"
                  strokeLinejoin="round"
                  className="transition-[fill] duration-200 motion-reduce:transition-none"
                  style={{ fill: lit === undefined ? SHADES[Math.min(i, 4)].fill : lit === i ? SHADES[0].fill : `color-mix(in srgb, ${SHADES[Math.min(i, 4)].fill} 45%, var(--ground))` }}
                />
              ))}
          </svg>
          {time !== undefined && <span className="absolute bottom-0 w-0.5 -translate-x-1/2 bg-ground" style={{ left: `${x}%`, height: `${(sum(now) / top) * 100}%` }} />}
          <Reader label={`${label} by part`} count={count * parts.length} at={at} onMove={setAt} start={count - 1} row={count} down={-count} find={find} read={(i) => say(Math.floor(i / count), i % count)} onPress={(i) => drop(Math.floor(i / count))} className="inset-0" />
        </div>
        <div className="relative">
          {parts.map((p, i) => (
            <button
              key={p.name}
              type="button"
              aria-pressed={down === i}
              aria-label={`${p.name}, ${format(p.values[now] ?? 0)}. Drop to the ground.`}
              onPointerMove={(e) => moved(e) && setNear(i)}
              onPointerLeave={() => setNear(undefined)}
              onFocus={(e) => e.currentTarget.matches(":focus-visible") && setNear(i)}
              onBlur={() => setNear(undefined)}
              onClick={() => drop(i)}
              className={`absolute top-0 -left-2 flex h-11 w-[calc(100%+8px)] cursor-pointer flex-col justify-center rounded-lg px-2 text-left text-[14px] leading-5 tracking-[-0.01em] transition-[translate,color] duration-520 ease-[cubic-bezier(.22,1,.36,1)] outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus motion-reduce:transition-none ${lit === undefined || lit === i ? "" : "text-on-ground-muted"}`}
              style={{ translate: `0 ${Math.round(places[i] - TAP / 2)}px` }}
            >
              <span className="w-full truncate font-medium">{p.name}</span>
              <span className="tabular-nums">{format(p.values[now] ?? 0)}</span>
            </button>
          ))}
        </div>
      </div>
      <div aria-hidden="true" className="mt-4 mr-24 flex justify-between text-[14px] leading-5 tracking-[-0.01em] text-on-ground-muted @sm:mr-32">
        <span className={time !== undefined ? "opacity-40" : ""}>{labels[0]}</span>
        {count > 1 && <span className={time !== undefined ? "opacity-40" : ""}>{labels[count - 1]}</span>}
      </div>
      <ChartTable label={label} head={["When", ...parts.map((p) => p.name), "Total"]} rows={labels.map((l, t) => [l, ...parts.map((p) => format(p.values[t] ?? 0)), format(sum(t))])} />
    </figure>
  )
}
