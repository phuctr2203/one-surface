"use client"

import { useState } from "react"
import { ChartEmpty, ChartHead, ChartTable, Reader, SHADES, back, useBox } from "./chart-parts"

type Props = {
  label: string
  parts: { name: string; value: number }[]
  /** The number at rest. Defaults to the share of the biggest part. */
  headline?: string
  /** The line under it at rest. Defaults to the name of the biggest part. */
  note?: string
  tone?: "good" | "bad"
  /** How amounts read, such as "$4,120". */
  format?: (value: number) => string
  /** Keeps your order, for parts that go from low to high or from first to last. */
  ordered?: boolean
  empty?: string
}

const GAP = 3
const ROW = 28
/** The bar is first drawn as if on a small phone, until its real width is known. */
const PHONE = 280

/** Parts of a whole as one thick bar, with the names written on it. Point at a part and the rest step back. Use instead of a pie. */
export function ShareBar({ label, parts, headline, note, tone, format = (n) => n.toLocaleString("en-US"), ordered, empty = "Nothing to share out yet." }: Props) {
  const { ref, width: real, wide } = useBox<HTMLDivElement>()
  const width = real || PHONE
  const [picked, setAt] = useState<number>()

  const own = parts.filter((p) => p.value > 0)
  const shown = ordered ? own : [...own].sort((a, b) => b.value - a.value)
  const whole = shown.reduce((sum, p) => sum + p.value, 0)
  if (!whole) return <ChartEmpty label={label}>{empty}</ChartEmpty>

  const at = picked === undefined || picked >= shown.length ? undefined : picked
  const count = shown.length
  const ranks = [...shown].sort((a, b) => b.value - a.value)
  const biggest = ranks[0]
  const share = (value: number) => {
    const part = (value / whole) * 100
    return part < 1 ? "under 1%" : `${Math.round(part)}%`
  }

  const room = width - GAP * (count - 1)
  const sizes = shown.map((p) => Math.max(4, (p.value / whole) * room))
  const squeeze = room / sizes.reduce((a, b) => a + b, 0)
  let start = 0
  const pieces = shown.map((p, i) => {
    const size = sizes[i] * squeeze
    const piece = { ...p, left: start, size, fits: Math.max(wide(p.name), wide(share(p.value))) + 28 < size, shade: SHADES[Math.min(ranks.indexOf(p), SHADES.length - 1)] }
    start += size + GAP
    return piece
  })

  /** Names that don't fit hang below, one per line, so their stems never cross. */
  const hung = pieces.map((p, i) => ({ ...p, i, x: p.left + p.size / 2 })).filter((p) => !p.fits)
  const early = hung.filter((p) => p.x < width / 2).reverse()
  const late = hung.filter((p) => p.x >= width / 2)
  const below = [...early.map((p, n) => ({ ...p, line: n, early: true })), ...late.map((p, n) => ({ ...p, line: early.length + n, early: false }))]

  const along = (n: number) => `${(n / width) * 100}%`
  const find = (part: number) => Math.max(0, pieces.findLastIndex((p) => part * width >= p.left - GAP / 2))
  const point = at === undefined ? undefined : shown[at]

  return (
    <figure className="@container w-full min-w-0">
      <ChartHead label={label} headline={point ? share(point.value) : (headline ?? share(biggest.value))} reading={!!point} note={point ? `${point.name}, ${format(point.value)}` : (note ?? biggest.name)} tone={tone} />
      <div ref={ref} className="relative mt-6" style={{ height: 96 + (below.length ? 10 + below.length * ROW : 0) }}>
        <div aria-hidden="true" className="absolute inset-x-0 top-0 h-24 transition-[clip-path] duration-900 ease-[cubic-bezier(.22,1,.36,1)] [clip-path:inset(0_-4px)] motion-reduce:transition-none starting:[clip-path:inset(0_100%_0_-4px)]">
          {pieces.map((p, i) => {
            const behind = at !== undefined && at !== i
            const [a, b] = [i ? 8 : 28, i === count - 1 ? 28 : 8].map((r) => Math.min(r, p.size / 2))
            const tint = at === i ? SHADES[0] : behind ? back(ranks.indexOf(shown[i])) : p.shade
            return (
              <div
                key={p.name}
                className="absolute inset-y-0 text-[16px] leading-6 tracking-[-0.02em] transition-[clip-path,background-color,color] duration-300 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none"
                style={{ left: along(p.left), width: along(p.size), backgroundColor: tint.fill, color: tint.text, clipPath: `inset(${behind ? 8 : 0}px 0px round ${a}px ${b}px ${b}px ${a}px)` }}
              >
                {p.fits && (
                  <span className="absolute bottom-4 left-3.5 whitespace-nowrap">
                    <span className="block font-medium">{p.name}</span>
                    <span className="block tabular-nums">{share(p.value)}</span>
                  </span>
                )}
              </div>
            )
          })}
        </div>
        <div aria-hidden="true" className="absolute inset-x-0 top-24 text-[14px] leading-5 tracking-[-0.01em] whitespace-nowrap">
          {below.map((p) => (
            <span key={p.name} className={`absolute top-0 transition-colors duration-150 ${at === p.i ? "text-on-ground" : "text-on-ground-muted"}`} style={{ left: along(p.x), height: 10 + (p.line + 0.5) * ROW }}>
              <span className={`absolute bottom-0 w-2.5 ${at === p.i ? "top-0 border-current" : "top-1.5 border-current/60"} ${p.early ? "left-0 rounded-bl-[6px] border-b border-l" : "right-0 rounded-br-[6px] border-r border-b"} ${at === p.i ? "border-[2px] border-t-0" : ""} ${at === p.i ? (p.early ? "border-r-0" : "border-l-0") : ""}`} />
              <span className={`absolute -bottom-2.5 flex gap-1 ${p.early ? "left-4.5" : "right-4.5"}`} style={{ maxWidth: (p.early ? width - p.x : p.x) - 18 }}>
                <span className={`truncate font-medium transition-colors duration-150 ${at === undefined || at === p.i ? "text-on-ground" : ""}`}>{p.name}</span>
                <span className="shrink-0 tabular-nums">{share(p.value)}</span>
              </span>
            </span>
          ))}
        </div>
        <Reader label={label} count={count} at={at} onMove={setAt} start={0} read={(i) => `${shown[i].name}: ${share(shown[i].value)}, ${format(shown[i].value)}`} find={find} className="inset-0" />
      </div>
      <ChartTable label={label} head={["Part", "Share", "Amount"]} rows={shown.map((p) => [p.name, share(p.value), format(p.value)])} />
    </figure>
  )
}
