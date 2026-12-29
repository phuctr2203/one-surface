"use client"

import { useRef, useState } from "react"
import { Button } from "./button"
import { Fold } from "./fold"
import { told } from "./told"

const icons = {
  plain: "M12 11v6M12 7.5v.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z",
  done: "M5 12.5l4.5 4.5L19 7.5",
  alert: "M12 7.5v5.5M12 16.5v.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z",
}

type Props = {
  title: string
  /** What it means for the person, and what to do. */
  children?: string
  /** Alert is loud. Keep it for things that need someone now. */
  tone?: "plain" | "done" | "alert"
  action?: { label: string; onSelect: () => void }
  /** Adds a way to close it. Leave out while the problem is still there. */
  onClose?: () => void
}

/** Something the whole page should know, in the page itself. For the result of one button, let the button say it. */
export function PageMessage({ title, children, tone = "plain", action, onClose }: Props) {
  const [open, setOpen] = useState(true)
  const place = useRef<HTMLDivElement>(null)
  const loud = tone === "alert"
  const button = "h-11! rounded-inner!"
  return (
    <div ref={place} tabIndex={-1} className="w-full outline-none">
      <Fold open={open}>
        <div
          role={loud ? "alert" : undefined}
          className={`@container w-full rounded-surface transition-[opacity,translate] duration-400 ease-out motion-reduce:transition-none starting:-translate-y-2 starting:opacity-0 ${loud ? "bg-alert text-on-state" : "bg-quiet text-on-ground"}`}
        >
          <div className="flex items-start gap-1.5 p-3">
            <div className="flex min-w-0 flex-1 flex-col @lg:flex-row @lg:items-start @lg:gap-3">
              <div className="flex min-w-0 flex-1 gap-3 py-2.5 pr-2 pl-3.5">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" className={`mt-0.5 shrink-0 ${tone === "done" ? "text-on-ground-done" : ""}`} aria-hidden="true">
                  <path d={icons[tone]} />
                </svg>
                <div ref={loud ? undefined : told} className="min-w-0">
                  <p className="text-[16px] leading-6 font-medium tracking-[-0.02em] text-pretty">{title}</p>
                  {children && <p className={`text-[16px] leading-6 tracking-[-0.015em] text-pretty ${loud ? "" : "text-on-ground-muted"}`}>{children}</p>}
                </div>
              </div>
              {action && (
                <div className="shrink-0 @max-lg:pt-1 @max-lg:pb-2.5 @max-lg:pl-11.5">
                  <Button className={`${button} ${loud ? "bg-on-state! text-alert!" : "bg-surface! text-ink!"}`} onClick={action.onSelect}>
                    {action.label}
                  </Button>
                </div>
              )}
            </div>
            {onClose && (
              <Button
                icon
                aria-label="Close"
                className={`${button} w-11! bg-transparent! ${loud ? "text-on-state! hover:bg-on-state/10!" : "text-on-ground! hover:bg-on-ground/8!"}`}
                onClick={() => {
                  place.current!.focus({ preventScroll: true })
                  setOpen(false)
                  onClose()
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </Button>
            )}
          </div>
        </div>
      </Fold>
    </div>
  )
}
