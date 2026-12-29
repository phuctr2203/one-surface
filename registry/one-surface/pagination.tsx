"use client"

import { useState, type KeyboardEvent } from "react"
import { Button, Trigger } from "./button"
import { Shared, Surface } from "./surface"

type Props = {
  /** Counted from 1. */
  page: number
  pages: number
  onPage: (page: number) => void
  /** What the pages hold, for screen readers: "Invoices". */
  label: string
}

const arrow = (d: string) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
)

/** Moves through a long list. The page number grows into every page, to jump far. */
export function Pagination({ page, pages, onPage, label }: Props) {
  const [open, setOpen] = useState(false)
  if (pages < 2) return null

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -5, ArrowDown: 5 }[e.key]
    if (!step) return
    e.preventDefault()
    const all = [...e.currentTarget.querySelectorAll("button")]
    all[all.indexOf(document.activeElement as HTMLButtonElement) + step]?.focus()
  }

  const turn = (by: 1 | -1) => (
    <Button
      look="quiet"
      icon
      aria-label={by > 0 ? "Next page" : "Previous page"}
      aria-disabled={by > 0 ? page >= pages : page <= 1}
      className="aria-disabled:cursor-not-allowed aria-disabled:opacity-40 aria-disabled:active:scale-100"
      onClick={() => page + by >= 1 && page + by <= pages && onPage(page + by)}
    >
      {arrow(by > 0 ? "M9 5l7 7-7 7" : "M15 5l-7 7 7 7")}
    </Button>
  )

  return (
    <nav aria-label={`${label} pages`} className="flex gap-1.5">
      {turn(-1)}
      <Surface key={String(pages).length} quiet align="center" view={open ? "pages" : "rest"} label="Go to page" onDismiss={() => setOpen(false)}>
        {open ? (
          <div className="p-3">
            <p className="px-3.5 py-2.5 text-[16px] leading-6 font-medium tracking-[-0.02em] text-ink-muted">Go to page</p>
            <div data-scroll="" onKeyDown={onKeyDown} className="relative grid max-h-55 grid-cols-5 overflow-y-auto [scrollbar-width:none]">
              {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-current={n === page ? "page" : undefined}
                  data-autofocus={n === page ? "" : undefined}
                  onClick={() => {
                    setOpen(false)
                    onPage(n)
                  }}
                  className={`flex h-11 min-w-12 cursor-pointer items-center justify-center rounded-inner px-2 text-[16px] leading-6 tracking-[-0.015em] tabular-nums transition-colors duration-150 outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus ${n === page ? "bg-ink font-medium text-surface" : "hover:bg-sunken"}`}
                >
                  <Shared id={`${n}`}>{n}</Shared>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <Trigger aria-haspopup="dialog" aria-label={`Page ${page} of ${pages}, go to another`} className="tabular-nums" onClick={() => setOpen(true)}>
            <span className="flex justify-center gap-1" style={{ minWidth: `${String(pages).length * 2 + 3}ch` }}>
              <Shared id={`${page}`}>{page}</Shared>
              <span className="font-normal text-on-ground-muted">of {pages}</span>
            </span>
          </Trigger>
        )}
      </Surface>
      {turn(1)}
    </nav>
  )
}
