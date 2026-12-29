"use client"

import { useId, useState } from "react"
import { Field, noteId, type FieldProps } from "./field"
import { useSpotlight } from "./motion"

type Props = FieldProps & {
  value: string
  onChange: (value: string) => void
  /** Called once every box is filled. */
  onComplete?: (value: string) => void
  length?: number
  disabled?: boolean
}

const CELL = "relative grid h-14 flex-1 place-items-center rounded-inner text-[24px] leading-8 font-medium tracking-[-0.02em] tabular-nums"

/** A code from an email or an app. The surface steps along as you type, and pasting fills every box. */
export function CodeField({ label, hint, error, value, onChange, onComplete, length = 6, disabled }: Props) {
  const id = useId()
  const [focused, setFocused] = useState(false)
  const at = Math.min(value.length, length - 1)
  const { box, lit } = useSpotlight<HTMLDivElement, HTMLDivElement>(focused ? String(at) : undefined, 16, { whole: true })
  const cells = Array.from({ length }, (_, i) => i)

  const digit = (i: number) =>
    value[i] && (
      <span key={value[i]} className="transition-[scale,opacity] duration-200 ease-out motion-reduce:transition-none starting:scale-50 starting:opacity-0">
        {value[i]}
      </span>
    )

  return (
    <Field id={id} label={label} hint={hint} error={error} off={disabled}>
      <div ref={box} className="relative flex gap-1.5">
        {cells.map((i) => (
          <span
            key={i}
            data-value={i}
            aria-hidden="true"
            className={`${CELL} outline-2 -outline-offset-2 ${disabled ? "bg-quiet/50 text-on-ground-muted" : "bg-quiet"} ${error ? "outline-on-ground-alert" : "outline-transparent"}`}
          >
            {digit(i)}
          </span>
        ))}
        <div ref={lit} aria-hidden="true" className="pointer-events-none absolute inset-0 flex gap-1.5 bg-surface text-ink [clip-path:inset(50%)]">
          {cells.map((i) => (
            <span key={i} className={CELL}>
              {digit(i)}
              {focused && i === value.length && <span className="absolute h-6 w-0.5 animate-pulse rounded-full bg-ink motion-reduce:animate-none" />}
            </span>
          ))}
        </div>
        <input
          id={id}
          inputMode="numeric"
          autoComplete="one-time-code"
          disabled={disabled}
          aria-invalid={!!error}
          aria-describedby={noteId(id, { hint, error })}
          value={value}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onSelect={(e) => {
            const { selectionStart: a, selectionEnd: b, value: v } = e.currentTarget
            if (a === b && a !== v.length) e.currentTarget.setSelectionRange(v.length, v.length)
          }}
          onChange={(e) => {
            const to = e.target.value.replace(/\D/g, "").slice(0, length)
            if (to === value) return
            onChange(to)
            if (to.length === length) onComplete?.(to)
          }}
          className="absolute inset-0 size-full cursor-text text-[16px] opacity-0 disabled:cursor-not-allowed"
        />
      </div>
    </Field>
  )
}
