"use client"

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react"
import { FieldNote, noteId, type FieldProps } from "./field"
import { RollingNumber } from "./rolling-number"
import { isStill } from "./motion"
import { resist } from "./pull"

const GAP = 12
const GLIDE = 210

type Props = FieldProps & {
  value: number
  onChange: (value: number) => void
  min: number
  max: number
  step?: number
  /** Short word after the number, such as "kg". */
  unit?: string
  /** How many steps between two numbers on the ruler. */
  every?: number
}

/** A ruler that slides under a fixed window. Throw it and it slows down, then stops on a whole step. */
export function RulerSlider({ label, hint, error, value, onChange, min, max, step = 1, unit, every = 10 }: Props) {
  const id = useId()
  const places = (String(step).split(".")[1] ?? "").length
  const last = Math.round((max - min) / step)
  const show = (i: number) => (min + i * step).toFixed(places)
  const clamp = (i: number) => Math.min(last, Math.max(0, i))
  const now = clamp(Math.round((value - min) / step))

  const bar = useRef<HTMLDivElement>(null)
  const [first] = useState(now)
  const at = useRef(now)
  const sent = useRef(now)
  const frame = useRef(0)
  const idle = useRef(0)
  const drag = useRef<{ x: number; from: number; far: number; speed: number; time: number }>(undefined)

  const place = (to: number) => {
    at.current = to
    const over = to - clamp(to)
    bar.current?.style.setProperty("--at", String(clamp(to) + resist(over * GAP, 56) / GAP))
  }
  const send = (i: number) => {
    if (i === sent.current) return
    sent.current = i
    onChange(Number(show(i)))
  }

  /** Slows to a stop at a step. Speed is in steps per millisecond. */
  const glide = (to: number, speed: number, telling: boolean) => {
    cancelAnimationFrame(frame.current)
    if (isStill()) {
      place(to)
      if (telling) send(to)
      return
    }
    const lag = telling ? GLIDE : 90
    const away = at.current - to
    const push = speed + away / lag
    const start = performance.now()
    const tick = (time: number) => {
      const t = Math.max(0, time - start)
      const left = (away + push * t) * Math.exp(-t / lag)
      const done = t > lag && Math.abs(left) < 0.04
      place(done ? to : to + left)
      if (telling) send(clamp(Math.round(at.current)))
      if (!done) frame.current = requestAnimationFrame(tick)
    }
    frame.current = requestAnimationFrame(tick)
  }
  const coast = (speed: number) => glide(clamp(Math.round(at.current + speed * GLIDE)), speed, true)

  const act = useRef({ glide, coast, place, send })
  useLayoutEffect(() => {
    act.current = { glide, coast, place, send }
  })
  useEffect(() => {
    if (now === sent.current) return
    sent.current = now
    act.current.glide(now, 0, false)
  }, [now])

  useEffect(() => {
    const el = bar.current!
    const onWheel = (e: WheelEvent) => {
      const across = Math.abs(e.deltaX) > Math.abs(e.deltaY)
      if (!across && document.activeElement !== el) return
      e.preventDefault()
      cancelAnimationFrame(frame.current)
      act.current.place(Math.min(last + 3, Math.max(-3, at.current + (across ? e.deltaX : e.deltaY / 4) / GAP)))
      act.current.send(Math.min(last, Math.max(0, Math.round(at.current))))
      clearTimeout(idle.current)
      idle.current = window.setTimeout(() => act.current.coast(0), 90)
    }
    el.addEventListener("wheel", onWheel, { passive: false })
    return () => el.removeEventListener("wheel", onWheel)
  }, [last])
  useEffect(
    () => () => {
      cancelAnimationFrame(frame.current)
      clearTimeout(idle.current)
    },
    [],
  )

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button) return
    cancelAnimationFrame(frame.current)
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { x: e.clientX, from: at.current, far: 0, speed: 0, time: e.timeStamp }
  }
  const onPointerMove = (e: PointerEvent) => {
    const d = drag.current
    if (!d) return
    const to = d.from - (e.clientX - d.x) / GAP
    const pace = (to - at.current) / Math.max(1, e.timeStamp - d.time)
    d.speed = d.speed * 0.6 + pace * 0.4
    d.time = e.timeStamp
    d.far = Math.max(d.far, Math.abs(e.clientX - d.x))
    place(to)
    send(clamp(Math.round(to)))
  }
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d) return
    drag.current = undefined
    if (d.far > 4) return coast(e.timeStamp - d.time > 60 ? 0 : d.speed)
    const { left, width } = e.currentTarget.getBoundingClientRect()
    glide(clamp(Math.round(at.current + (e.clientX - left - width / 2) / GAP)), 0, true)
  }

  const onKeyDown = (e: KeyboardEvent) => {
    const far = e.shiftKey ? every : 1
    const to = { ArrowLeft: now - far, ArrowDown: now - far, ArrowRight: now + far, ArrowUp: now + far, PageDown: now - every, PageUp: now + every, Home: 0, End: last }[e.key]
    if (to === undefined) return
    e.preventDefault()
    const next = clamp(to)
    if (next === now) return glide(now, next ? 0.012 : -0.012, false)
    send(next)
    glide(next, 0, false)
  }

  /** Numbers sit on round values, wherever the ruler starts. */
  const off = Math.round(min / step)
  const middle = every % 2 ? every : every / 2
  const numbers = Array.from({ length: last + 1 }, (_, i) => i).filter((i) => (i + off) % every === 0)
  const lines = (own: (i: number) => boolean, height: number) => Array.from({ length: last + 1 }, (_, i) => (own(Math.abs(i + off)) ? `M${i * GAP + 1} 0v${height}` : "")).join("")
  const small = lines((i) => i % middle > 0, 14)
  const half = lines((i) => i % every > 0 && i % middle === 0, 20)
  const long = lines((i) => i % every === 0, 28)

  const ruler = (
    <span aria-hidden="true" className="absolute top-5 left-1/2 block [transform:translateX(calc(var(--at)*-12px))] will-change-transform">
      <svg width={last * GAP + 2} height="28" fill="none" stroke="currentColor" strokeWidth="2" className="-ml-px block">
        <path d={small} className="opacity-45" />
        <path d={half} className="opacity-70" />
        <path d={long} />
      </svg>
      {numbers.map((i) => (
        <span key={i} style={{ left: i * GAP }} className="absolute top-9 -translate-x-1/2 text-[14px] leading-5 font-medium tracking-[-0.01em] whitespace-nowrap tabular-nums">
          {show(i)}
        </span>
      ))}
    </span>
  )

  return (
    <div className="@container flex w-full flex-col">
      <p className="text-center text-[14px] leading-5 font-medium tracking-[-0.01em]">{label}</p>
      <p aria-hidden="true" className="mt-1 mb-4 flex items-baseline justify-center text-[clamp(64px,22cqw,88px)] leading-none">
        <RollingNumber quick>{show(now)}</RollingNumber>
        {unit && <span className="w-0 text-[20px] leading-7 tracking-[-0.03em] whitespace-nowrap text-on-ground-muted">{unit}</span>}
      </p>
      <div
        ref={bar}
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={Number(show(now))}
        aria-valuetext={unit ? `${show(now)} ${unit}` : show(now)}
        aria-describedby={noteId(id, { hint, error })}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          drag.current = undefined
          coast(0)
        }}
        onKeyDown={onKeyDown}
        style={{ "--at": first } as CSSProperties}
        className={`group/ruler relative h-24 cursor-grab touch-pan-y overflow-clip rounded-surface bg-quiet text-on-ground-muted outline-none select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus active:cursor-grabbing ${error ? "not-focus-visible:outline-2! not-focus-visible:-outline-offset-2! not-focus-visible:outline-solid! not-focus-visible:outline-on-ground-alert!" : ""}`}
      >
        {ruler}
        <span aria-hidden="true" className="absolute inset-y-0 left-1/2 w-24 -translate-x-1/2 overflow-clip rounded-surface bg-surface text-ink">
          {ruler}
          <span className="absolute top-0 left-1/2 h-12 w-1 -translate-x-1/2 rounded-b-full bg-ink" />
        </span>
      </div>
      <FieldNote id={id} hint={hint} error={error} />
    </div>
  )
}
