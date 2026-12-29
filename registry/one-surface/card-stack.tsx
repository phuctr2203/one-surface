"use client"

import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react"
import { Button } from "./button"
import { useKeepFocus } from "./keep-focus"
import { RollingNumber } from "./rolling-number"

const FAR = 112
const FLICK = 0.5

type Side<T> = {
  /** What it does, such as "Approve". */
  label: string
  /** The color that fills the button as the card moves towards it. */
  tone?: "done" | "danger"
  onSend: (item: T) => void
}

type Props<T> = {
  /** What is in the pile, such as "Messages to review". */
  label: string
  items: T[]
  id: (item: T) => string
  /** One card. Draw it in surface colors. */
  show: (item: T) => ReactNode
  left: Side<T>
  right: Side<T>
  /** Called when the last card is put back, so you can undo what it did. */
  onBack?: (item: T) => void
  /** Shown when the pile is empty. Say how it went. */
  done?: ReactNode
}

const fills = { done: "bg-done text-on-state", danger: "bg-danger text-white", none: "bg-surface text-ink" }

/** A pile to go through one by one. Pull a card towards a button and the button fills up, because both do the same thing. */
export function CardStack<T>({ label, items, id, show, left, right, onBack, done = "Nothing left to look at." }: Props<T>) {
  const whole = useRef<HTMLElement>(null)
  useKeepFocus(whole)
  const [sent, setSent] = useState<{ id: string; side: number }[]>([])
  const [x, setX] = useState(0)
  const [held, setHeld] = useState(false)
  const [catches, setCatches] = useState({ times: 0, side: 0 })
  const pull = useRef<{ x: number; y: number; moving: boolean; last: number; time: number; speed: number }>(undefined)

  const rest = items.filter((i) => !sent.some((s) => s.id === id(i)))
  const last = sent.at(-1)
  const gone = items.find((i) => id(i) === last?.id)
  const shown = [...(gone ? [gone] : []), ...rest.slice(0, 4)]
  const part = Math.min(1, Math.abs(x) / FAR)

  const send = (side: number) => {
    if (!rest.length) return
    setSent([...sent, { id: id(rest[0]), side }])
    setX(0)
    setCatches({ times: catches.times + 1, side })
    ;(side < 0 ? left : right).onSend(rest[0])
  }
  const back = () => {
    if (!last) return
    setSent(sent.slice(0, -1))
    if (gone) onBack?.(gone)
  }

  const onPointerMove = (e: PointerEvent) => {
    const p = pull.current
    if (!p) return
    const dx = e.clientX - p.x
    if (!p.moving) {
      if (Math.abs(e.clientY - p.y) > 8) return void (pull.current = undefined)
      if (Math.abs(dx) < 8) return
      p.moving = true
      p.x = e.clientX
      e.currentTarget.setPointerCapture(e.pointerId)
      return setHeld(true)
    }
    p.speed = (e.clientX - p.last) / Math.max(1, e.timeStamp - p.time)
    p.last = e.clientX
    p.time = e.timeStamp
    setX(Math.abs(dx) > FAR ? Math.sign(dx) * (FAR + (Math.abs(dx) - FAR) * 0.4) : dx)
  }
  const drop = (e: PointerEvent) => {
    const p = pull.current
    pull.current = undefined
    if (!p?.moving) return
    setHeld(false)
    const flick = Math.abs(p.speed) > FLICK && Math.sign(p.speed) === Math.sign(x) && Math.abs(x) > 24
    if (e.type === "pointerup" && (part === 1 || flick)) send(Math.sign(x))
    else setX(0)
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "ArrowLeft") send(-1)
    else if (e.key === "ArrowRight") send(1)
    else if (e.key === "Backspace") back()
    else return
    e.preventDefault()
  }

  const look = (item: T): CSSProperties => {
    if (item === gone) return { transform: `translate(${last!.side * 33}%, 60%) scale(.2)`, opacity: 0, zIndex: 5 }
    const depth = rest.indexOf(item)
    if (!depth) return { transform: `translateX(${x}px) rotate(${x * 0.02}deg)`, zIndex: 4 }
    const d = Math.min(3, depth) - part
    return { transform: `translateY(${d * 14}px) scale(${1 - d * 0.06})`, opacity: depth > 2 ? part : 1, zIndex: 4 - depth, "--dim": `${d * 34}%` } as CSSProperties
  }

  const button = (side: Side<T>, way: number) => {
    const on = x * way > 0 ? part : 0
    return (
      <Button look="quiet" aria-disabled={!rest.length || undefined} onClick={() => send(way)} className="min-w-0 overflow-hidden aria-disabled:cursor-not-allowed aria-disabled:opacity-40">
        <span className="truncate">{side.label}</span>
        <span
          aria-hidden="true"
          className={`absolute inset-0 flex items-center justify-center px-5 ${fills[side.tone ?? "none"]} ${held ? "" : "transition-[clip-path] duration-400 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none"}`}
          style={{ clipPath: way > 0 ? `inset(0 ${100 - on * 100}% 0 0)` : `inset(0 0 0 ${100 - on * 100}%)` }}
        >
          <span className="truncate">{side.label}</span>
        </span>
        {catches.side === way && (
          <span
            key={catches.times}
            aria-hidden="true"
            className={`absolute inset-0 flex items-center justify-center px-5 ${fills[side.tone ?? "none"]} transition-[clip-path] delay-200 duration-500 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none starting:[clip-path:inset(0_0_0_0)] ${way > 0 ? "[clip-path:inset(0_0_0_100%)]" : "[clip-path:inset(0_100%_0_0)]"}`}
          >
            <span className="truncate">{side.label}</span>
          </span>
        )}
      </Button>
    )
  }

  return (
    <section ref={whole} aria-label={label} onKeyDown={onKeyDown} className="w-full min-w-0">
      <div className="flex min-h-11 items-center justify-between gap-4">
        <p className="min-w-0 text-[16px] leading-6 font-medium tracking-[-0.02em]">{label}</p>
        {last && (
          <button type="button" onClick={back} className="h-11 shrink-0 cursor-pointer rounded-lg px-1 text-[16px] font-medium tracking-[-0.02em] text-on-ground-muted transition-[color,opacity] duration-200 outline-none hover:text-on-ground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus motion-reduce:transition-none starting:opacity-0">
            Put back
          </button>
        )}
      </div>
      <div
        role="group"
        aria-label={`${rest.length} left. Left arrow: ${left.label}. Right arrow: ${right.label}.`}
        tabIndex={0}
        onPointerDown={(e) => {
          if (!e.button && rest.length) pull.current = { x: e.clientX, y: e.clientY, moving: false, last: e.clientX, time: e.timeStamp, speed: 0 }
        }}
        onPointerMove={onPointerMove}
        onPointerUp={drop}
        onPointerCancel={drop}
        className={`relative isolate mt-2 grid touch-pan-y rounded-surface pb-7 outline-none select-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus ${rest.length ? "cursor-grab active:cursor-grabbing" : ""}`}
      >
        {items.map((item) => (
          <div key={`size-${id(item)}`} aria-hidden="true" inert className="invisible min-w-0 px-6.5 py-6 [grid-area:1/1]">
            {show(item)}
          </div>
        ))}
        {!rest.length && <div className="flex items-end px-6.5 pb-6 text-[28px] leading-9 font-medium tracking-[-0.045em] text-balance transition-[scale,opacity] delay-150 duration-500 ease-out [grid-area:1/1] motion-reduce:transition-none starting:scale-95 starting:opacity-0">{done}</div>}
        {shown.map((item) => (
          <div
            key={id(item)}
            inert={item !== rest[0]}
            aria-hidden={item !== rest[0] || undefined}
            style={look(item)}
            className={`min-w-0 origin-bottom rounded-surface bg-[color-mix(in_oklab,var(--surface),var(--ground)_var(--dim,0%))] px-6.5 py-6 text-ink ring-6 ring-ground [grid-area:1/1] ${held ? "" : "transition-[transform,opacity,background-color] duration-450 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none"}`}
          >
            <div className={`transition-opacity duration-300 motion-reduce:transition-none ${item === rest[0] || item === gone || (item === rest[1] && x) ? "" : "opacity-0"}`}>{show(item)}</div>
          </div>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
        {button(left, -1)}
        <p role="status" className="flex min-w-14 items-baseline justify-center gap-1 text-[16px] tracking-[-0.015em]">
          <RollingNumber>{String(rest.length)}</RollingNumber>
          <span className="text-on-ground-muted">left</span>
        </p>
        {button(right, 1)}
      </div>
    </section>
  )
}
