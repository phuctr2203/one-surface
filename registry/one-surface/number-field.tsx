"use client"

import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react"
import { Field, FIELD, INPUT, noteId, type FieldProps } from "./field"
import { isStill } from "./motion"

type Props = FieldProps & {
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  step?: number
  /** Short word after the number, such as "days". */
  unit?: string
  disabled?: boolean
}

/** A number to type, or to nudge with the buttons and arrow keys. Hold a button to keep going. */
export function NumberField({ label, hint, error, value, onChange, min = -Infinity, max = Infinity, step = 1, unit, disabled }: Props) {
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const latest = useRef(value)
  const timer = useRef(0)
  const [draft, setDraft] = useState<string>()
  const places = (String(step).split(".")[1] ?? "").length
  const show = (n: number) => n.toFixed(places)

  useEffect(() => {
    latest.current = value
  }, [value])
  const stop = () => clearTimeout(timer.current)
  useEffect(() => stop, [])

  const set = (to: number) => {
    const next = Number(show(Math.min(max, Math.max(min, to))))
    setDraft(undefined)
    if (next === latest.current) return false
    latest.current = next
    onChange(next)
    return true
  }

  const typed = () => {
    const n = draft?.trim() ? Number(draft.replace(",", ".")) : NaN
    return Number.isFinite(n) ? n : latest.current
  }

  const nudge = (by: number) => {
    const moved = set(typed() + by * step)
    if (moved && !isStill())
      input.current?.animate([{ transform: `translateY(${by > 0 ? 9 : -9}px)`, opacity: 0.2 }, { transform: "none", opacity: 1 }], { duration: 160, easing: "ease-out" })
    return moved
  }

  const hold = (e: PointerEvent, by: number) => {
    if (e.button) return
    if (e.pointerType === "mouse") input.current?.focus()
    nudge(by)
    const again = () => {
      if (nudge(by)) timer.current = window.setTimeout(again, 70)
    }
    stop()
    timer.current = window.setTimeout(again, 450)
  }

  const onKeyDown = (e: KeyboardEvent) => {
    const by = { ArrowUp: 1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[e.key]
    if (by) {
      e.preventDefault()
      nudge(by)
    }
    if (e.key === "Enter") set(typed())
  }

  const button = (by: 1 | -1) => (
    <button
      type="button"
      tabIndex={-1}
      aria-label={`${by > 0 ? "Increase" : "Decrease"} ${label}`}
      disabled={disabled || (by > 0 ? value >= max : value <= min)}
      onMouseDown={(e) => e.preventDefault()}
      onPointerDown={(e) => hold(e, by)}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
      onClick={(e) => e.detail === 0 && nudge(by)}
      className="grid size-11 shrink-0 cursor-pointer touch-manipulation place-items-center rounded-full transition-[background-color,scale] duration-150 outline-none select-none hover:bg-current/8 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus active:scale-90 disabled:cursor-not-allowed disabled:bg-transparent disabled:opacity-35 disabled:active:scale-100 motion-reduce:transition-none"
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" aria-hidden="true">
        <path d={by > 0 ? "M12 5v14M5 12h14" : "M5 12h14"} />
      </svg>
    </button>
  )

  return (
    <Field id={id} label={label} hint={hint} error={error} off={disabled}>
      <div className={`flex h-12 items-center rounded-surface pr-0.5 pl-5 ${FIELD}`}>
        <div
          className="flex h-full min-w-0 flex-1 cursor-text items-center gap-1.5 overflow-hidden"
          onMouseDown={(e) => {
            if (e.target === input.current) return
            e.preventDefault()
            input.current?.focus()
          }}
        >
          <input
            ref={input}
            id={id}
            role="spinbutton"
            // The number keys of an iPhone have no minus.
            inputMode={Number.isFinite(min) && min < 0 ? "text" : places ? "decimal" : "numeric"}
            autoComplete="off"
            aria-valuenow={value}
            aria-valuetext={unit && `${show(value)} ${unit}`}
            aria-valuemin={Number.isFinite(min) ? min : undefined}
            aria-valuemax={Number.isFinite(max) ? max : undefined}
            aria-invalid={!!error}
            aria-describedby={noteId(id, { hint, error })}
            disabled={disabled}
            value={draft ?? show(value)}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => set(typed())}
            onKeyDown={onKeyDown}
            className={`h-full tabular-nums ${INPUT} ${unit ? "field-sizing-content max-w-full flex-none!" : ""}`}
          />
          {unit && (
            <span aria-hidden="true" className="shrink-0 text-[16px] leading-6 tracking-[-0.015em] text-on-ground-muted transition-colors duration-200 group-focus-within/field:text-ink-muted">
              {unit}
            </span>
          )}
        </div>
        {button(-1)}
        {button(1)}
      </div>
    </Field>
  )
}
