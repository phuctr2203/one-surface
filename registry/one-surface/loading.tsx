"use client"

import { told } from "./told"

type Props = {
  /** What is loading, for screen readers: "Loading invoices". */
  label: string
  /** The shape of what is coming. */
  shape?: "rows" | "text" | "number" | "chart"
  /** How many rows or lines. */
  count?: number
}

const bone = "block rounded-full bg-quiet"
const widths = [62, 48, 71, 55, 66, 43]
const bars = [44, 58, 50, 72, 64, 80, 69, 88, 76, 94, 82, 100]

/** Holds the place of what is loading, in its shape. Stays hidden for the first moment, so fast loads don't flash. */
export function Loading({ label, shape = "rows", count = 3 }: Props) {
  const items = Array.from({ length: count }, (_, i) => i)
  return (
    <div ref={told} className="w-full transition-opacity delay-300 duration-500 motion-reduce:transition-none starting:opacity-0">
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className="animate-pulse motion-reduce:animate-none">
        {shape === "rows" &&
          items.map((i) => (
            <div key={i} className="flex h-17 items-center gap-4 border-t border-on-ground/12 last:border-b">
              <span className={`${bone} size-10 shrink-0`} />
              <span className="flex-1">
                <span className={`${bone} h-3.5`} style={{ width: `${widths[i % 6]}%` }} />
                <span className={`${bone} mt-2.5 h-2.5`} style={{ width: `${widths[(i + 3) % 6] / 1.6}%` }} />
              </span>
              <span className={`${bone} h-3.5 w-14`} />
            </div>
          ))}
        {shape === "text" && items.map((i) => <span key={i} className={`${bone} my-2.5 h-3 first:mt-1.5`} style={{ width: i === count - 1 ? "58%" : `${100 - (i % 3) * 4}%` }} />)}
        {(shape === "number" || shape === "chart") && (
          <>
            <span className={`${bone} my-1.25 h-3.5 w-28`} />
            <span className={`${bone} mt-4 h-13 w-56 max-w-full rounded-inner!`} />
            <span className={`${bone} mt-5 h-3.5 w-40`} />
          </>
        )}
        {shape === "chart" && (
          <div className="mt-8 flex h-52 items-end border-b border-on-ground/12">
            {bars.map((h, i) => (
              <span key={i} className="flex flex-1 items-end justify-center self-stretch">
                <span className="w-[min(24px,calc(100%-2px))] rounded-t bg-quiet" style={{ height: `${h * 0.85}%` }} />
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
