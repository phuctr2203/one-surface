"use client"

import { useLayoutEffect, useRef, type ReactNode } from "react"
import { RollingNumber } from "./headline-number"

export type ToolbarAction = {
  label: string
  /** On phones, only the icon shows. */
  icon: ReactNode
  danger?: boolean
  onSelect: () => void
}

type Props = {
  /** How many things are selected. */
  count: number
  /** What it says when nothing is: "12 invoices". */
  rest: string
  actions: ToolbarAction[]
  onClear: () => void
}

const PRESS =
  "flex h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-inner px-3 text-[16px] font-medium tracking-[-0.02em] whitespace-nowrap transition-colors duration-150 hover:bg-sunken outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-focus @2xl:px-4"

/** Sits at the end of a list and says how long it is. Select something, and it grows into what you can do with it. */
export function FloatingToolbar({ count, rest, actions, onClear }: Props) {
  const bar = useRef<HTMLDivElement>(null)
  const inside = useRef<HTMLDivElement>(null)
  const last = useRef(count)
  if (count) last.current = count
  const on = count > 0

  useLayoutEffect(() => {
    const { style } = bar.current!
    const fit = () => (style.width = `${inside.current!.offsetWidth}px`)
    fit()
    const watch = new ResizeObserver(fit)
    watch.observe(inside.current!)
    if (!on && bar.current!.contains(document.activeElement)) bar.current!.focus({ preventScroll: true })
    return () => watch.disconnect()
  }, [on])

  return (
    <div className="@container pointer-events-none sticky bottom-4 z-30 flex w-full justify-center">
      <p role="status" className="sr-only">
        {on ? `${count} selected` : ""}
      </p>
      <div
        ref={bar}
        role="toolbar"
        aria-label="Selection"
        tabIndex={-1}
        className={`pointer-events-auto flex h-14 max-w-full justify-center overflow-hidden rounded-surface ring-6 ring-ground outline-none transition-[width,background-color] duration-450 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none ${on ? "bg-surface text-ink" : "bg-quiet text-on-ground"}`}
      >
        <div ref={inside} className="grid h-14 w-max shrink-0 items-center">
          <p aria-hidden={on} className={`px-6 text-center text-[16px] leading-6 tracking-[-0.015em] whitespace-nowrap [grid-area:1/1] transition-opacity duration-200 motion-reduce:transition-none ${on ? "absolute opacity-0" : ""}`}>
            {rest}
          </p>
          {on && (
            <div className="flex items-center p-1.5 transition-[opacity,filter] delay-75 duration-300 motion-reduce:transition-none starting:opacity-0 starting:blur-[6px]">
              <button type="button" aria-label="Clear the selection" onClick={onClear} className={`${PRESS} w-11 px-0!`}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
              <p aria-hidden="true" className="flex items-center gap-1.5 pr-3 text-[16px] leading-6 font-medium tracking-[-0.02em] whitespace-nowrap @2xl:pr-6">
                <RollingNumber quick>{String(last.current)}</RollingNumber>
                <span className="@max-md:hidden">selected</span>
              </p>
              {actions.map((a) => (
                <button key={a.label} type="button" aria-label={a.label} onClick={a.onSelect} className={`${PRESS} ${a.danger ? "text-ink-danger" : ""}`}>
                  {a.icon}
                  <span className="@max-2xl:hidden">{a.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
