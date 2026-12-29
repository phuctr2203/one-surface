"use client"

import { useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { isStill, spring } from "./motion"

export type Column<T> = {
  key: string
  label: string
  show: (row: T) => ReactNode
  /** What to sort by. Leave it out and the column can't be sorted. */
  sort?: (row: T) => string | number
  /** Right-aligns numbers so digits line up. */
  number?: boolean
}

type Props<T> = {
  /** What the table holds, such as "Invoices". */
  label: string
  /** The first column names the row. */
  columns: Column<T>[]
  rows: T[]
  id: (row: T) => string
  /** Buttons or an ActionMenu at the end of each row. */
  actions?: (row: T) => ReactNode
  /** The column sorted at first. */
  sortBy?: { key: string; down?: boolean }
  /** Fades the old rows while new ones load. */
  busy?: boolean
  /** Shown instead of rows. Say what will appear here. */
  empty?: ReactNode
}

/** Many items with the same facts, to scan and compare. Turns into stacked entries when narrow. */
export function Table<T>({ label, columns, rows, id, actions, sortBy, busy, empty = "Nothing here yet." }: Props<T>) {
  const [sorted, setSorted] = useState(sortBy)
  const body = useRef<HTMLTableSectionElement>(null)
  const tops = useRef(new Map<string, number>())

  const by = columns.find((c) => c.key === sorted?.key)?.sort
  const turn = sorted?.down ? -1 : 1
  const order = by
    ? [...rows].sort((a, b) => {
        const [x, y] = [by(a), by(b)]
        return turn * (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), undefined, { numeric: true }))
      })
    : rows

  const orderKey = order.map(id).join("\n")
  useLayoutEffect(() => {
    const next = new Map<string, number>()
    for (const el of body.current!.querySelectorAll<HTMLElement>(":scope > [data-row]")) {
      const key = el.dataset.row!
      next.set(key, el.offsetTop)
      const before = tops.current.get(key)
      if (before !== undefined && before !== el.offsetTop && !isStill())
        el.animate([{ transform: `translateY(${before - el.offsetTop}px)`, zIndex: before > el.offsetTop ? 1 : 0 }, { transform: "none", zIndex: before > el.offsetTop ? 1 : 0 }], { duration: 480, easing: spring() })
    }
    tops.current = next
  }, [orderKey])

  const head = "h-11 pr-6 text-left text-[14px] leading-5 font-normal tracking-[-0.01em] whitespace-nowrap text-on-ground-muted last:pr-0 @max-2xl:h-auto @max-2xl:pr-0"

  return (
    <div className="@container w-full min-w-0">
      <table role="table" aria-label={label} aria-busy={busy} className="w-full border-collapse @max-2xl:block">
        <thead role="rowgroup" className="@max-2xl:block">
          <tr role="row" className="@max-2xl:flex @max-2xl:flex-wrap @max-2xl:gap-x-5">
            {columns.map((c) => {
              const on = sorted?.key === c.key
              return (
                <th
                  key={c.key}
                  role="columnheader"
                  scope="col"
                  aria-sort={on ? (sorted!.down ? "descending" : "ascending") : undefined}
                  className={`${head} ${c.number ? "text-right!" : ""} ${c.sort ? "" : "@max-2xl:sr-only"}`}
                >
                  {c.sort ? (
                    <button
                      type="button"
                      onClick={() => setSorted({ key: c.key, down: on ? !sorted!.down : c.number })}
                      className={`inline-flex h-11 min-w-11 cursor-pointer items-center gap-1 rounded-lg outline-none transition-colors duration-150 hover:text-on-ground focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-focus ${c.number ? "flex-row-reverse @max-2xl:flex-row" : ""} ${on ? "font-medium text-on-ground" : ""}`}
                    >
                      {c.label}
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={`transition-[rotate,opacity] duration-300 motion-reduce:transition-none ${on ? "" : "opacity-0"} ${on && !sorted!.down ? "rotate-180" : ""}`} aria-hidden="true">
                        <path d="M12 5v14M6 13l6 6 6-6" />
                      </svg>
                    </button>
                  ) : (
                    c.label
                  )}
                </th>
              )
            })}
            {actions && (
              <th role="columnheader" scope="col" className="@max-2xl:sr-only">
                <span className="sr-only">Actions</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody ref={body} role="rowgroup" className={`transition-opacity duration-200 @max-2xl:block ${busy ? "opacity-40" : ""}`}>
          {order.map((row) => (
            <tr
              key={id(row)}
              data-row={id(row)}
              role="row"
              className="relative border-t border-on-ground/12 bg-ground last:border-b @max-2xl:grid @max-2xl:grid-cols-[minmax(0,1fr)_auto] @max-2xl:items-center @max-2xl:gap-x-4 @max-2xl:gap-y-1 @max-2xl:py-4"
            >
              {columns.map((c, i) => {
                const cell = `h-15 pr-6 text-[16px] leading-6 tracking-[-0.015em] last:pr-0 @max-2xl:h-auto @max-2xl:pr-0 ${c.number ? "text-right tabular-nums" : "text-left"}`
                return i ? (
                  <td key={c.key} role="cell" className={`${cell} text-on-ground-muted @max-2xl:col-span-2 @max-2xl:flex @max-2xl:justify-between @max-2xl:gap-6`}>
                    <span aria-hidden="true" className="hidden text-on-ground-muted @max-2xl:inline">
                      {c.label}
                    </span>
                    <span className="min-w-0 wrap-anywhere">{c.show(row)}</span>
                  </td>
                ) : (
                  <th key={c.key} role="rowheader" scope="row" className={`${cell} font-medium wrap-anywhere ${actions ? "" : "@max-2xl:col-span-2"}`}>
                    {c.show(row)}
                  </th>
                )
              })}
              {actions && (
                <td role="cell" className="w-0 py-1.5 @max-2xl:col-start-2 @max-2xl:row-start-1 @max-2xl:w-auto @max-2xl:py-0">
                  <div className="flex justify-end gap-1.5">{actions(row)}</div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && <div className="border-y border-on-ground/12 py-5 text-[16px] leading-6 tracking-[-0.015em] text-on-ground-muted">{empty}</div>}
    </div>
  )
}
