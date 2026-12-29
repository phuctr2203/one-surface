"use client"

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react"
import { remember, useKept } from "./remember"

export type Panel = {
  title: string
  /** What is inside, in a few words: "3 unread". You can still read it when the panel is closed. */
  summary?: string
  content: ReactNode
  /** How wide it starts, compared with the others. */
  size?: number
  /** The narrowest it can be, in pixels. Pull further and it closes. */
  min?: number
}

type Props = {
  /** What the panels hold together, for screen readers: "Messages". */
  label: string
  /** Two or three. The first closes, and with three the last does too. The other one always stays. */
  panels: Panel[]
  /** In pixels. On phones the panels stack and take the height they need. */
  height?: number
  /** A name to keep the sizes under, in this browser. */
  rememberAs?: string
}

const STRIP = 48
const GLIDE = "duration-420 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none"

type State = { sizes: number[]; shut: boolean[] }

/** Panels side by side, with a line to drag. Pull one small enough and its title turns on its side and becomes the strip that opens it again. */
export function ResizablePanels({ label, panels, height = 480, rememberAs }: Props) {
  const id = useId()
  const box = useRef<HTMLDivElement>(null)
  const main = panels.length > 2 ? 1 : panels.length - 1
  const first = (): State => ({ sizes: panels.map((p) => p.size ?? 1), shut: panels.map(() => false) })
  const kept = useKept<State>(rememberAs)
  const [set, setNow] = useState<State>()
  const now = set ?? (kept?.sizes.length === panels.length ? kept : first())
  const [held, setHeld] = useState<number>()
  const [gliding, setGliding] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const start = useRef<{ x: number; widths: number[]; from: State }>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  const min = (i: number) => panels[i].min ?? 200
  const glide = () => {
    setGliding(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setGliding(false), 440)
  }
  const change = (next: State, smooth: boolean) => {
    if (smooth || next.shut.some((s, i) => s !== now.shut[i])) glide()
    setNow(next)
    remember(rememberAs, next)
  }
  const toggle = (i: number) => change({ ...now, shut: now.shut.map((s, n) => (n === i ? !s : s)) }, true)

  const widths = () => [...box.current!.querySelectorAll<HTMLElement>(":scope > section")].map((p) => p.offsetWidth)

  /** Moves line i by some pixels, from the widths there were when it was picked up. */
  const move = (i: number, by: number, was: number[], from: State): State => {
    const both = was[i] + was[i + 1]
    const left = was[i] + by
    const right = both - left
    const sizes = was.map((w, n) => (from.shut[n] ? from.sizes[n] * (was[main] / from.sizes[main]) : w))
    const shut = [...from.shut]
    shut[i] = i !== main && left < min(i) * 0.6
    shut[i + 1] = i + 1 !== main && right < min(i + 1) * 0.6
    if (shut[i]) sizes[i + 1] = both - STRIP
    else if (shut[i + 1]) sizes[i] = both - STRIP
    else {
      sizes[i] = Math.max(min(i), Math.min(both - min(i + 1), left))
      sizes[i + 1] = both - sizes[i]
    }
    return { sizes, shut }
  }

  const onKeyDown = (e: KeyboardEvent, i: number) => {
    const side = i === main ? i + 1 : i
    if (e.key === "Enter") return e.preventDefault(), toggle(side)
    const by = { ArrowLeft: -1, ArrowRight: 1, Home: -9999, End: 9999 }[e.key]
    if (!by) return
    e.preventDefault()
    const was = widths()
    const opening = now.shut[side] && Math.sign(by) === (side === i ? 1 : -1)
    change(opening ? { ...now, shut: now.shut.map((s, n) => s && n !== side) } : move(i, by * (e.shiftKey ? 96 : 24), was, now), true)
  }

  const line = (i: number) => {
    const all = now.sizes[i] + now.sizes[i + 1]
    const part = now.shut[i] ? 0 : now.shut[i + 1] ? 100 : Math.round((now.sizes[i] / all) * 100)
    const drop = () => {
      start.current = undefined
      setHeld(undefined)
    }
    return (
      <div
        key={`${i}-line`}
        role="separator"
        tabIndex={0}
        aria-label={`Between ${panels[i].title} and ${panels[i + 1].title}`}
        aria-orientation="vertical"
        aria-valuenow={part}
        aria-valuetext={`${part}% ${panels[i].title}`}
        aria-controls={`${id}-${i}`}
        onKeyDown={(e) => onKeyDown(e, i)}
        onDoubleClick={() => change(first(), true)}
        onPointerDown={(e: PointerEvent) => {
          if (e.button) return
          e.currentTarget.setPointerCapture(e.pointerId)
          start.current = { x: e.clientX, widths: widths(), from: now }
          setHeld(i)
        }}
        onPointerMove={(e) => start.current && change(move(i, e.clientX - start.current.x, start.current.widths, start.current.from), false)}
        onPointerUp={drop}
        onPointerCancel={drop}
        data-held={held === i || undefined}
        className="group/line relative w-12 shrink-0 cursor-col-resize touch-none outline-none focus-visible:outline-solid @max-3xl/panels:hidden"
      >
        <span className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-on-ground/12" />
        <span
          className={`absolute inset-y-0 left-1/2 w-1 -translate-x-1/2 bg-on-ground-muted transition-[clip-path,background-color] [clip-path:inset(calc(50%-16px)_0_round_2px)] group-hover/line:bg-on-ground group-hover/line:[clip-path:inset(calc(50%-44px)_0_round_2px)] group-focus-visible/line:bg-focus group-focus-visible/line:[clip-path:inset(0_round_2px)] group-data-held/line:bg-on-ground group-data-held/line:[clip-path:inset(0_round_2px)]! ${GLIDE}`}
        />
      </div>
    )
  }

  return (
    <div role="group" aria-label={label} className="@container/panels w-full" style={{ "--tall": `${height}px` } as CSSProperties}>
      <div ref={box} className={`flex flex-col @max-3xl/panels:gap-3 @3xl/panels:h-(--tall) @3xl/panels:flex-row ${held === undefined ? "" : "select-none"}`}>
        {panels.flatMap((p, i) => {
          const shut = now.shut[i]
          const turn = i < main ? (shut ? "rotate-270" : "rotate-180") : shut ? "rotate-90" : ""
          const words = (
            <>
              <span className="text-[16px] font-medium tracking-[-0.02em]">{p.title}</span>
              {p.summary && <span className={`text-[14px] tracking-[-0.01em] ${shut ? "text-on-ground" : "text-on-ground-muted"}`}>{p.summary}</span>}
            </>
          )
          const TITLE = "absolute top-0 left-0 z-10 flex h-12 items-center gap-2.5 text-left leading-6 whitespace-nowrap"
          return [
            <section
              key={p.title}
              id={`${id}-${i}`}
              aria-label={p.title}
              style={{ "--grow": now.sizes[i], "--min": `${min(i)}px` } as CSSProperties}
              className={`relative min-w-0 overflow-clip rounded-inner @max-3xl/panels:min-h-12 ${gliding ? `transition-[flex-grow,flex-basis,min-width,background-color] ${GLIDE}` : ""} ${shut ? "bg-quiet @3xl/panels:min-w-12 @3xl/panels:grow-0 @3xl/panels:basis-12" : `@3xl/panels:grow-(--grow) @3xl/panels:basis-0 ${i === main ? "" : "@3xl/panels:min-w-(--min)"}`} @3xl/panels:shrink-0`}
            >
              {i === main ? (
                <p className={TITLE}>{words}</p>
              ) : (
                <button
                  type="button"
                  aria-expanded={!shut}
                  aria-controls={`${id}-${i}-inside`}
                  onClick={() => toggle(i)}
                  className={`${TITLE} origin-top-left cursor-pointer rounded-inner outline-none transition-[translate,rotate,padding] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus ${GLIDE} ${shut ? "w-full px-4 hover:bg-on-ground/6 @3xl/panels:w-(--tall) @3xl/panels:translate-x-12 @3xl/panels:rotate-90" : "max-w-full pr-3"}`}
                >
                  {words}
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 text-on-ground-muted transition-[rotate] ${GLIDE} ${turn} ${shut ? "@max-3xl/panels:rotate-90!" : "@max-3xl/panels:rotate-270!"}`} aria-hidden="true">
                    <path d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              )}
              <div
                id={`${id}-${i}-inside`}
                inert={shut}
                className={`pt-12 transition-opacity duration-200 motion-reduce:transition-none @3xl/panels:absolute @3xl/panels:inset-y-0 @3xl/panels:left-0 @3xl/panels:w-full @3xl/panels:overflow-y-auto @3xl/panels:pt-14 @3xl/panels:[scrollbar-color:var(--quiet)_transparent] @3xl/panels:[scrollbar-width:thin] ${i === main ? "" : "@3xl/panels:min-w-(--min)"} ${shut ? "opacity-0 @max-3xl/panels:hidden" : ""}`}
              >
                {p.content}
              </div>
            </section>,
            i < panels.length - 1 && line(i),
          ]
        })}
      </div>
    </div>
  )
}
