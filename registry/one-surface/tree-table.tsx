"use client"

import { useId, useState, type CSSProperties } from "react"
import { Fold } from "./fold"

export type TreeRow = {
  id: string
  name: string
  /** One amount for each column. Leave it out when the row has parts, because they are added up for you. */
  amounts?: number[]
  parts?: TreeRow[]
}

type Props = {
  /** What the amounts are for, such as "Spending in 2026". */
  label: string
  /** The first column leads. On phones the others move under the name. */
  columns: { label: string; format?: (amount: number) => string }[]
  rows: TreeRow[]
  /** Names the last line, which adds everything up: "All spending". */
  total?: string
  /** Rows that are open at first. */
  defaultOpen?: string[]
}

const plain = (n: number) => n.toLocaleString("en-US")

/** Amounts that come apart into what they are made of. The line under each row is as long as its share. */
export function TreeTable({ label, columns, rows, total, defaultOpen = [] }: Props) {
  const id = useId()
  const [open, setOpen] = useState(() => new Set(defaultOpen))
  const [moved, setMoved] = useState(false)

  const sums = new Map<string, number[]>()
  const longest = columns.map((c) => c.label.length)
  const add = (list: TreeRow[]): number[] => {
    const sum = columns.map(() => 0)
    for (const row of list) {
      const amounts = row.parts ? add(row.parts) : columns.map((_, i) => row.amounts?.[i] ?? 0)
      sums.set(row.id, amounts)
      amounts.forEach((n, i) => {
        sum[i] += n
        longest[i] = Math.max(longest[i], show(n, i).length)
      })
    }
    return sum
  }
  const show = (n: number, i: number) => (columns[i].format ?? plain)(n)
  const all = add(rows)
  all.forEach((n, i) => (longest[i] = Math.max(longest[i], show(n, i).length * (i ? 1 : 1.5))))

  const grid = "grid grid-cols-(--cols) items-center gap-x-8 @max-xl:grid-cols-[minmax(0,1fr)_auto] @max-xl:gap-x-4"
  const cols = { "--cols": `minmax(0,1fr) ${longest.map((n) => `${n}ch`).join(" ")}` } as CSSProperties

  const others = (amounts: number[]) =>
    columns.length > 1 && (
      <span aria-hidden="true" className="hidden flex-wrap gap-x-4 text-[14px] leading-5 font-normal tracking-[-0.01em] text-on-ground-muted tabular-nums @max-xl:flex">
        {columns.slice(1).map((c, i) => (
          <span key={c.label}>
            {c.label} {show(amounts[i + 1], i + 1)}
          </span>
        ))}
      </span>
    )

  const lines = (list: TreeRow[], whole: number, level: number, shown: boolean) =>
    list.map((row, n) => {
      const amounts = sums.get(row.id)!
      const on = open.has(row.id)
      const up = { "--up": `${(n + 1) * -100}%`, transitionDelay: shown ? `${n * 25}ms` : undefined } as CSSProperties
      const deal = level ? `transition-[translate,opacity] duration-500 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none ${shown ? "" : "translate-y-(--up) opacity-0"} ${moved ? "starting:translate-y-(--up) starting:opacity-0" : ""}` : ""
      const grow = `transition-[scale,color] duration-400 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none ${on ? "scale-125" : ""}`
      const name = (
        <span className={`flex items-center gap-1.5 ${row.parts ? `w-fit max-w-4/5 origin-left ${grow}` : ""}`}>
          <span className="min-w-0 wrap-anywhere">{row.name}</span>
          {row.parts && (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 text-on-ground-muted transition-[rotate] duration-400 motion-reduce:transition-none ${on ? "rotate-180" : ""}`} aria-hidden="true">
              <path d="M6 9.5l6 6 6-6" />
            </svg>
          )}
        </span>
      )
      return (
        <div key={row.id} role="none">
          <div role="row" className="relative">
            {row.parts && (
              <button
                type="button"
                aria-label={row.name}
                aria-expanded={on}
                aria-controls={`${id}-${row.id}`}
                onClick={() => {
                  setMoved(true)
                  setOpen((was) => new Set(on ? [...was].filter((x) => x !== row.id) : [...was, row.id]))
                }}
                className="absolute -inset-x-3 inset-y-0.5 cursor-pointer rounded-inner transition-colors duration-150 outline-none hover:bg-on-ground/5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus motion-reduce:transition-none"
              />
            )}
            <div className={`${grid} pointer-events-none relative ${level ? "min-h-12" : "min-h-15"} py-2`} style={cols}>
              <div role="rowheader" className={`min-w-0 text-[16px] leading-6 tracking-[-0.02em] ${row.parts ? "font-medium" : ""}`} style={{ paddingLeft: level * 20 }}>
                {name}
                {others(amounts)}
              </div>
              {amounts.map((a, i) => (
                <div key={i} role="cell" className={`text-right text-[16px] leading-6 tracking-[-0.015em] tabular-nums ${i ? "text-on-ground-muted @max-xl:sr-only" : "font-medium"}`}>
                  <span className={`block ${deal}`} style={up}>
                    <span className={`block origin-right ${i || !row.parts ? "" : grow}`}>{show(a, i)}</span>
                  </span>
                </div>
              ))}
            </div>
            <span aria-hidden="true" className="absolute right-0 bottom-0 h-px bg-on-ground/12" style={{ left: level * 20 }} />
            <span
              aria-hidden="true"
              className={`absolute bottom-0 h-0.5 origin-left rounded-full transition-[scale] duration-700 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none ${level ? "bg-on-ground-muted" : "bg-on-ground"} ${shown ? "" : "scale-x-0"} ${moved ? "starting:scale-x-0" : ""}`}
              style={{ left: level * 20, width: `calc((100% - ${level * 20}px) * ${whole > 0 ? Math.max(0, amounts[0]) / whole : 0})`, transitionDelay: `${100 + n * 40}ms` }}
            />
          </div>
          {row.parts && (
            <div id={`${id}-${row.id}`} role="none">
              <Fold open={on}>
                <div className="pb-6">{lines(row.parts, amounts[0], level + 1, on)}</div>
              </Fold>
            </div>
          )}
        </div>
      )
    })

  return (
    <div role="table" aria-label={label} className="@container w-full min-w-0">
      <div role="rowgroup">
        <div role="row" className={`${grid} border-b border-on-ground/12 pb-3`} style={cols}>
          <span role="columnheader" className="text-[16px] leading-6 font-medium tracking-[-0.02em]">
            {label}
          </span>
          {columns.map((c, i) => (
            <span key={c.label} role="columnheader" className={`text-right text-[14px] leading-5 tracking-[-0.01em] text-on-ground-muted ${i ? "@max-xl:sr-only" : ""}`}>
              {c.label}
            </span>
          ))}
        </div>
      </div>
      <div role="rowgroup">{lines(rows, all[0], 0, true)}</div>
      {total && (
        <div role="rowgroup">
          <div role="row" className={`${grid} pt-5`} style={cols}>
            <div role="rowheader" className="min-w-0 text-[24px] leading-8 font-medium tracking-[-0.04em]">
              {total}
              {others(all)}
            </div>
            {all.map((a, i) => (
              <div key={i} role="cell" className={`text-right tabular-nums ${i ? "text-[16px] leading-8 tracking-[-0.015em] text-on-ground-muted @max-xl:sr-only" : "text-[24px] leading-8 font-medium tracking-[-0.04em]"}`}>
                {show(a, i)}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
