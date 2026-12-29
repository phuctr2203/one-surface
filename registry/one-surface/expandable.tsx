"use client"

import { useId, useState, type ReactNode } from "react"
import { Fold } from "./fold"

type Props = {
  title: string
  /** What it is set to or how much is inside, shown while closed. */
  summary?: string
  defaultOpen?: boolean
  children: ReactNode
}

/** Part of a page that opens in place. Stack several for questions and answers. */
export function Expandable({ title, summary, defaultOpen = false, children }: Props) {
  const id = useId()
  const [open, setOpen] = useState(defaultOpen)
  return (
    <section className="w-full border-t border-on-ground/12 last:border-b">
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen(!open)}
          className="flex min-h-16 w-full cursor-pointer items-center gap-4 rounded-inner py-3 text-left outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus"
        >
          <span className="min-w-0 flex-1 text-[20px] leading-7 font-medium tracking-[-0.03em] text-pretty">{title}</span>
          {summary && <span className={`max-w-[40%] truncate text-[16px] leading-6 tracking-[-0.015em] text-on-ground-muted transition-opacity duration-200 ${open ? "opacity-0" : ""}`}>{summary}</span>}
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" className="shrink-0" aria-hidden="true">
            <path d="M5 12h14" />
            <path d="M5 12h14" className={`origin-center transition-[rotate] duration-300 ease-out motion-reduce:transition-none ${open ? "" : "rotate-90"}`} />
          </svg>
        </button>
      </h3>
      <div id={id}>
        <Fold open={open}>
          <div className="max-w-160 pt-1 pb-7 text-[16px] leading-6 tracking-[-0.015em] text-pretty text-on-ground-muted">{children}</div>
        </Fold>
      </div>
    </section>
  )
}
