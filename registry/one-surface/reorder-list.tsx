"use client"

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react"
import { isStill, spring } from "./motion"
import { RollingNumber } from "./rolling-number"
import { scrollerOf } from "./scroller"

export type ReorderItem = {
  id: string
  label: string
  detail?: string
}

type Props = {
  /** What is in it: "What to pay first". */
  label: string
  items: ReorderItem[]
  /** The ids in their new order. Put your items in that order right away. */
  onReorder: (ids: string[]) => void
}

type Held = { id: string; from: number; to: number; y: number; keys: boolean }

/** Rows people put in order. The one you pick up becomes the bright surface, and the others make room and count themselves again. */
export function ReorderList({ label, items, onReorder }: Props) {
  const help = useId()
  const [held, setHeld] = useState<Held>()
  /** The row on its way to its new place. It stays bright until it is there. */
  const [landing, setLanding] = useState<string>()
  const [said, setSaid] = useState("")
  const list = useRef<HTMLOListElement>(null)
  const sizes = useRef<{ top: number; height: number }[]>([])
  const drag = useRef<{ start: number; now: number; scroll: number; box: HTMLElement; top: number; bottom: number }>(undefined)
  const before = useRef<{ tops: Map<string, number>; focus: string }>(undefined)
  const frame = useRef(0)
  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  useEffect(() => {
    if (!landing) return
    const timer = setTimeout(() => setLanding(undefined), isStill() ? 0 : 340)
    return () => clearTimeout(timer)
  }, [landing])

  const rows = () => [...list.current!.children] as HTMLElement[]

  useLayoutEffect(() => {
    const was = before.current
    if (!was) return
    before.current = undefined
    for (const row of rows()) {
      const by = was.tops.get(row.dataset.id!)! - row.getBoundingClientRect().top
      if (row.dataset.id === was.focus && document.activeElement === document.body) row.querySelector("button")!.focus({ preventScroll: true })
      if (Math.abs(by) > 0.5 && !isStill()) row.animate([{ translate: `0 ${by}px` }, { translate: "0 0" }], { duration: 420, easing: spring() })
    }
  })

  const pick = (i: number, keys: boolean) => {
    for (const row of rows()) row.getAnimations().forEach((a) => a.finish())
    sizes.current = rows().map((r) => ({ top: r.offsetTop, height: r.offsetHeight }))
    setLanding(undefined)
    setHeld({ id: items[i].id, from: i, to: i, y: 0, keys })
    setSaid(`Picked up ${items[i].label}. Place ${i + 1} of ${items.length}.`)
  }

  const place = (from: number, to: number) => {
    const at = sizes.current
    return to > from ? at[to].top + at[to].height - at[from].top - at[from].height : at[to].top - at[from].top
  }

  const drop = (h: Held, keep: boolean) => {
    drag.current = undefined
    cancelAnimationFrame(frame.current)
    before.current = { tops: new Map(rows().map((r) => [r.dataset.id!, r.getBoundingClientRect().top])), focus: h.id }
    const name = items[h.from].label
    setHeld(undefined)
    setLanding(h.id)
    if (!keep || h.to === h.from) return setSaid(`${name} is back at ${h.from + 1} of ${items.length}.`)
    const ids = items.map((i) => i.id)
    ids.splice(h.to, 0, ids.splice(h.from, 1)[0])
    setSaid(`${name} is now ${h.to + 1} of ${items.length}.`)
    onReorder(ids)
  }

  const follow = () => {
    const d = drag.current
    if (!d) return
    setHeld((h) => {
      if (!h) return h
      const at = sizes.current
      const me = at[h.from]
      const y = Math.max(at[0].top - me.top - 12, Math.min(at.at(-1)!.top + at.at(-1)!.height - me.top - me.height + 12, d.now - d.start + d.box.scrollTop - d.scroll))
      const top = me.top + y
      let to = h.from
      at.forEach((r, i) => {
        const middle = r.top + r.height / 2
        if (i > h.from && top + me.height > middle) to = i
        if (i < h.from && top < middle) to = Math.min(to, i)
      })
      return { ...h, y, to }
    })
  }

  /** Scrolls when the row is held near the edge of what can be seen. */
  const creep = () => {
    const d = drag.current
    if (!d) return
    const by = d.now < d.top + 56 ? -8 : d.now > d.bottom - 56 ? 8 : 0
    if (by) {
      d.box.scrollTop += by
      follow()
    }
    frame.current = requestAnimationFrame(creep)
  }

  const onPointerDown = (e: PointerEvent<HTMLElement>, i: number) => {
    if (e.button || held) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const box = scrollerOf(list.current!)
    const page = box === document.scrollingElement
    const edge = box.getBoundingClientRect()
    drag.current = { start: e.clientY, now: e.clientY, scroll: box.scrollTop, box, top: page ? 0 : edge.top, bottom: page ? innerHeight : edge.bottom }
    pick(i, false)
    frame.current = requestAnimationFrame(creep)
  }

  const onKeyDown = (e: KeyboardEvent, i: number) => {
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault()
      if (e.repeat) return
      return held ? drop(held, true) : pick(i, true)
    }
    if (!held) return
    if (e.key === "Escape") {
      e.stopPropagation()
      return drop(held, false)
    }
    const to = { ArrowUp: held.to - 1, ArrowDown: held.to + 1, Home: 0, End: items.length - 1 }[e.key]
    if (to === undefined || !held.keys) return
    e.preventDefault()
    if (to < 0 || to >= items.length) return
    setHeld({ ...held, to, y: place(held.from, to) })
    setSaid(`Place ${to + 1} of ${items.length}.`)
  }

  return (
    <div className="w-full">
      <ol ref={list} aria-label={label} className="relative">
        {items.map((item, i) => {
          const mine = held?.id === item.id
          const on = mine || landing === item.id
          const passed = held && !mine ? (i > held.from && i <= held.to ? -1 : i < held.from && i >= held.to ? 1 : 0) : 0
          const y = mine ? held.y : held ? passed * sizes.current[held.from].height : 0
          return (
            <li
              key={item.id}
              data-id={item.id}
              style={held && { translate: `0 ${y}px`, transition: isStill() || (mine && !held.keys) ? undefined : `translate 420ms ${spring()}` }}
              className={`group/row relative flex min-h-16 items-center gap-3 py-2 ${on ? "z-10 text-ink" : ""}`}
            >
              <span aria-hidden="true" className={`absolute inset-x-0 top-0 h-px bg-on-ground/12 transition-opacity duration-200 ${on ? "opacity-0" : ""}`} />
              <span aria-hidden="true" className={`absolute inset-x-0 -bottom-px h-px bg-on-ground/12 transition-opacity duration-200 not-group-last/row:hidden ${on ? "opacity-0" : ""}`} />
              <span aria-hidden="true" className={`absolute -inset-x-3 inset-y-0 rounded-inner transition-colors duration-150 motion-reduce:transition-none ${on ? "bg-surface ring-6 ring-ground" : "bg-transparent"}`} />
              <span aria-hidden="true" className={`relative w-7 shrink-0 text-[16px] leading-6 ${on ? "" : "text-on-ground-muted"}`}>
                <RollingNumber quick>{String(mine ? held.to + 1 : i + 1 + passed)}</RollingNumber>
              </span>
              <span className="relative min-w-0 flex-1">
                <span className="block truncate text-[16px] leading-6 font-medium tracking-[-0.02em]">{item.label}</span>
                {item.detail && <span className={`block truncate text-[14px] leading-5 tracking-[-0.01em] tabular-nums ${on ? "text-ink-muted" : "text-on-ground-muted"}`}>{item.detail}</span>}
              </span>
              <button
                type="button"
                aria-label={`Move ${item.label}`}
                aria-describedby={help}
                aria-pressed={mine}
                onPointerDown={(e) => onPointerDown(e, i)}
                onPointerMove={(e) => {
                  if (!drag.current) return
                  drag.current.now = e.clientY
                  follow()
                }}
                onPointerUp={() => held && !held.keys && drop(held, true)}
                onPointerCancel={() => held && !held.keys && drop(held, false)}
                onKeyDown={(e) => onKeyDown(e, i)}
                onBlur={() => held?.keys && mine && drop(held, false)}
                className={`relative -mr-3 grid size-12 shrink-0 cursor-grab touch-none place-items-center rounded-inner transition-colors duration-150 outline-none select-none [-webkit-touch-callout:none] focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-solid focus-visible:outline-focus active:cursor-grabbing ${on ? "text-ink" : "text-on-ground-muted hover:text-on-ground"}`}
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" className="*:transition-[d] *:duration-300 *:ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:*:transition-none" aria-hidden="true">
                  <path d={mine ? "M7.5 9L12 4.5L16.5 9" : "M5 9.5L12 9.5L19 9.5"} />
                  <path d={mine ? "M7.5 15L12 19.5L16.5 15" : "M5 14.5L12 14.5L19 14.5"} />
                </svg>
              </button>
            </li>
          )
        })}
      </ol>
      <span id={help} hidden>
        Press space to pick it up, the arrow keys to move it, and space again to put it down. Escape puts it back.
      </span>
      <span role="status" className="sr-only">
        {said}
      </span>
    </div>
  )
}
