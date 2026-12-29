"use client"

import { useId, useLayoutEffect, useRef, type ReactNode } from "react"
import { Fold } from "./fold"
import { UndoLine } from "./undo-line"

type Props = {
  title: string
  detail?: string
  /** An Avatar or an icon. */
  leading?: ReactNode
  /** An amount, a StatusLabel, or a RunHistory. */
  value?: ReactNode
  /** Buttons or an ActionMenu. */
  actions?: ReactNode
  /** Opens the thing this row is about. The whole row becomes pressable. */
  onOpen?: () => void
  /** Closes the row up. Set it when the item is deleted, then drop the item from your data. */
  gone?: boolean
  /** Turns the row into an undo line. When its time is up, onDone is called: set gone. */
  undo?: { label: string; onUndo: () => void; onDone: () => void }
}

/** One item in a DataList. */
export function DataRow({ title, detail, leading, value, actions, onOpen, gone = false, undo }: Props) {
  const id = useId()
  const row = useRef<HTMLLIElement>(null)

  useLayoutEffect(() => {
    const el = row.current!
    const now = document.activeElement
    if (!gone || (now !== document.body && !el.contains(now))) return
    const all = [...el.parentElement!.children]
    const at = all.indexOf(el)
    const near = [...all.slice(at + 1), ...all.slice(0, at).reverse()].find((r) => !r.querySelector(":scope > [inert]"))
    near?.querySelector<HTMLElement>("button,a[href]")?.focus({ preventScroll: true })
  }, [gone])

  const undoing = !!undo
  const was = useRef(undoing)
  useLayoutEffect(() => {
    if (was.current && !undoing && !gone && document.activeElement === document.body) [...row.current!.querySelectorAll<HTMLElement>("button,a[href]")].at(-1)?.focus({ preventScroll: true })
    was.current = undoing
  }, [undoing])

  return (
    <li ref={row} className="border-t border-on-ground/12 last:border-b has-[>[inert]]:border-transparent">
      <Fold open={!gone}>
        {undo ? (
          <div className="flex min-h-18 items-center">
            <UndoLine {...undo} />
          </div>
        ) : (
        <div className="relative flex min-h-18 items-center gap-3 py-2.5 sm:gap-4">
          {onOpen && (
            <button
              type="button"
              aria-labelledby={id}
              onClick={onOpen}
              className="absolute -inset-x-3 inset-y-0.5 cursor-pointer sm:-inset-x-4 rounded-inner transition-colors duration-150 outline-none hover:bg-quiet/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus"
            />
          )}
          <div className={`relative flex min-w-0 flex-1 items-center gap-3 sm:gap-4 ${onOpen ? "pointer-events-none" : ""}`}>
            {leading}
            <div className="min-w-0 flex-1">
              <span id={id} title={title} className="block truncate text-[16px] leading-6 font-medium tracking-[-0.02em]">
                {title}
              </span>
              {detail && <span className="block truncate text-[14px] leading-5 tracking-[-0.01em] text-on-ground-muted tabular-nums">{detail}</span>}
            </div>
            {value && <div className="shrink-0 text-[16px] leading-6 font-medium tracking-[-0.02em] tabular-nums">{value}</div>}
          </div>
          {actions && <div className="relative flex shrink-0 gap-1.5">{actions}</div>}
        </div>
        )}
      </Fold>
    </li>
  )
}

/** Items one above the other. For more than three facts per item, use a Table. */
export function DataList({ label, children }: { label: string; children: ReactNode }) {
  return (
    <ul aria-label={label} className="w-full">
      {children}
    </ul>
  )
}
