"use client"

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react"
import { Button } from "./button"
import { ChartFrame, niceSteps } from "./chart-frame"
import { useBox } from "./chart-parts"
import { Scrub } from "./scrub"

type Props = {
  label: string
  /** Oldest first. */
  points: { label: string; value: number }[]
  /** What the big number says about the part on show. */
  summary?: "total" | "average" | "latest"
  /** Said after the dates at rest, such as "12% more than last year". */
  note?: string
  /** The first and last place on show at the start. Defaults to everything. */
  start?: [number, number]
  /** The fewest places the window can hold. */
  least?: number
  format?: (value: number) => string
  /** Shorter numbers for the side. */
  tick?: (value: number) => string
  empty?: string
}

type View = [number, number]
type Drag = { kind: "from" | "to" | "move" | "new"; press: number; view: View; moved: boolean }

/** A long line with a strip below it. Drag across the strip and that part lights up and fills the chart. */
export function ZoomChart({ label, points, summary = "total", note, start, least = 7, format = (n) => n.toLocaleString("en-US"), tick = format, empty = "Nothing to show yet." }: Props) {
  const end = Math.max(0, points.length - 1)
  const fewest = Math.min(least - 1, end)
  const { ref, width } = useBox<HTMLDivElement>()
  const [picked, setView] = useState<View>(start ?? [0, Infinity])
  const [at, setAt] = useState<number>()
  const [dragging, setDragging] = useState(false)
  const drag = useRef<Drag>(undefined)
  const strip = useRef<HTMLDivElement>(null)

  const to = Math.min(end, Math.max(picked[1], fewest))
  const from = Math.max(0, Math.min(picked[0], to - fewest))
  const span = to - from || 1
  const [first, last] = [Math.round(from), Math.round(to)]
  const shown = points.slice(first, last + 1)
  const zoomed = first > 0 || last < end

  const all = niceSteps(points.map((p) => p.value))
  const steps = niceSteps(shown.map((p) => p.value))
  const [low, reach] = [steps[0], steps.at(-1)! - steps[0]]
  const [floor, room] = [all[0], all.at(-1)! - all[0]]
  const x = (i: number) => (end ? (i / end) * 100 : 100)
  const path = points.map((p, i) => `${i ? "L" : "M"}${Number(x(i).toFixed(3))} ${Number((100 - ((p.value - floor) / room) * 100).toFixed(2))}`).join("")

  const wider = (end || 1) / span
  const taller = room / reach
  const sideways = { transform: `translateX(${-x(from) * wider}px) scaleX(${wider})` }
  const upwards = { transform: `translateY(${100 - 100 * taller - ((floor - low) / reach) * 100}px) scaleY(${taller})` }

  const sum = shown.reduce((n, p) => n + p.value, 0)
  const value = { total: sum, average: shown.length ? sum / shown.length : 0, latest: shown.at(-1)?.value ?? 0 }[summary]
  const dates = shown.length > 1 ? `${shown[0].label} to ${shown.at(-1)!.label}` : (shown[0]?.label ?? "")
  const point = at === undefined ? undefined : shown[at]
  const lit = point ? ((first + at! - from) / span) * 100 : 100

  const placeOf = (e: PointerEvent) => {
    const { left, width } = strip.current!.getBoundingClientRect()
    return Math.min(end, Math.max(0, ((e.clientX - left) / width) * end))
  }
  const keep = ([a, b]: View): View => {
    const wide = Math.max(fewest, b - a)
    const left = Math.min(end - wide, Math.max(0, a))
    return [left, left + wide]
  }
  const onPointerDown = (e: PointerEvent) => {
    if (e.button) return
    const press = placeOf(e)
    const edge = (e.target as HTMLElement).dataset.edge as "from" | "to" | undefined
    const inside = zoomed && press > from && press < to
    drag.current = { kind: edge ?? (inside ? "move" : "new"), press, view: [from, to], moved: false }
    strip.current!.setPointerCapture(e.pointerId)
  }
  const onPointerMove = (e: PointerEvent) => {
    const now = drag.current
    if (!now) return
    const by = placeOf(e) - now.press
    if (!now.moved && Math.abs(by) * (width / (end || 1)) < 4) return
    now.moved = true
    setDragging(true)
    const [a, b] = now.view
    if (now.kind === "from") setView([Math.max(0, Math.min(a + by, b - fewest)), b])
    else if (now.kind === "to") setView([a, Math.min(end, Math.max(b + by, a + fewest))])
    else if (now.kind === "move") setView(keep([a + by, b + by]))
    else setView(keep([Math.min(now.press, now.press + by), Math.max(now.press, now.press + by)]))
  }
  const onPointerUp = () => {
    const now = drag.current
    if (!now) return
    drag.current = undefined
    setDragging(false)
    const half = (to - from) / 2
    if (now.moved) setView([Math.round(from), Math.round(to)])
    else if (now.kind === "new" && zoomed) setView(keep([Math.round(now.press - half), Math.round(now.press + half)]))
  }

  const onKeyDown = (edge: "from" | "to") => (e: KeyboardEvent) => {
    const far = Math.max(1, Math.round(end / 12))
    const now = edge === "from" ? first : last
    const next = { ArrowLeft: now - 1, ArrowDown: now - 1, ArrowRight: now + 1, ArrowUp: now + 1, PageDown: now - far, PageUp: now + far, Home: 0, End: end }[e.key]
    if (next === undefined) return
    e.preventDefault()
    if (edge === "from") setView([Math.max(0, Math.min(next, last - fewest)), last])
    else setView([first, Math.min(end, Math.max(next, first + fewest))])
  }

  const showAll = () => {
    setView([0, Infinity])
    strip.current!.querySelector<HTMLElement>("[data-edge]")!.focus({ preventScroll: true })
  }

  const glide = dragging ? "" : "transition-transform duration-520 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none"
  const line = (
    <g className={glide} style={sideways}>
      <g className="transition-transform duration-350 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none" style={upwards}>
        <path d={path} vectorEffect="non-scaling-stroke" />
      </g>
    </g>
  )
  const small = (className: string) => (
    <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" fill="none" strokeWidth="1.5" strokeLinejoin="round" className={`absolute inset-x-0 top-2.5 h-11 w-full overflow-visible ${className}`}>
      <path d={path} vectorEffect="non-scaling-stroke" />
    </svg>
  )

  const [left, right] = [(x(from) / 100) * width, (x(to) / 100) * width]
  const inner = Math.min(16, (right - left) / 3)
  const handle = (edge: "from" | "to") => (
    <span
      role="slider"
      tabIndex={0}
      data-edge={edge}
      aria-label={`${label}: ${edge === "from" ? "start" : "end"} of what is shown`}
      aria-valuemin={1}
      aria-valuemax={points.length}
      aria-valuenow={(edge === "from" ? first : last) + 1}
      aria-valuetext={points[edge === "from" ? first : last].label}
      onKeyDown={onKeyDown(edge)}
      style={{ left: edge === "from" ? left - 44 + inner : right - inner }}
      className={`group absolute inset-y-0 w-11 cursor-ew-resize touch-none outline-none ${glide ? "transition-[left] duration-520 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none" : ""}`}
    >
      <span className={`pointer-events-none absolute top-1/2 h-6 w-1 -translate-y-1/2 rounded-full outline-focus transition-colors duration-150 group-focus-visible:outline-2 group-focus-visible:outline-offset-3 group-focus-visible:outline-solid ${zoomed || dragging ? "bg-ink/45" : "bg-on-ground/45"}`} style={edge === "from" ? { left: 44 - inner + Math.min(6, inner / 2) } : { right: 44 - inner + Math.min(6, inner / 2) }} />
    </span>
  )

  return (
    <div className="w-full min-w-0">
      <ChartFrame
        label={label}
        headline={format(point ? point.value : value)}
        reading={!!point || dragging}
        note={point ? point.label : `${dates}${note && !zoomed ? `, ${note}` : ""}`}
        steps={steps}
        tick={tick}
        bottom={shown.map((p) => p.label)}
        x={(i) => (shown.length > 1 ? (i / (shown.length - 1)) * 100 : 100)}
        empty={empty}
        head={["When", label]}
        rows={points.map((p) => [p.label, format(p.value)])}
      >
        <span className={`absolute inset-y-0 w-px -translate-x-1/2 bg-on-ground/30 transition-opacity duration-150 ${point ? "" : "opacity-0"}`} style={{ left: `${lit}%` }} />
        <div className="absolute inset-0 [clip-path:inset(-6px_0)]">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`absolute inset-0 size-full overflow-visible stroke-on-ground transition-opacity duration-150 ${point ? "opacity-35" : "opacity-0"}`} aria-hidden="true">
            {line}
          </svg>
        </div>
        <div className={`absolute inset-0 transition-[clip-path] ease-out motion-reduce:transition-none starting:[clip-path:inset(-6px_100%_-6px_0)] ${point ? "duration-75" : "duration-700"}`} style={{ clipPath: `inset(-6px ${100 - lit}% -6px 0)` }}>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-full overflow-visible stroke-on-ground" aria-hidden="true">
            {line}
          </svg>
        </div>
        {(point || points.length === 1) && <span className="absolute size-2.5 -translate-1/2 rounded-full bg-on-ground outline-3 outline-ground" style={{ left: `${lit}%`, top: `${100 - (((point ?? points[0]).value - low) / reach) * 100}%` }} />}
        <Scrub label={label} count={shown.length} at={at} onMove={setAt} fit="points" read={(i) => `${shown[i].label}: ${format(shown[i].value)}`} />
      </ChartFrame>
      {end > fewest && (
        <>
          <div ref={strip} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} className="relative mt-6 h-16 cursor-crosshair touch-pan-y overflow-clip rounded-inner bg-quiet select-none">
            <div ref={ref} className="absolute inset-0">
              {small("stroke-on-ground-muted")}
              <div
                aria-hidden="true"
                className={`absolute inset-0 bg-surface transition-[clip-path,opacity] ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none ${dragging ? "duration-0" : "duration-520"} ${width && (zoomed || dragging) ? "" : "opacity-0"}`}
                style={{ clipPath: `inset(0px ${width - right}px 0px ${left}px round 16px)` }}
              >
                {small("stroke-ink")}
              </div>
              {zoomed && <span className={`absolute inset-y-0 ${dragging ? "cursor-grabbing" : "cursor-grab"}`} style={{ left, width: right - left }} />}
              {width > 0 && handle("from")}
              {width > 0 && handle("to")}
            </div>
          </div>
          <div className="mt-3 flex h-12 items-center">
            {zoomed ? (
              <Button look="quiet" onClick={showAll} className="starting:opacity-0">
                Show all
              </Button>
            ) : (
              <p className="text-[14px] leading-5 tracking-[-0.01em] text-on-ground-muted">Drag across the strip to look closer.</p>
            )}
          </div>
        </>
      )}
    </div>
  )
}
