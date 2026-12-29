"use client"

import { useState } from "react"
import { ChartEmpty, ChartHead, ChartTable, Reader, spread, useBox } from "./chart-parts"

type Props = {
  label: string
  /** Up to about ten things. */
  rows: { name: string; before: number; after: number }[]
  /** Names for the two moments, such as ["2025", "2026"]. */
  names: [string, string]
  /** The one that is bright at rest. Defaults to the one that changed the most. */
  highlight?: string
  format?: (value: number) => string
  empty?: string
}

const GAP = 24
const BEND = 22

const place = (n: number) => {
  const end = n % 100 > 10 && n % 100 < 14 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th")
  return `${n}${end}`
}

/** Before and after, one line per thing. Point at one and its line is drawn again, and the change is said in words. */
export function SlopeChart({ label, rows, names, highlight, format = (n) => n.toLocaleString("en-US"), empty = "Nothing to compare yet." }: Props) {
  const { ref, width, wide } = useBox<HTMLDivElement>()
  const [at, setAt] = useState<number>()
  if (!rows.length) return <ChartEmpty label={label}>{empty}</ChartEmpty>

  const list = [...rows].sort((a, b) => b.after - a.after)
  const earlier = [...rows].sort((a, b) => b.before - a.before)
  const change = (r: Props["rows"][number]) => r.after - r.before
  const most = list.reduce((a, r) => (Math.abs(change(r)) > Math.abs(change(a)) ? r : a), list[0])
  const chosen = Math.max(0, list.indexOf(list.find((r) => r.name === highlight) ?? most))
  const lit = at === undefined || at >= list.length ? chosen : at
  const row = list[lit]

  const height = Math.max(200, list.length * 36 + 40)
  const values = rows.flatMap((r) => [r.before, r.after])
  const [low, high] = [Math.min(...values), Math.max(...values)]
  const inner = height - GAP
  const y = (value: number) => GAP / 2 + (high === low ? inner / 2 : (1 - (value - low) / (high - low)) * inner)
  const [lefts, rights] = [list.map((r) => y(r.before)), list.map((r) => y(r.after))]
  const settle = (wanted: number[]) => spread(wanted.map((v) => v - GAP / 2), GAP, inner).map((v) => v + GAP / 2)
  const [leftNames, rightNames] = [settle(lefts), settle(rights)]

  const roomy = width >= 420
  const longest = (text: (r: Props["rows"][number]) => string) => Math.max(...list.map((r) => wide(text(r), 14)))
  const amounts = Math.max(longest((r) => format(r.before)), longest((r) => format(r.after)))
  const side = Math.min(width * 0.36, Math.max(longest((r) => r.name) + (roomy ? amounts + 10 : 0) + 4, ...names.map((n) => wide(n, 14))))
  const [from, to] = [side + 8, width - side - 8]
  const line = (i: number) => `M${from + BEND} ${lefts[i]}L${to - BEND} ${rights[i]}`
  /** Thin threads from each end to its name, which may have moved to make room. */
  const thread = (i: number) => `M${from} ${leftNames[i]}C${from + BEND / 2} ${leftNames[i]} ${from + BEND / 2} ${lefts[i]} ${from + BEND} ${lefts[i]}M${to - BEND} ${rights[i]}C${to - BEND / 2} ${rights[i]} ${to - BEND / 2} ${rightNames[i]} ${to} ${rightNames[i]}`

  const find = (px: number, py: number) => {
    const part = Math.min(1, Math.max(0, (px * width - from) / (to - from)))
    const far = (i: number) => {
      const mid = part < 0.05 ? leftNames[i] : part > 0.95 ? rightNames[i] : lefts[i] + (rights[i] - lefts[i]) * part
      return Math.abs(mid - py * height)
    }
    return list.reduce((best, _, i) => (far(i) < far(best) ? i : best), 0)
  }

  const words = (r: Props["rows"][number]) => {
    const by = change(r)
    const [was, is] = [earlier.indexOf(r) + 1, list.indexOf(r) + 1]
    const moved = by ? `${format(Math.abs(by))} ${by > 0 ? "more" : "less"} than ${names[0]}` : `the same as ${names[0]}`
    return `${r.name}, ${moved}${list.length < 2 ? "" : was === is ? `, still ${place(is)}` : `, ${is < was ? "up" : "down"} from ${place(was)} to ${place(is)}`}`
  }

  const names14 = (i: number, right: boolean) => {
    const r = list[i]
    const amount = roomy && <span className="shrink-0 text-right tabular-nums" style={{ width: amounts }}>{format(right ? r.after : r.before)}</span>
    return (
      <span
        key={r.name}
        className={`absolute flex h-5 items-center gap-2.5 leading-5 whitespace-nowrap transition-colors duration-150 ${right ? "right-0" : roomy ? "left-0 justify-between" : "left-0 justify-end"} ${i === lit ? "font-medium text-on-ground" : ""}`}
        style={{ top: (right ? rightNames : leftNames)[i] - 10, width: side }}
      >
        {right && amount}
        <span className="truncate">{r.name}</span>
        {!right && amount}
      </span>
    )
  }

  return (
    <figure className="@container w-full min-w-0">
      <ChartHead label={label} headline={format(row.after)} reading note={words(row)} />
      <div ref={ref} className="mt-6 text-[14px] tracking-[-0.01em] text-on-ground-muted" style={{ minHeight: height + 28 }}>
        {width > 0 && (
          <>
            <div aria-hidden="true" className="relative h-5 leading-5">
              <span className="absolute right-0 text-right" style={{ right: width - side }}>
                {names[0]}
              </span>
              <span className="absolute" style={{ left: width - side }}>
                {names[1]}
              </span>
            </div>
            <div className="relative mt-2" style={{ height }}>
              <svg width={width} height={height} fill="none" strokeLinecap="round" strokeLinejoin="round" className="absolute inset-0 transition-[clip-path] duration-900 ease-[cubic-bezier(.22,1,.36,1)] [clip-path:inset(0)] motion-reduce:transition-none starting:[clip-path:inset(0_100%_0_0)]" aria-hidden="true">
                {list.map((r, i) => (
                  <g key={r.name}>
                    <path d={thread(i)} className="stroke-on-ground-muted/35" />
                    <path d={line(i)} strokeWidth="1.5" className="stroke-on-ground-muted/60" />
                    <circle cx={from + BEND} cy={lefts[i]} r="2.5" className="fill-on-ground-muted" />
                    <circle cx={to - BEND} cy={rights[i]} r="2.5" className="fill-on-ground-muted" />
                  </g>
                ))}
              </svg>
              <svg key={row.name} width={width} height={height} fill="none" strokeLinecap="round" strokeLinejoin="round" className="absolute inset-0 transition-[clip-path] duration-520 ease-[cubic-bezier(.22,1,.36,1)] [clip-path:inset(0)] motion-reduce:transition-none starting:[clip-path:inset(0_100%_0_0)]" aria-hidden="true">
                <path d={thread(lit)} className="stroke-on-ground" />
                <path d={line(lit)} stroke="var(--ground)" strokeWidth="7" />
                <path d={line(lit)} strokeWidth="2.5" className="stroke-on-ground" />
                <circle cx={from + BEND} cy={lefts[lit]} r="4" className="fill-on-ground" />
                <circle cx={to - BEND} cy={rights[lit]} r="6" strokeWidth="3" stroke="var(--ground)" className="fill-on-ground" />
              </svg>
              {list.map((_, i) => names14(i, false))}
              {list.map((_, i) => names14(i, true))}
              <Reader label={label} count={list.length} at={at} onMove={setAt} start={chosen} down={1} read={(i) => `${format(list[i].after)}. ${words(list[i])}`} find={find} />
            </div>
          </>
        )}
      </div>
      <ChartTable label={label} head={["Name", ...names]} rows={list.map((r) => [r.name, format(r.before), format(r.after)])} />
    </figure>
  )
}
