"use client"

import { Children, useEffect, useRef, useState, type ReactNode } from "react"
import { RollingNumber } from "./rolling-number"
import { isStill } from "./motion"

type Props = {
  /** What is in it, for screen readers: "Team". */
  label: string
  /** The tallest it gets, in pixels. */
  height?: number
  /** What one row is, and what several are: ["person", "people"]. */
  noun?: [string, string]
  /** One element per row. */
  children: ReactNode
}

const MARKS = 32

const edges = `@supports (animation-timeline: view()) { @media (prefers-reduced-motion: no-preference) {
.scroll-area-row { animation: scroll-area-row linear both; animation-timeline: view() }
@keyframes scroll-area-row { entry 0% { scale: .88; opacity: .15 } entry 100% { scale: 1; opacity: 1 } exit 0% { scale: 1; opacity: 1 } exit 100% { scale: .88; opacity: .15 } } } }`

/** A list that scrolls inside a page and counts what you can't see yet. One mark per row, and the ones on screen stand up. */
export function ScrollArea({ label, height = 320, noun, children }: Props) {
  const rows = Children.toArray(children)
  const box = useRef<HTMLDivElement>(null)
  const [hidden, setHidden] = useState<{ above: number; below: number }>()

  useEffect(() => {
    const root = box.current!
    const list = [...root.firstElementChild!.children]
    const seen = new Set<number>()
    const watch = new IntersectionObserver(
      (changes) => {
        for (const c of changes) seen[c.intersectionRatio >= 0.5 ? "add" : "delete"](list.indexOf(c.target))
        if (seen.size) setHidden({ above: Math.min(...seen), below: list.length - 1 - Math.max(...seen) })
      },
      { root, threshold: 0.5 },
    )
    for (const row of list) watch.observe(row)
    return () => watch.disconnect()
  }, [rows.length])

  const { above, below } = hidden ?? { above: 0, below: 0 }
  const fits = !!hidden && !above && !below
  const marks = Math.min(rows.length, MARKS)
  const shown = (i: number) => (i + 1) * (rows.length / marks) > above && i * (rows.length / marks) < rows.length - below

  const go = () => {
    const el = box.current!
    el.scrollTo({ top: below ? el.scrollTop + el.clientHeight * 0.85 : 0, behavior: isStill() ? "instant" : "smooth" })
  }

  return (
    <div className="w-full min-w-0">
      <style href="scroll-area" precedence="medium">
        {edges}
      </style>
      <div
        ref={box}
        role="region"
        aria-label={label}
        tabIndex={fits ? undefined : 0}
        style={{ maxHeight: height }}
        className="overflow-y-auto overscroll-contain rounded-lg outline-none [scrollbar-color:var(--quiet)_transparent] [scrollbar-width:thin] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus"
      >
        <ul>
          {rows.map((row, i) => (
            <li key={i}>
              <div className="scroll-area-row">{row}</div>
            </li>
          ))}
        </ul>
      </div>
      {!fits && (
        <div className={`flex items-center justify-between gap-4 border-t border-on-ground/12 pt-1 ${hidden ? "" : "invisible"}`}>
          <button
            type="button"
            onClick={go}
            className="group -ml-3 flex h-11 cursor-pointer items-center gap-2 rounded-inner px-3 text-[16px] leading-6 font-medium tracking-[-0.02em] whitespace-nowrap outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus"
          >
            {below ? (
              <span className="flex items-center gap-1.5">
                <RollingNumber quick>{String(below)}</RollingNumber>
                {`more ${noun ? noun[below === 1 ? 0 : 1] : "below"}`}
              </span>
            ) : (
              "Back to the top"
            )}
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" className={`transition-[rotate] duration-350 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none ${below ? "" : "rotate-180"}`} aria-hidden="true">
              <path d="M12 5v14M6 13l6 6 6-6" />
            </svg>
          </button>
          <span aria-hidden="true" className="flex h-5 min-w-0 items-center gap-[3px]">
            {Array.from({ length: marks }, (_, i) => (
              <span key={i} className={`h-5 w-0.5 rounded-full transition-[scale,background-color] duration-300 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none ${shown(i) ? "bg-on-ground" : "scale-y-30 bg-on-ground-muted"}`} />
            ))}
          </span>
        </div>
      )}
    </div>
  )
}
