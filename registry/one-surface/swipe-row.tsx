"use client"

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react"
import { isStill } from "./motion"

const WIDTH = 112
const FULL = 0.5

export type SwipeAction = {
  label: string
  /** The color it takes once letting go would do it. */
  tone?: "done" | "danger"
  onSelect: () => void
}

type Props = {
  /** What the row is, for screen readers: "Northwind Traders". */
  label: string
  /** Comes in from the left when you pull right. */
  start?: SwipeAction
  /** Comes in from the right when you pull left. */
  end?: SwipeAction
  children: ReactNode
}

/** A row you pull aside. A short pull shows the action, and a long one does it. */
export function SwipeRow({ label, start, end, children }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const pull = useRef<{ x: number; y: number; from: number; moving: boolean }>(undefined)
  const dragged = useRef(false)
  const [x, setX] = useState(0)
  const [held, setHeld] = useState(false)
  const [armed, setArmed] = useState(false)
  const [gone, setGone] = useState(false)

  useEffect(() => {
    if (!x || held || gone) return
    const close = (e: globalThis.PointerEvent) => !box.current!.contains(e.target as Node) && setX(0)
    document.addEventListener("pointerdown", close)
    return () => document.removeEventListener("pointerdown", close)
  }, [x, held, gone])

  const run = (side: 1 | -1) => {
    const action = side > 0 ? start! : end!
    setGone(true)
    setArmed(true)
    setX(side * box.current!.offsetWidth)
    setTimeout(
      () => {
        setGone(false)
        setArmed(false)
        setX(0)
        action.onSelect()
      },
      isStill() ? 0 : 320,
    )
  }

  const move = (e: PointerEvent) => {
    const p = pull.current
    if (!p) return
    const dx = e.clientX - p.x
    if (!p.moving) {
      if (Math.abs(e.clientY - p.y) > 8) return void (pull.current = undefined)
      if (Math.abs(dx) < 8) return
      p.moving = dragged.current = true
      p.x = e.clientX
      box.current!.setPointerCapture(e.pointerId)
      setHeld(true)
      return
    }
    const to = p.from + dx
    const has = to > 0 ? start : end
    setX(has ? to : to * 0.15)
    setArmed(!!has && Math.abs(to) > box.current!.offsetWidth * FULL)
  }

  const drop = () => {
    const moving = pull.current?.moving
    pull.current = undefined
    if (!moving) return
    setHeld(false)
    if (armed) return run(x > 0 ? 1 : -1)
    setX(Math.abs(x) > WIDTH / 2 && (x > 0 ? start : end) ? Math.sign(x) * WIDTH : 0)
  }

  const speed = held ? "" : "transition-[width,transform,background-color] duration-400 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none"
  const action = (a: SwipeAction, side: 1 | -1) => (
    <button
      type="button"
      aria-label={`${a.label} ${label}`}
      onFocus={(e) => e.target.matches(":focus-visible") && setX(side * WIDTH)}
      onBlur={() => !gone && setX(0)}
      onClick={() => run(side)}
      style={{ width: Math.max(0, x * side - 8) }}
      className={`absolute inset-y-1 flex cursor-pointer items-center overflow-hidden rounded-inner text-[16px] font-medium tracking-[-0.02em] whitespace-nowrap ${speed} ${side > 0 ? "left-0" : "right-0"} ${
        armed && x * side > 0 ? (a.tone === "danger" ? "bg-danger text-white" : a.tone === "done" ? "bg-done text-on-state" : "bg-surface text-ink") : "bg-quiet text-on-ground"
      } outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-focus`}
    >
      <span className="flex w-full min-w-max justify-center px-4" style={{ opacity: Math.max(0, Math.min(1, (x * side - 60) / 40)) }}>
        {a.label}
      </span>
    </button>
  )

  return (
    <div
      ref={box}
      onPointerDown={(e) => {
        dragged.current = false
        if (e.button === 0 && !gone) pull.current = { x: e.clientX, y: e.clientY, from: x, moving: false }
      }}
      onPointerMove={move}
      onPointerUp={drop}
      onPointerCancel={drop}
      onClickCapture={(e) => {
        if (!dragged.current) return
        e.preventDefault()
        e.stopPropagation()
      }}
      onKeyDown={(e) => e.key === "Escape" && setX(0)}
      className={`relative touch-pan-y select-none ${x ? "overflow-hidden" : ""}`}
    >
      <div className={speed} style={{ transform: x ? `translateX(${x}px)` : undefined }}>
        {children}
      </div>
      {start && action(start, 1)}
      {end && action(end, -1)}
    </div>
  )
}
