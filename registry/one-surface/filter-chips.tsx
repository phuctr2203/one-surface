"use client"

import { useLayoutEffect, useRef, useState } from "react"
import { arrowKeys, Row, Trigger } from "./button"
import { useKeepFocus } from "./keep-focus"
import { isStill, spring } from "./motion"
import { LIST } from "./picker-field"
import { Shared, Surface } from "./surface"

export type Filter = {
  id: string
  /** What is being filtered: "Status". */
  label: string
  /** Each label is what the chip says once it is chosen: "Late", "Over $1,000". */
  options: { value: string; label: string; detail?: string }[]
  /** More than one can be on. */
  many?: boolean
}

type ChipProps = {
  filter: Filter
  value: string[]
  onChange: (value: string[]) => void
}

const PRESS = "h-12 cursor-pointer rounded-surface text-[16px] font-medium tracking-[-0.02em] whitespace-nowrap transition-colors duration-150 hover:bg-current/6 outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none"

function Cross() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  )
}

function Chip({ filter, value, onChange }: ChipProps) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const { label, options, many } = filter
  const picked = options.filter((o) => value.includes(o.value))
  const rest = picked.length - 1

  const choose = (v: string) => {
    const on = value.includes(v)
    if (many) return onChange(on ? value.filter((x) => x !== v) : options.map((o) => o.value).filter((x) => x === v || value.includes(x)))
    onChange(on ? [] : [v])
    setOpen(false)
  }

  return (
    <div ref={box} className="max-w-full">
      <Surface quiet={!picked.length} view={open ? "open" : "rest"} label={label} onDismiss={() => setOpen(false)}>
        {open ? (
          <div className="w-75 max-w-full py-3 pr-3" onKeyDown={arrowKeys}>
            <button type="button" data-close="" aria-label={`Close ${label}`} onClick={() => setOpen(false)} className="ml-3 flex h-12 w-[calc(100%-12px)] cursor-pointer items-center justify-between rounded-inner px-3.5 text-[16px] font-medium tracking-[-0.02em] text-ink-muted outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-focus">
              <Shared id="label">{label}</Shared>
              <Cross />
            </button>
            <div role="listbox" aria-label={label} aria-multiselectable={many} data-scroll="" className={LIST}>
              {options.map((o, i) => {
                const on = value.includes(o.value)
                return (
                  <Row key={o.value} role="option" aria-selected={on} data-autofocus={(picked[0] ? o === picked[0] : !i) ? "" : undefined} className="gap-4! font-normal! aria-selected:bg-sunken" onClick={() => choose(o.value)}>
                    <Shared id={o.value} className="overflow-hidden text-ellipsis">
                      {o.label}
                    </Shared>
                    <span className="flex shrink-0 items-center gap-3 text-[14px] text-ink-muted tabular-nums">
                      {o.detail}
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-ink" aria-hidden="true">
                        <path d="M5 12.5l4.5 4.5L19 7.5" pathLength={1} className={`transition-[stroke-dashoffset] duration-250 ease-out [stroke-dasharray:1_2] motion-reduce:transition-none ${on ? "" : "[stroke-dashoffset:1.15]"}`} />
                      </svg>
                    </span>
                  </Row>
                )
              })}
            </div>
          </div>
        ) : picked.length ? (
          <div className="flex items-center">
            <button type="button" aria-haspopup="listbox" aria-label={`${label}: ${picked.map((o) => o.label).join(", ")}`} onClick={() => setOpen(true)} className={`${PRESS} pr-2 pl-5`}>
              <Shared id={picked[0].value}>{picked[0].label}</Shared>
              {rest === 1 && (
                <>
                  , <Shared id={picked[1].value}>{picked[1].label}</Shared>
                </>
              )}
              {rest > 1 && ` and ${rest} more`}
            </button>
            <button
              type="button"
              aria-label={`Clear ${label}`}
              onClick={() => {
                onChange([])
                requestAnimationFrame(() => box.current?.querySelector("button")?.focus({ preventScroll: true }))
              }}
              className={`${PRESS} grid w-11 place-items-center pr-1.5`}
            >
              <Cross />
            </button>
          </div>
        ) : (
          <Trigger aria-haspopup="listbox" className="gap-2! pr-4!" onClick={() => setOpen(true)}>
            <Shared id="label">{label}</Shared>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" className="text-on-ground-muted" aria-hidden="true">
              <path d="M6 9.5l6 6 6-6" />
            </svg>
          </Trigger>
        )}
      </Surface>
    </div>
  )
}

type Props = {
  /** What is being filtered, for screen readers: "Filter invoices". */
  label: string
  filters: Filter[]
  /** What is on, by filter: { status: ["late"] }. */
  value: Record<string, string[]>
  onChange: (value: Record<string, string[]>) => void
}

/** Filters that grow into their own choices. Once set, a chip lights up and says its answer, and the rest slide along to make room. */
export function FilterChips({ label, filters, value, onChange }: Props) {
  const row = useRef<HTMLDivElement>(null)
  useKeepFocus(row)
  const before = useRef<Map<Element, [number, number]>>(undefined)
  const spots = () => new Map([...row.current!.children].map((el) => [el, [(el as HTMLElement).offsetLeft, (el as HTMLElement).offsetTop]] as [Element, [number, number]]))
  const set = filters.filter((f) => value[f.id]?.length).length

  const change = (next: Record<string, string[]>) => {
    before.current = spots()
    onChange(next)
  }

  useLayoutEffect(() => {
    const from = before.current
    before.current = undefined
    if (!from || isStill()) return
    for (const [el, [left, top]] of spots()) {
      const was = from.get(el)
      if (was && (was[0] !== left || was[1] !== top)) el.animate([{ translate: `${was[0] - left}px ${was[1] - top}px` }, { translate: "0px 0px" }], { duration: 420, easing: spring() })
    }
  }, [value])

  return (
    <div ref={row} role="group" aria-label={label} className="relative flex w-full flex-wrap gap-2 outline-none">
      {filters.map((f) => (
        <Chip key={f.id} filter={f} value={value[f.id] ?? []} onChange={(v) => change({ ...value, [f.id]: v })} />
      ))}
      {set > 1 && (
        <button type="button" onClick={() => change({})} className={`${PRESS} px-4 text-on-ground-muted transition-[background-color,color,opacity]! hover:text-on-ground starting:opacity-0`}>
          Clear all
        </button>
      )}
    </div>
  )
}
