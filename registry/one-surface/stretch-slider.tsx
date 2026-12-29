"use client"

import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react"
import { FieldNote, noteId, type FieldProps } from "./field"
import { isStill, spring } from "./motion"
import { resist } from "./pull"

const NUB = 22
const REACH = 18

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

/** A bar that holds its own name and value. Pull past either end and the whole bar gives a little. */
export function StretchSlider({ label, hint, error, value, onChange, min = 0, max = 100, step = 1, format = String, disabled }: Props) {
  const id = useId()
  const track = useRef<HTMLDivElement>(null)
  const timer = useRef(0)
  const [pulling, setPulling] = useState(false)
  const [past, setPast] = useState(0)
  const places = (String(step).split(".")[1] ?? "").length
  const at = Math.min(1, Math.max(0, (value - min) / (max - min)))
  const coarse = (max - min) / step <= 24
  useEffect(() => () => clearTimeout(timer.current), [])

  const follow = (x: number) => {
    const { left, width } = track.current!.getBoundingClientRect()
    const part = Math.min(1, Math.max(0, (x - left - NUB) / (width - NUB)))
    const next = Number(Math.min(max, min + Math.round((part * (max - min)) / step) * step).toFixed(places))
    if (next !== value) onChange(next)
    if (!isStill()) setPast(resist(Math.min(0, x - left) + Math.max(0, x - left - width), REACH))
  }

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (disabled || e.button) return
    e.currentTarget.setPointerCapture(e.pointerId)
    follow(e.clientX)
  }
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
    setPulling(true)
    follow(e.clientX)
  }
  const stop = () => {
    setPulling(false)
    setPast(0)
  }

  const bump = (e: KeyboardEvent) => {
    const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]
    if (!by || isStill() || value !== (by > 0 ? max : min)) return
    setPast(by * 8)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setPast(0), 110)
  }

  const thin = Math.abs(past) / 9
  const give = pulling ? "0ms" : `${past ? 110 : 520}ms`
  const lit = `inset(0 calc((100% - ${NUB}px) * ${1 - at}) 0 0 round 0 12px 12px 0)`
  const face = (main: boolean) => (
    <span aria-hidden={main ? undefined : "true"} className="absolute inset-0 flex items-center justify-between gap-4 px-6.5">
      {main ? (
        <label htmlFor={id} className="pointer-events-none truncate text-[16px] leading-6 font-medium tracking-[-0.02em]">
          {label}
        </label>
      ) : (
        <span className="truncate bg-surface text-[16px] leading-6 font-medium tracking-[-0.02em]">{label}</span>
      )}
      <span aria-hidden="true" className={`shrink-0 text-[24px] leading-8 font-medium tracking-[-0.045em] tabular-nums ${main ? "" : "bg-surface"}`}>
        {format(value)}
      </span>
    </span>
  )

  return (
    <div data-off={disabled || undefined} className="flex w-full flex-col">
      <div
        ref={track}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={stop}
        onPointerCancel={stop}
        className={`group/bar relative h-16 touch-pan-y select-none ${disabled ? "cursor-not-allowed" : "cursor-grab active:cursor-grabbing"}`}
      >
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
          onKeyDown={bump}
          className="pointer-events-none absolute inset-0 size-full opacity-0"
        />
        <div
          style={{ inset: `${thin}px ${Math.min(0, -past)}px ${thin}px ${Math.min(0, past)}px`, transition: `inset ${give} ${past ? "ease-out" : spring()}` }}
          className={`pointer-events-none absolute overflow-clip rounded-surface outline-2 outline-offset-2 outline-transparent group-has-[:focus-visible]/bar:outline-focus ${disabled ? "bg-quiet/50 text-on-ground-muted" : "bg-quiet text-on-ground"} ${error ? "not-group-has-[:focus-visible]/bar:-outline-offset-2 not-group-has-[:focus-visible]/bar:outline-on-ground-alert" : ""}`}
        >
          {face(true)}
          <span
            aria-hidden="true"
            style={{ clipPath: lit, transitionDuration: pulling && !coarse ? "0ms" : pulling ? "140ms" : "320ms" }}
            className={`absolute inset-0 transition-[clip-path] ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none ${disabled ? "hidden" : "bg-surface text-ink"}`}
          >
            <span
              style={{ right: `calc((100% - ${NUB}px) * ${1 - at} + 9px)`, transitionDuration: pulling && !coarse ? "0ms" : pulling ? "140ms" : "320ms" }}
              className="absolute inset-y-0 flex items-center transition-[right] ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none"
            >
              <span className="h-5 w-1 rounded-full bg-ink transition-[height] duration-200 ease-out group-hover/bar:h-6 group-active/bar:h-8 motion-reduce:transition-none" />
            </span>
            {face(false)}
          </span>
          {disabled && <span aria-hidden="true" style={{ clipPath: lit }} className="absolute inset-0 bg-on-ground/6" />}
        </div>
      </div>
      <FieldNote id={id} hint={hint} error={error} />
    </div>
  )
}
