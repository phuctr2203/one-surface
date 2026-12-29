"use client"

import { useState } from "react"
import { ChartEmpty, ChartHead, ChartTable } from "./chart-parts"

type Props = {
  label: string
  /** Who or what the hundred stands for, such as "customers". */
  of: string
  /** Each name finishes the sentence "18 of 100 customers ...", such as "pay late". */
  parts: { name: string; value: number }[]
  /** The part read at rest. Defaults to the first. */
  highlight?: string
  /** People instead of squares, when each one is a person. */
  people?: boolean
  empty?: string
}

const PERSON = "M50 12a17 17 0 1 1 0 34 17 17 0 0 1 0-34zM18 92V79a27 27 0 0 1 27-27h10a27 27 0 0 1 27 27v13z"

/** Shares out exactly 100, giving what is left over to the parts that lost the most by rounding. */
function outOf100(values: number[]) {
  const whole = values.reduce((a, b) => a + b, 0)
  const exact = values.map((v) => (v / whole) * 100)
  const counts = exact.map(Math.floor)
  const order = exact.map((_, i) => i).sort((a, b) => (exact[b] % 1) - (exact[a] % 1))
  for (let left = 100 - counts.reduce((a, b) => a + b, 0), n = 0; left > 0; left--, n++) counts[order[n]]++
  return counts
}

/** A share people can count: 100 squares, some of them this. The squares of the part you read melt into one shape. */
export function SquareChart({ label, of, parts, highlight, people, empty = "Nothing to count yet." }: Props) {
  const [near, setNear] = useState<number>()
  const [held, setHeld] = useState<number>()

  if (!(parts.reduce((sum, p) => sum + p.value, 0) > 0)) return <ChartEmpty label={label}>{empty}</ChartEmpty>

  const counts = outOf100(parts.map((p) => p.value))
  const chosen = Math.max(0, parts.findIndex((p) => p.name === highlight))
  const own = [near, held, chosen].find((n) => n !== undefined && n < parts.length)!
  const owner = counts.flatMap((n, i) => Array<number>(n).fill(i))
  const same = (a: number, b: number) => b >= 0 && b < 100 && owner[a] === owner[b]
  const count = (i: number) => (counts[i] ? String(counts[i]) : "Under 1")

  return (
    <figure className="@container w-full min-w-0">
      <ChartHead label={label} headline={`${count(own)} of 100`} reading={near !== undefined} note={`${of} ${parts[own].name}`} />
      <div className="mt-6 grid items-end gap-x-10 gap-y-6 @xl:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
        <div aria-hidden="true" onPointerLeave={() => setNear(undefined)} className="grid aspect-square w-full max-w-80 grid-cols-10">
          {owner.map((part, i) => {
            const on = part === own
            const column = i % 10
            const joins = { top: same(i, i - 10), bottom: same(i, i + 10), left: column > 0 && same(i, i - 1), right: column < 9 && same(i, i + 1) }
            const inset = (joined: boolean) => (on && joined ? "-0.6px" : "7%")
            const round = (a: boolean, b: boolean) => (on && (a || b) ? 0 : on ? 8 : 5)
            const look = `transition-[inset,border-radius,background-color,fill,scale] ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none starting:scale-0 ${on ? "duration-420" : "duration-300"}`
            const style = { transitionDelay: `0s, 0s, 0s, 0s, ${i * 7}ms` }
            return (
              <span key={i} onPointerEnter={(e) => e.pointerType === "mouse" && setNear(part)} onClick={() => setHeld(part)} className="relative cursor-pointer">
                {people ? (
                  <svg viewBox="0 0 100 100" style={style} className={`absolute inset-[4%] ${look} ${on ? "fill-on-ground" : "fill-on-ground-muted/40"}`}>
                    <path d={PERSON} />
                  </svg>
                ) : (
                  <span
                    className={`absolute ${look} ${on ? "bg-on-ground" : "bg-on-ground-muted/35"}`}
                    style={{
                      ...style,
                      top: inset(joins.top),
                      right: inset(joins.right),
                      bottom: inset(joins.bottom),
                      left: inset(joins.left),
                      borderRadius: `${round(joins.top, joins.left)}px ${round(joins.top, joins.right)}px ${round(joins.bottom, joins.right)}px ${round(joins.bottom, joins.left)}px`,
                    }}
                  />
                )}
              </span>
            )
          })}
        </div>
        <div role="group" aria-label={`${label}, of 100 ${of}`}>
          {parts.map((p, i) => (
            <button
              key={p.name}
              type="button"
              aria-pressed={i === own}
              onPointerEnter={(e) => e.pointerType === "mouse" && setNear(i)}
              onPointerLeave={() => setNear(undefined)}
              onFocus={(e) => e.currentTarget.matches(":focus-visible") && setNear(i)}
              onBlur={() => setNear(undefined)}
              onClick={() => setHeld(i)}
              className={`flex h-12 w-full cursor-pointer items-center gap-4 border-t border-on-ground/12 text-left text-[16px] leading-6 tracking-[-0.02em] transition-colors duration-150 outline-none focus-visible:rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-solid focus-visible:outline-focus ${i === own ? "font-medium" : "text-on-ground-muted"}`}
            >
              <span className={`shrink-0 tabular-nums ${counts[i] ? "w-7" : ""}`}>{count(i)}</span>
              <span className="min-w-0 truncate">{p.name}</span>
            </button>
          ))}
        </div>
      </div>
      <ChartTable label={label} head={["Part", `Of 100 ${of}`]} rows={parts.map((p, i) => [p.name, count(i)])} />
    </figure>
  )
}
