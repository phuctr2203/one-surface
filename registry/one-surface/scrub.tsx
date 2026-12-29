"use client"

import { useState, type KeyboardEvent, type PointerEvent } from "react"

type Props = {
  /** What is being read, such as "Revenue by day". */
  label: string
  count: number
  at?: number
  onMove: (at?: number) => void
  /** The reading at one place, in words. */
  read: (at: number) => string
  /** Points sit on the edges, as in a line. Slots share the width, as in bars. */
  fit?: "points" | "slots"
}

/** Lies over a drawing so it can be read by pointer, finger, or arrow keys. */
export function Scrub({ label, count, at, onMove, read, fit = "slots" }: Props) {
  const [held, setHeld] = useState(count - 1)

  const move = (to: number) => {
    const next = Math.min(count - 1, Math.max(0, to))
    setHeld(next)
    onMove(next)
  }

  const onPointer = (e: PointerEvent) => {
    const { left, width } = e.currentTarget.getBoundingClientRect()
    const part = (e.clientX - left) / width
    move(fit === "points" ? Math.round(part * (count - 1)) : Math.floor(part * count))
  }

  const onKeyDown = (e: KeyboardEvent) => {
    const to = { ArrowLeft: held - 1, ArrowDown: held - 1, ArrowRight: held + 1, ArrowUp: held + 1, Home: 0, End: count - 1 }[e.key]
    if (to === undefined) return
    e.preventDefault()
    move(to)
  }

  if (!count) return null
  const now = Math.min(at ?? held, count - 1)
  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={1}
      aria-valuemax={count}
      aria-valuenow={now + 1}
      aria-valuetext={read(now)}
      onPointerMove={onPointer}
      onPointerDown={onPointer}
      onPointerLeave={(e) => e.pointerType === "mouse" && onMove(undefined)}
      onKeyDown={onKeyDown}
      onFocus={(e) => e.currentTarget.matches(":focus-visible") && move(held)}
      onBlur={() => onMove(undefined)}
      className="absolute inset-0 cursor-crosshair touch-pan-y rounded-lg outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-solid focus-visible:outline-focus"
    />
  )
}
