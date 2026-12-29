"use client"

import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react"

type Props = {
  /** What is being compared, such as "The Lisbon office". */
  label: string
  /** Two pictures of the same size. */
  before: ReactNode
  after: ReactNode
  /** What to call them: ["2024", "2026"]. */
  names?: [string, string]
  /** How much of the first picture shows at first, from 0 to 100. */
  start?: number
}

/** Two pictures with a line you drag. The names ride on the line, and it cuts through their letters too. */
export function ImageCompare({ label, before, after, names = ["Before", "After"], start = 50 }: Props) {
  const [at, setAt] = useState(start)
  const [held, setHeld] = useState(false)
  const from = useRef<number>(undefined)

  const move = (to: number) => setAt(Math.min(100, Math.max(0, to)))
  const place = (e: PointerEvent) => {
    const { left, width } = e.currentTarget.getBoundingClientRect()
    return ((e.clientX - left) / width) * 100
  }

  const onPointerMove = (e: PointerEvent) => {
    if (from.current === undefined) return
    if (!held) {
      if (Math.abs(e.clientX - from.current) < 4) return
      e.currentTarget.setPointerCapture(e.pointerId)
      setHeld(true)
    }
    move(place(e))
  }
  const drop = () => {
    from.current = undefined
    setHeld(false)
  }

  const onKeyDown = (e: KeyboardEvent) => {
    const by = e.shiftKey ? 10 : 2
    const to = { ArrowLeft: at - by, ArrowDown: at - by, ArrowRight: at + by, ArrowUp: at + by, PageDown: at - 10, PageUp: at + 10, Home: 0, End: 100, " ": at > 50 ? 0 : 100 }[e.key]
    if (to === undefined) return
    e.preventDefault()
    move(to)
  }

  const glide = held ? "" : "transition-[left,translate,clip-path] duration-400 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none"
  const sign = (first: boolean) => (
    <div aria-hidden="true" className="absolute inset-x-3 bottom-3 h-12">
      <div
        className={`absolute top-0 grid h-12 w-max grid-cols-2 items-center rounded-surface text-center text-[16px] font-medium tracking-[-0.02em] whitespace-nowrap ${glide} ${first ? "bg-surface text-ink" : "bg-ground text-on-ground"}`}
        style={{ left: `${at}%`, translate: `${-at}%` } as CSSProperties}
      >
        <span className={`px-5 ${first ? "" : "opacity-50"}`}>{names[0]}</span>
        <span className={`px-5 ${first ? "opacity-50" : ""}`}>{names[1]}</span>
      </div>
    </div>
  )

  return (
    <div role="group" aria-label={label} className="relative grid w-full min-w-0 overflow-clip rounded-surface select-none">
      <div className="min-w-0 [grid-area:1/1]">
        {before}
        {sign(true)}
      </div>
      <div className={`relative min-w-0 [grid-area:1/1] ${glide}`} style={{ clipPath: `inset(0 0 0 ${at}%)` }}>
        {after}
        {sign(false)}
      </div>
      <span aria-hidden="true" className={`absolute inset-y-0 w-0.5 -translate-x-1/2 bg-surface ${glide}`} style={{ left: `${at}%` }} />
      <div
        role="slider"
        tabIndex={0}
        aria-label={`${label}: how much of ${names[0]} to show`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(at)}
        aria-valuetext={at === 0 ? `Only ${names[1]}` : at === 100 ? `Only ${names[0]}` : `${Math.round(at)}% ${names[0]}`}
        onKeyDown={onKeyDown}
        onPointerDown={(e) => {
          if (e.button) return
          from.current = e.clientX
          if (e.pointerType === "mouse") move(place(e))
        }}
        onPointerMove={onPointerMove}
        onPointerUp={(e) => {
          if (from.current !== undefined && !held) move(place(e))
          drop()
        }}
        onPointerCancel={drop}
        className="absolute inset-0 cursor-ew-resize touch-pan-y rounded-surface outline-none focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-solid focus-visible:outline-focus"
      />
    </div>
  )
}
