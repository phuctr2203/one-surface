"use client"

import { useLayoutEffect, useRef } from "react"

export const SPRING =
  "linear(0,.012,.05,.115,.2,.3,.407,.515,.617,.71,.79,.859,.914,.957,.989,1.011,1.024,1.03,1.031,1.028,1.023,1.017,1.011,1.006,1.002,1)"

export const spring = () => (typeof CSS === "undefined" || CSS.supports("transition-timing-function", SPRING) ? SPRING : "cubic-bezier(.22,1,.36,1)")

export const isStill = () => matchMedia("(prefers-reduced-motion: reduce)").matches

/** How hard an edge is pulled to its place. The one in front is there after about 280ms, the one behind after about 440ms. */
const FRONT = 34
const BEHIND = 15
const LASTS = 0.6
const FRAMES = 36

type Edge = { from: number; to: number; speed: number; pull: number }
type Span = [low: Edge, high: Edge]

/** Where an edge is after some seconds, and how fast it goes. It keeps the speed it had, so a new pick midway never jerks. */
const edgeAt = ({ from, to, speed, pull }: Edge, time: number) => {
  const gap = from - to
  const push = speed + pull * gap
  const fade = Math.exp(-pull * time)
  return { at: to + (gap + push * time) * fade, speed: (speed - pull * push * time) * fade }
}

/** Both edges of one direction. The one behind waits before the surface gets narrower than where it came from and where it goes. */
const spanAt = ([a, b]: Span, time: number) => {
  const [low, high] = [edgeAt(a, time), edgeAt(b, time)]
  const missing = Math.min(b.from - a.from, b.to - a.to) - (high.at - low.at)
  if (missing > 0) {
    if (a.pull < b.pull) low.at -= missing
    else high.at += missing
  }
  return [low, high]
}

const middle = (low: number, high: number) => [(low + high) / 2, (low + high) / 2]

/**
 * Moves one surface between options. Draw the options twice inside `box`: once plain, carrying data-value,
 * and once in `lit`, an absolute copy in surface colors. Only the chosen part of the copy shows,
 * so letters change color exactly at the moving edge.
 *
 * The edge in front leaves first and the one behind catches up, so the surface stretches on its way.
 * With `whole` both go together, for something people type into.
 */
export function useSpotlight<B extends HTMLElement, L extends HTMLElement>(value: string | undefined, radius = 16, { whole = false } = {}) {
  const box = useRef<B>(null)
  const lit = useRef<L>(null)
  const last = useRef<{ el: L; shown: boolean; spans: Span[]; move?: Animation }>(undefined)

  useLayoutEffect(() => {
    // Both can be gone for a while, when the list they belong to is not shown.
    const place = (glide: boolean) => {
      const el = lit.current
      if (!el || !box.current) return
      const { offsetWidth: width, offsetHeight: height } = el
      const inset = ([[left, right], [top, bottom]]: number[][]) => `inset(${[top, width - right, height - bottom, left].map((n) => `${n.toFixed(2)}px`).join(" ")} round ${radius}px)`

      const was = last.current?.el === el ? last.current : undefined
      const moving = was?.move?.playState === "running"
      const time = moving ? Number(was!.move!.currentTime) / 1000 : 0
      const drawn = was?.spans.map((s) => (moving ? spanAt(s, time) : s.map((e) => ({ at: e.to, speed: 0 }))))
      was?.move?.cancel()

      const spot = value === undefined ? null : box.current.querySelector<HTMLElement>(`[data-value="${CSS.escape(value)}"]`)
      const goal = spot
        ? [
            [spot.offsetLeft, spot.offsetLeft + spot.offsetWidth],
            [spot.offsetTop, spot.offsetTop + spot.offsetHeight],
          ]
        : [0, 1].map((i) => middle(drawn?.[i][0].at ?? 0, drawn?.[i][1].at ?? 0))
      el.style.clipPath = spot ? inset(goal) : "inset(50%)"

      const from = glide && (was?.shown || moving) && !isStill() ? drawn : undefined
      const spans = goal.map(([a, b], i): Span => {
        const [low, high] = from?.[i] ?? [
          { at: a, speed: 0 },
          { at: b, speed: 0 },
        ]
        const way = whole || !spot ? 0 : Math.sign(a + b - low.at - high.at)
        return [
          { from: low.at, to: a, speed: low.speed, pull: way > 0 ? BEHIND : FRONT },
          { from: high.at, to: b, speed: high.speed, pull: way < 0 ? BEHIND : FRONT },
        ]
      })
      // The four edges are one property to CSS, so they can't have a transition each. Every frame is worked out here.
      const move = spans.flat().some((e) => e.from !== e.to || e.speed)
        ? el.animate(
            Array.from({ length: FRAMES + 1 }, (_, i) => ({ clipPath: inset(i < FRAMES ? spans.map((s) => spanAt(s, (i / FRAMES) * LASTS).map((e) => e.at)) : goal) })),
            LASTS * 1000,
          )
        : undefined
      // Left to itself it waits a frame or two, and holding an arrow key would hold it still.
      if (move) move.startTime = document.timeline.currentTime
      last.current = { el, shown: !!spot, spans, move }
    }
    place(true)
    let first = true
    const watch = new ResizeObserver(() => {
      if (!first) place(false)
      first = false
    })
    if (box.current) watch.observe(box.current)
    return () => watch.disconnect()
  }, [value, radius, whole])

  return { box, lit }
}
