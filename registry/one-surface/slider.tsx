"use client"

import { useId, useState } from "react"
import { FieldNote, noteId, type FieldProps } from "./field"

type Props = FieldProps & {
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  step?: number
  /** How the value reads, such as (n) => `${n}%`. */
  format?: (value: number) => string
  disabled?: boolean
}

/** A bar you pull. The filled part is the surface. */
export function Slider({ label, hint, error, value, onChange, min = 0, max = 100, step = 1, format = String, disabled }: Props) {
  const id = useId()
  const [pulling, setPulling] = useState(false)
  const at = Math.min(1, Math.max(0, (value - min) / (max - min)))
  const stops = Math.round((max - min) / step)

  return (
    <div data-off={disabled || undefined} className="flex w-full flex-col">
      <div className="flex justify-between gap-4 px-5 pb-2 text-[14px] leading-5 font-medium tracking-[-0.01em]">
        <label htmlFor={id}>{label}</label>
        <span aria-hidden="true" className={`shrink-0 tabular-nums ${disabled ? "text-on-ground-muted" : ""}`}>
          {format(value)}
        </span>
      </div>
      <div
        className={`group/slider relative h-12 rounded-surface outline-2 outline-offset-2 outline-transparent has-[:focus-visible]:outline-focus ${disabled ? "bg-quiet/50" : "bg-quiet"}`}
      >
        {stops <= 10 &&
          Array.from({ length: stops + 1 }, (_, i) => (
            <span key={i} className="absolute top-1/2 size-1 -translate-1/2 rounded-full bg-on-ground-muted" style={{ left: `calc(24px + (100% - 48px) * ${i / stops})` }} />
          ))}
        <div
          className={`absolute inset-y-0 left-0 rounded-surface ${disabled ? "bg-on-ground-muted/40" : "bg-surface"} ${pulling ? "" : "transition-[width] duration-250 ease-out motion-reduce:transition-none"}`}
          style={{ width: `calc(48px + (100% - 48px) * ${at})` }}
        >
          <span
            className={`absolute top-1/2 right-[22px] h-4 w-1 -translate-y-1/2 rounded-full transition-[height] duration-200 ease-out motion-reduce:transition-none ${disabled ? "bg-ground" : "bg-ink group-hover/slider:h-5 group-active/slider:h-6"}`}
          />
        </div>
        {error && <span className="absolute inset-0 rounded-surface outline-2 -outline-offset-2 outline-on-ground-alert group-has-[:focus-visible]/slider:hidden" />}
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          disabled={disabled}
          aria-valuetext={format(value)}
          aria-invalid={!!error}
          aria-describedby={noteId(id, { hint, error })}
          onChange={(e) => onChange(e.target.valueAsNumber)}
          onPointerMove={(e) => e.buttons && setPulling(true)}
          onPointerUp={() => setPulling(false)}
          onPointerCancel={() => setPulling(false)}
          className="absolute inset-0 size-full cursor-grab touch-pan-y appearance-none opacity-0 active:cursor-grabbing disabled:cursor-not-allowed [&::-moz-range-thumb]:size-12 [&::-moz-range-thumb]:border-0 [&::-webkit-slider-thumb]:size-12 [&::-webkit-slider-thumb]:appearance-none"
        />
      </div>
      <FieldNote id={id} hint={hint} error={error} />
    </div>
  )
}
