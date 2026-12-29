"use client"

import { useId, useLayoutEffect, useRef, useState, type CSSProperties } from "react"
import { Fold } from "./fold"
import { isStill, spring, useSpotlight } from "./motion"
import { RollingNumber } from "./rolling-number"
import { SegmentedControl } from "./segmented-control"
import { Switch } from "./switch"

export type ComparedRow = {
  label: string
  /** The answers in words, in the order of the names: ["Unlimited", "30 a month"]. */
  values: string[]
}

type Props = {
  /** What is compared, for screen readers: "Northwind and others". */
  label: string
  /** You first, then two others. */
  names: string[]
  rows: ComparedRow[]
  /** The other one people compare with at first. */
  defaultValue?: string
  /** Start with only the differences. */
  onlyDifferences?: boolean
}

const CELL = "text-[16px] leading-6 tracking-[-0.015em] text-pretty wrap-anywhere"

/** You and two others, one thing after the other. The bright column slides to the one you compare with, and what differs moves to the top. */
export function ComparisonTable({ label, names, rows, defaultValue = names[1], onlyDifferences = false }: Props) {
  const id = useId()
  const [picked, setPicked] = useState(defaultValue)
  const [only, setOnly] = useState(onlyDifferences)
  const { box, lit } = useSpotlight<HTMLDivElement, HTMLDivElement>(picked, 28)
  const tops = useRef(new Map<string, number>())
  const at = names.indexOf(picked)
  const differs = rows.filter((r) => r.values[at] !== r.values[0])
  const same = rows.filter((r) => r.values[at] === r.values[0])

  useLayoutEffect(() => {
    const next = new Map<string, number>()
    for (const el of box.current!.querySelectorAll<HTMLElement>("[data-row]")) {
      const key = el.dataset.row!
      const top = el.offsetTop
      next.set(key, top)
      const from = tops.current.get(key)
      if (from !== undefined && from !== top && !isStill()) {
        const zIndex = from > top ? 1 : 0
        el.animate([{ transform: `translateY(${from - top}px)`, zIndex }, { transform: "none", zIndex }], { duration: 480, easing: spring() })
      }
    }
    tops.current = next
  }, [picked, box])

  const grid = "grid grid-cols-2 @2xl:grid-cols-[minmax(0,1.25fr)_repeat(var(--others),minmax(0,1fr))]"
  const own = "pr-5 @2xl:pr-6"
  const other = (name: string) => `px-5 @2xl:px-6 ${name === picked ? "" : "@max-2xl:hidden"}`

  const list = (part: ComparedRow[], bright: boolean) =>
    part.map((r) => (
      <div key={r.label} data-row={`${bright}${r.label}`} role={bright ? undefined : "row"} className={`relative ${grid} border-t ${bright ? "border-ink/12 bg-surface" : "border-on-ground/12 bg-ground"}`}>
        <span role={bright ? undefined : "rowheader"} className={`${CELL} pt-4 pr-5 @2xl:py-4 ${bright ? "" : "text-on-ground-muted"}`}>
          {r.label}
        </span>
        {names.map((n, i) => (
          <span key={n} role={bright ? undefined : "cell"} className={`${CELL} pb-4 @2xl:py-4 ${i ? `@max-2xl:self-end ${other(n)} ${bright ? "" : "text-on-ground-muted"}` : `@max-2xl:col-start-1 @max-2xl:row-start-2 font-medium ${own}`} ${i ? "@max-2xl:col-start-2 @max-2xl:row-start-2" : ""}`}>
            {r.values[i]}
          </span>
        ))}
      </div>
    ))

  const face = (bright: boolean) => (
    <>
      <div role={bright ? undefined : "row"} className={grid}>
        <span role={bright ? undefined : "columnheader"} className="@max-2xl:hidden">
          <span className="sr-only">Feature</span>
        </span>
        <span role={bright ? undefined : "columnheader"} className={`flex h-20 items-center text-[20px] leading-6 font-medium tracking-[-0.03em] ${own}`}>
          {names[0]}
        </span>
        {names.slice(1).map((n) =>
          bright ? (
            <span key={n} className={`flex h-20 items-center text-[20px] leading-6 font-medium tracking-[-0.03em] ${other(n)}`}>
              <span className="rounded-lg group-has-[:focus-visible]:outline-2 group-has-[:focus-visible]:outline-offset-4 group-has-[:focus-visible]:outline-focus">{n}</span>
            </span>
          ) : (
            <span key={n} role="columnheader" className={n === picked ? "" : "@max-2xl:hidden"}>
              <label className={`flex h-20 cursor-pointer items-center text-[20px] leading-6 font-medium tracking-[-0.03em] text-on-ground-muted transition-colors duration-150 hover:text-on-ground motion-reduce:transition-none ${other(n)}`}>
                <input type="radio" name={id} aria-label={`Compare with ${n}`} checked={n === picked} onChange={() => setPicked(n)} className="absolute opacity-0" />
                {n}
              </label>
            </span>
          ),
        )}
      </div>
      <div role={bright ? undefined : "rowgroup"}>{list(differs, bright)}</div>
      <Fold open={!only && same.length > 0}>
        <div role={bright ? undefined : "rowgroup"} className={`border-t ${bright ? "border-ink/12" : "border-on-ground/12"}`}>
          <p className={`flex h-20 items-end pb-4 text-[16px] leading-6 font-medium tracking-[-0.02em] ${bright ? "invisible" : ""}`}>The same in both</p>
          {list(same, bright)}
        </div>
      </Fold>
    </>
  )

  return (
    <div className="@container w-full" style={{ "--others": names.length } as CSSProperties}>
      <div className="flex flex-col gap-x-8 gap-y-3 @2xl:flex-row @2xl:items-end @2xl:justify-between">
        <p className="text-[28px] leading-9 font-medium tracking-[-0.045em] text-balance">
          <RollingNumber>{String(differs.length)}</RollingNumber> {differs.length === 1 ? "thing is" : "things are"} different with {picked}
        </p>
        <Switch label="Only show differences" checked={only} onChange={(e) => setOnly(e.target.checked)} />
      </div>
      {names.length > 2 && (
        <div className="mt-5 @2xl:hidden">
          <SegmentedControl block label="Compare with" value={picked} onChange={setPicked} options={names.slice(1).map((n) => ({ value: n, label: n }))} />
        </div>
      )}
      <div ref={box} role="table" aria-label={label} className="group relative isolate mt-6">
        <div aria-hidden="true" className={`pointer-events-none absolute inset-0 ${grid}`}>
          <span className="@max-2xl:hidden" />
          <span />
          {names.slice(1).map((n) => (
            <span key={n} data-value={n} className={n === picked ? "" : "@max-2xl:hidden"} />
          ))}
        </div>
        {face(false)}
        <div ref={lit} aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 bg-surface text-ink [clip-path:inset(50%)]">
          {face(true)}
        </div>
      </div>
    </div>
  )
}
