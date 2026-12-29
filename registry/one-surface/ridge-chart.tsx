"use client"

import { useState } from "react"
import { ChartEmpty, ChartHead, ChartTable, Reader, curve, useBox } from "./chart-parts"

type Props = {
  label: string
  /** The places along the bottom, such as the hours of a day. */
  labels: string[]
  /** The same measure for each group, one value per label. Best with four to twelve groups. */
  groups: { name: string; values: number[] }[]
  /** The group that is bright at rest. Defaults to the one with the highest hill. */
  highlight?: string
  headline?: string
  note?: string
  tone?: "good" | "bad"
  format?: (value: number) => string
  empty?: string
}

const STEP = 44
const TALL = 104

/** The same measure for several groups, as hills that stand in front of each other. Point at a hill and it fills and steps forward. */
export function RidgeChart({ label, labels, groups, highlight, headline, note, tone, format = (n) => n.toLocaleString("en-US"), empty = "Nothing to show yet." }: Props) {
  const { ref, width, wide } = useBox<HTMLDivElement>()
  const [picked, setAt] = useState<number>()

  const count = labels.length
  if (!count || !groups.length) return <ChartEmpty label={label}>{empty}</ChartEmpty>

  const peak = (values: number[]) => Math.max(...values, 0)
  const top = Math.max(...groups.map((g) => peak(g.values)), Number.MIN_VALUE)
  const highest = groups.reduce((a, g, i) => (peak(g.values) > peak(groups[a].values) ? i : a), 0)
  const named = groups.findIndex((g) => g.name === highlight)
  const chosen = named < 0 ? highest : named
  const at = picked === undefined || picked >= count * groups.length ? undefined : picked
  const lit = at === undefined ? chosen : Math.floor(at / count)
  const group = groups[lit]
  const best = group.values.indexOf(peak(group.values))
  const now = at === undefined ? best : at % count

  const side = Math.min(120, Math.max(...groups.map((g) => wide(g.name, 14))) + 14)
  const room = Math.max(1, width - side)
  const xs = count > 1 ? labels.map((_, t) => (t / (count - 1)) * room) : [0, room / 2, room]
  const ys = (values: number[]) => (count > 1 ? labels.map((_, t) => values[t] ?? 0) : [0, values[0] ?? 0, 0]).map((v) => TALL - (Math.max(0, v) / top) * (TALL - 4))
  const x = count > 1 ? xs[now] : room / 2
  /** The hills in the first rows decide how much room is needed above them. */
  const above = Math.max(24, ...groups.map((g, i) => (peak(g.values) / top) * (TALL - 4) + 8 - i * STEP))
  const height = above + (groups.length - 1) * STEP
  const say = (g: number, t: number) => `${groups[g].name}, ${labels[t]}: ${format(groups[g].values[t] ?? 0)}`
  const parts = room < 280 ? 2 : 3
  const marks = [...new Set(Array.from({ length: parts + 1 }, (_, n) => Math.round((n * (count - 1)) / parts)))]

  return (
    <figure className="@container w-full min-w-0">
      <ChartHead label={label} headline={at === undefined ? (headline ?? format(group.values[best])) : format(group.values[now] ?? 0)} reading={at !== undefined} note={at === undefined ? (note ?? `${group.name}, highest at ${labels[best]}`) : `${group.name}, ${labels[now]}`} tone={tone} />
      <div ref={ref} className="mt-6 text-[14px] leading-5 tracking-[-0.01em] text-on-ground-muted" style={{ minHeight: height + 32 }}>
        {width > 0 && (
          <>
            <div className="relative" style={{ height }}>
              {groups.map((g, i) => {
                const line = curve(xs, ys(g.values))
                const on = i === lit
                return (
                  <div key={g.name} aria-hidden="true" className="absolute inset-x-0" style={{ top: above - TALL + i * STEP, height: TALL, zIndex: on && at !== undefined ? groups.length : i }}>
                    <span style={{ maxWidth: side - 6 }} className={`absolute bottom-0 left-0 truncate transition-colors duration-150 ${on ? "font-medium text-on-ground" : ""}`}>{g.name}</span>
                    <svg width={room} height={TALL} style={{ left: side, transitionDelay: `${i * 45}ms` }} className="absolute top-0 origin-bottom overflow-visible transition-[scale] duration-700 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none starting:scale-y-0">
                      <path d={`${line}L${room} ${TALL}L0 ${TALL}Z`} className={`transition-[fill] duration-200 motion-reduce:transition-none ${on ? "fill-on-ground" : "fill-ground"}`} />
                      <path d={line} fill="none" strokeWidth="1.75" strokeLinejoin="round" className={`transition-[stroke] duration-200 motion-reduce:transition-none ${on ? "stroke-on-ground" : "stroke-on-ground-muted"}`} />
                      <path d={`M0 ${TALL}H${room}`} strokeWidth="1" className="stroke-on-ground-muted/50" />
                      {on && at !== undefined && <path d={`M${x} ${TALL}V${ys(g.values)[count > 1 ? now : 1]}`} strokeWidth="2" className="stroke-ground" />}
                      {on && <circle cx={x} cy={ys(g.values)[count > 1 ? now : 1]} r="6.5" strokeWidth="3" className="fill-on-ground stroke-ground" />}
                    </svg>
                  </div>
                )
              })}
              <Reader
                label={label}
                count={count * groups.length}
                at={at}
                onMove={setAt}
                start={chosen * count + best}
                row={count}
                find={(px, py) => Math.min(groups.length - 1, Math.max(0, Math.floor((py * height - (above - STEP)) / STEP))) * count + Math.round(Math.min(1, Math.max(0, (px * width - side) / room)) * (count - 1))}
                read={(i) => say(Math.floor(i / count), i % count)}
                className="inset-0 z-20"
              />
            </div>
            <div aria-hidden="true" className="relative mt-3 h-5" style={{ marginLeft: side }}>
              {marks.map((t) => (
                <span key={t} className="absolute whitespace-nowrap" style={{ left: `${count > 1 ? (t / (count - 1)) * 100 : 50}%`, translate: count > 1 && !t ? "0" : t && t === count - 1 ? "-100%" : "-50%" }}>
                  {labels[t]}
                </span>
              ))}
            </div>
          </>
        )}
      </div>
      <ChartTable label={label} head={["When", ...groups.map((g) => g.name)]} rows={labels.map((l, t) => [l, ...groups.map((g) => format(g.values[t] ?? 0))])} />
    </figure>
  )
}
