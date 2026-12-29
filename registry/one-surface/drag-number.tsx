"use client"

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react"
import { RollingNumber } from "./rolling-number"
import { isStill, spring } from "./motion"
import { resist } from "./pull"

type Props = {
  /** What the number is, for screen readers: "Days before". */
  label: string
  value: number
  onChange: (value: number) => void
  min: number
  max: number
  step?: number
  /** How the number reads, such as (n) => `$${n}`. */
  format?: (value: number) => string
}

const GROWN = 1.6
const FACE = "absolute inset-0 grid place-items-center rounded-[.55em] text-center outline-none motion-reduce:transition-none!"

/** A number inside a sentence. Drag it sideways, use the arrow keys, or press it to type. */
export function DragNumber({ label, value, onChange, min, max, step = 1, format = String }: Props) {
  const drag = useRef<{ x: number; from: number; big: boolean }>(undefined)
  const timer = useRef(0)
  const back = useRef(false)
  const [held, setHeld] = useState(false)
  const [past, setPast] = useState(0)
  const [shift, setShift] = useState(0)
  const [draft, setDraft] = useState<string>()

  const places = (String(step).split(".")[1] ?? "").length
  const tidy = (n: number) => Number(Math.min(max, Math.max(min, Math.round(n / step) * step)).toFixed(places))
  const pull = Math.min(14, Math.max(3, 260 / ((max - min) / step)))
  const set = (n: number) => {
    const next = tidy(n)
    if (next !== value) onChange(next)
  }

  const nudge = (x: number) => {
    if (isStill()) return
    setPast(x)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setPast(0), 110)
  }

  useEffect(() => () => clearTimeout(timer.current), [])

  const onPointerDown = (e: PointerEvent<HTMLSpanElement>) => {
    if (e.button) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const { left, right, width } = e.currentTarget.getBoundingClientRect()
    const room = (width * (GROWN - 1)) / 2 + 12
    setShift(Math.max(0, room - left) - Math.max(0, right + room - document.documentElement.clientWidth))
    drag.current = { x: e.clientX, from: value, big: e.shiftKey }
  }
  const onPointerMove = (e: PointerEvent) => {
    const d = drag.current
    if (!d || (!held && Math.abs(e.clientX - d.x) < 4)) return
    setHeld(true)
    if (d.big !== e.shiftKey) drag.current = { x: e.clientX, from: value, big: e.shiftKey }
    const now = drag.current!
    const to = now.from + ((e.clientX - now.x) / pull) * step * (now.big ? 10 : 1)
    const over = ((to - Math.min(max, Math.max(min, to))) / step) * pull
    setPast(isStill() ? 0 : resist(over, 16))
    set(to)
  }
  const stop = (typing: boolean) => {
    if (!drag.current) return
    drag.current = undefined
    setPast(0)
    setHeld(false)
    if (typing && !held) setDraft(value.toFixed(places))
  }

  const onKeyDown = (e: KeyboardEvent) => {
    const far = e.shiftKey ? 10 : 1
    const by = { ArrowUp: far, ArrowRight: far, ArrowDown: -far, ArrowLeft: -far, PageUp: 10, PageDown: -10 }[e.key]
    if (by) {
      e.preventDefault()
      if (value === (by > 0 ? max : min)) return nudge(by > 0 ? 7 : -7)
      return set(value + by * step)
    }
    if (e.key === "Home" || e.key === "End") {
      e.preventDefault()
      return set(e.key === "Home" ? min : max)
    }
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault()
      setDraft(value.toFixed(places))
    }
    if (/^[\d-]$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault()
      setDraft(e.key)
    }
  }

  const finish = (keep: boolean) => {
    const n = Number(draft?.trim().replace(",", ".") || NaN)
    if (keep && Number.isFinite(n)) set(n)
    setDraft(undefined)
  }

  /** The widest number holds the space, so the sentence never moves. */
  const widest = [min, max, value].map((n) => format(tidy(n))).sort((a, b) => b.length - a.length)[0]

  return (
    <span className={`relative inline-block font-medium whitespace-nowrap tabular-nums ${held ? "z-20" : ""}`}>
      <span aria-hidden="true" className="invisible block px-[.6em]">
        {widest}
      </span>
      {draft === undefined ? (
        <span
          ref={(el) => {
            if (el && back.current) el.focus({ preventScroll: true })
            back.current = false
          }}
          role="spinbutton"
          tabIndex={0}
          aria-label={label}
          aria-valuenow={value}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuetext={format(value)}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={() => stop(true)}
          onPointerCancel={() => stop(false)}
          onKeyDown={onKeyDown}
          style={{
            transform: `translateX(${past + (held ? shift : 0)}px) scale(${held ? GROWN : 1}) scaleX(${1 + Math.abs(past) / 160})`,
            transition: `transform ${past && held ? "0ms" : past ? "110ms ease-out" : `420ms ${spring()}`}, background-color 200ms, color 200ms`,
          }}
          className={`${FACE} cursor-ew-resize touch-pan-y select-none after:absolute after:inset-x-0 after:top-1/2 after:h-11 after:-translate-y-1/2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus ${held ? "bg-surface text-ink ring-4 ring-ground" : "bg-quiet text-on-ground hover:bg-[color-mix(in_oklab,var(--quiet),var(--on-ground)_9%)]"}`}
        >
          <RollingNumber quick className="pr-0! tracking-[-0.045em]!">
            {format(value)}
          </RollingNumber>
        </span>
      ) : (
        <input
          autoFocus
          aria-label={label}
          inputMode={min < 0 ? "text" : places ? "decimal" : "numeric"}
          autoComplete="off"
          value={draft}
          onFocus={(e) => draft.length > 1 && e.target.select()}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => finish(true)}
          onKeyDown={(e) => {
            if (e.key !== "Enter" && e.key !== "Escape") return
            e.stopPropagation()
            back.current = true
            finish(e.key === "Enter")
          }}
          className={`${FACE} size-full bg-surface tracking-[-0.045em] text-ink`}
        />
      )}
    </span>
  )
}
