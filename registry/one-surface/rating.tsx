"use client"

import { useId, useRef, useState, type PointerEvent } from "react"
import { FieldNote, noteId, type FieldProps } from "./field"

type Words = [string, string, string, string, string]

const WORDS: Words = ["Bad", "Poor", "Fine", "Good", "Great"]
const MOVE = "duration-360 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none"

type Props = FieldProps & {
  /** From 1 to 5. */
  value?: number
  onChange: (value: number) => void
  /** What each step means, from worst to best. */
  words?: Words
  /** The large words before anything is picked. */
  placeholder?: string
  name?: string
  disabled?: boolean
}

/** One to five. The surface grows to the number you point at, and the word above it changes with it. */
export function Rating({ label, hint, error, value = 0, onChange, words = WORDS, placeholder = "Not rated yet", name, disabled }: Props) {
  const id = useId()
  const bar = useRef<HTMLDivElement>(null)
  const [pointed, setPointed] = useState<number>()
  const at = pointed ?? value

  const under = (e: PointerEvent) => {
    const { left, width } = bar.current!.getBoundingClientRect()
    return Math.min(5, Math.max(1, Math.ceil(((e.clientX - left) / width) * 5)))
  }

  const numbers = [1, 2, 3, 4, 5]
  const cell = "flex h-12 flex-1 items-center justify-center text-[16px] leading-6 font-medium tabular-nums"

  return (
    <fieldset data-off={disabled || undefined} disabled={disabled} aria-describedby={noteId(id, { hint, error })} aria-invalid={error ? true : undefined} className="w-full min-w-0">
      <legend className="px-5 text-[14px] leading-5 font-medium tracking-[-0.01em]">{label}</legend>
      <div aria-hidden="true" className={`h-14 overflow-clip px-5 text-[40px] leading-14 font-medium tracking-[-0.05em] whitespace-nowrap ${disabled ? "text-on-ground-muted" : ""}`}>
        <div className={`transition-transform ${MOVE}`} style={{ transform: `translateY(${-at * 56}px)` }}>
          {[placeholder, ...words].map((w, i) => (
            <span key={i} className={`block h-14 truncate transition-opacity ${MOVE} ${i === at ? "" : "opacity-0"} ${i ? "" : "text-on-ground-muted"}`}>
              {w}
            </span>
          ))}
        </div>
      </div>
      <div
        ref={bar}
        onPointerMove={(e) => !disabled && (e.pointerType === "mouse" || e.buttons > 0) && setPointed(under(e))}
        onPointerLeave={() => setPointed(undefined)}
        onPointerCancel={() => setPointed(undefined)}
        onPointerUp={(e) => {
          if (disabled || e.button) return
          onChange(under(e))
          setPointed(undefined)
        }}
        className={`relative mt-1 flex touch-pan-y rounded-surface select-none outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus ${disabled ? "bg-quiet/50 text-on-ground-muted" : "bg-quiet"} ${error ? "-outline-offset-2 outline-on-ground-alert" : "outline-transparent"}`}
      >
        {numbers.map((n) => (
          <label key={n} className={`${cell} ${disabled ? "cursor-not-allowed" : "cursor-pointer"}`}>
            <input type="radio" name={name ?? id} value={n} checked={n === value} aria-label={`${words[n - 1]}, ${n} of 5`} onChange={() => onChange(n)} className="absolute opacity-0" />
            {n}
          </label>
        ))}
        <div
          aria-hidden="true"
          style={{ clipPath: `inset(0px ${(5 - at) * 20}% 0px 0px round 24px)` }}
          className={`pointer-events-none absolute inset-0 flex transition-[clip-path] ${MOVE} ${disabled ? "bg-on-ground-muted/40 text-on-ground" : "bg-surface text-ink"}`}
        >
          {numbers.map((n) => (
            <span key={n} className={cell}>
              {n}
            </span>
          ))}
        </div>
      </div>
      <FieldNote id={id} hint={hint} error={error} />
    </fieldset>
  )
}

type ValueProps = {
  /** Any number up to 5, such as 4.6. */
  value: number
  words?: Words
  /** Where it comes from: "128 orders". */
  detail?: string
}

/** A rating to read, such as an average. */
export function RatingValue({ value, words = WORDS, detail }: ValueProps) {
  const word = words[Math.min(5, Math.max(1, Math.round(value))) - 1]
  const said = Number.isInteger(value) ? String(value) : value.toFixed(1)
  const parts = (color: string) => [1, 2, 3, 4, 5].map((n) => <span key={n} className={`h-2 flex-1 ${color} ${n === 1 ? "rounded-l-full" : ""} ${n === 5 ? "rounded-r-full" : ""}`} />)
  return (
    <span className="inline-flex max-w-full flex-wrap items-center gap-x-3 gap-y-1">
      <span role="img" aria-label={`${word}, ${said} of 5`} className="inline-flex items-center gap-3">
        <span aria-hidden="true" className="min-w-12 text-[16px] leading-6 font-medium tracking-[-0.02em]">
          {word}
        </span>
        <span aria-hidden="true" className="relative flex w-30 gap-0.5">
          {parts("bg-quiet")}
          <span className="absolute inset-0 flex gap-0.5" style={{ clipPath: `inset(0 ${100 - value * 20}% 0 0)` }}>
            {parts("bg-on-ground")}
          </span>
        </span>
        <span aria-hidden="true" className="text-[16px] leading-6 tracking-[-0.015em] tabular-nums">
          {said}
        </span>
      </span>
      {detail && <span className="text-[14px] leading-5 tracking-[-0.01em] text-on-ground-muted">{detail}</span>}
    </span>
  )
}
