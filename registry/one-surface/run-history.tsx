"use client"

import { useState } from "react"
import { Scrub } from "./scrub"

export type Run = {
  id: string | number
  ok: boolean
  /** How long it took, or any other size worth comparing. */
  size: number
  /** When it ran and what happened: "Dec 23, 41 s". */
  label: string
}

type Props = {
  /** Oldest first. */
  runs: Run[]
  /** What the row of bars shows, for screen readers: "Nightly backup runs". */
  label: string
  /** How many places to keep, so rows line up. */
  slots?: number
  /** Dims everything, for something paused. */
  dim?: boolean
}

/** The last runs of one thing. Failures stand out, and pointing at a bar names it. */
export function RunHistory({ runs, label, slots = 20, dim }: Props) {
  const [at, setAt] = useState<number>()
  const shown = runs.slice(-slots)
  const failed = shown.filter((r) => !r.ok).length
  const top = Math.max(...shown.map((r) => r.size), Number.MIN_VALUE)
  const summary = shown.length ? `${failed || "None"} of ${shown.length} failed` : "No runs yet"

  return (
    <div className="w-full max-w-60">
      <div className="relative flex h-9 items-end gap-[3px]">
        {shown.map((r, i) => (
          <span
            key={r.id}
            className={`min-w-0 flex-1 origin-bottom rounded-full transition-[scale,background-color,opacity] duration-400 ease-out motion-reduce:transition-none starting:scale-y-0 ${
              r.ok ? (at === i ? "bg-on-ground" : "bg-on-ground-muted/60") : "bg-on-ground-alert"
            } ${dim || (at !== undefined && at !== i) ? "opacity-45" : ""}`}
            style={{ height: `${Math.max(12, (r.size / top) * 100)}%` }}
          />
        ))}
        {Array.from({ length: slots - shown.length }, (_, i) => (
          <span key={`empty-${i}`} className="h-1 min-w-0 flex-1 rounded-full bg-quiet" />
        ))}
        {shown.length > 0 && (
          <div className="absolute -inset-y-1 left-0" style={{ width: `${(shown.length / slots) * 100}%` }}>
            <Scrub label={label} count={shown.length} at={at} onMove={setAt} read={(i) => `${shown[i].label}${shown[i].ok ? "" : ", failed"}`} />
          </div>
        )}
      </div>
      <p className={`mt-1.5 truncate text-[14px] leading-5 tracking-[-0.01em] tabular-nums ${at !== undefined && !shown[at]?.ok ? "text-on-ground-alert" : "text-on-ground-muted"}`}>{at === undefined ? summary : shown[at]?.label}</p>
    </div>
  )
}
