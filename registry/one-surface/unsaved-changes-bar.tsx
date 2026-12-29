"use client"

import { useEffect, useRef, useState } from "react"
import { Spinner, Tick } from "./button"
import { isStill } from "./motion"
import { RollingNumber } from "./rolling-number"
import { scrollerOf } from "./scroller"
import { tell } from "./told"

type Props = {
  /** How many things differ from what was saved. */
  changes: number
  /** How many fields need fixing. The button then leads to the first one with aria-invalid in the same form. */
  errors?: number
  onSave: () => Promise<unknown>
  onUndo: () => void
  /** What to say when saving fails. The changes stay. */
  failedLabel?: string
}

const GLIDE = "duration-450 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none"

/** The save button of a long form. It stays where it is, and the bar grows out of it as soon as something has changed. Put it last in the form. */
export function UnsavedChangesBar({ changes, errors = 0, onSave, onUndo, failedLabel = "That didn't save" }: Props) {
  const [step, setStep] = useState<"rest" | "busy" | "saved" | "failed">("rest")
  const bar = useRef<HTMLDivElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const alive = useRef(true)
  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      clearTimeout(timer.current)
    }
  }, [])

  const busy = step === "busy"
  const on = busy || changes > 0
  const look = !on ? (step === "saved" ? "saved" : "rest") : busy ? "changed" : errors ? "fix" : step === "failed" ? "failed" : "changed"
  const says = { rest: "Save", changed: "Save", saved: "Saved", fix: "Show me", failed: "Try again" }

  // The bar must not hide what was just changed.
  useEffect(() => {
    const el = document.activeElement
    if (!on || !el || el === document.body || bar.current!.contains(el)) return
    const [own, field] = [bar.current!.getBoundingClientRect(), el.getBoundingClientRect()]
    if (field.bottom > own.top - 12 && field.top < own.bottom) scrollerOf(bar.current!).scrollBy({ top: field.bottom + 24 - own.top, behavior: isStill() ? "instant" : "smooth" })
  }, [on])

  const save = async () => {
    if (look === "fix") return bar.current!.closest("form")?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus()
    setStep("busy")
    try {
      await onSave()
    } catch {
      if (alive.current) setStep("failed")
      return
    }
    if (!alive.current) return
    setStep("saved")
    tell("Saved")
    timer.current = setTimeout(() => setStep((s) => (s === "saved" ? "rest" : s)), 1800)
  }

  const colors = { rest: "bg-quiet text-on-ground-muted", changed: "bg-surface text-ink", saved: "bg-done text-on-state", fix: "bg-alert text-on-state", failed: "bg-alert text-on-state" }[look]
  const button = { rest: "", saved: "", changed: "bg-ink text-surface", fix: "bg-on-state text-alert", failed: "bg-on-state text-alert" }[look]
  const PRESS = "h-11 shrink-0 rounded-[22px] px-4 text-[16px] leading-6 font-medium tracking-[-0.02em] whitespace-nowrap transition-[background-color,color,scale] duration-200 outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-1 focus-visible:outline-focus motion-reduce:transition-none"

  return (
    <div className={`flex w-full ${look === "rest" ? "" : "sticky bottom-4 z-30"}`}>
      <div
        ref={bar}
        role="group"
        aria-label="Changes"
        tabIndex={-1}
        className={`flex max-w-full items-center overflow-clip rounded-surface p-1.5 ring-6 ring-ground outline-none transition-[flex-grow,background-color,color] ${GLIDE} ${on ? "grow" : "grow-0"} ${colors}`}
      >
        <button type="button" aria-disabled={!on || busy || undefined} aria-busy={busy || undefined} onClick={() => on && !busy && save()} className={`grid place-items-center ${PRESS} ${button} ${!on ? "cursor-default" : busy ? "cursor-progress" : "cursor-pointer active:scale-[.97]"}`}>
          {(["changed", "saved", "fix", "failed"] as const).map((l) => (
            <span key={l} aria-hidden="true" className="invisible flex items-center gap-2 [grid-area:1/1]">
              {l === "saved" && <span className="w-4.5" />}
              {says[l]}
            </span>
          ))}
          <span key={look + busy} className="flex items-center gap-2 [grid-area:1/1] transition-opacity duration-250 motion-reduce:transition-none starting:opacity-0">
            {busy ? <Spinner /> : look === "saved" && <Tick />}
            <span className={busy ? "sr-only" : ""}>{busy ? "Saving" : says[look]}</span>
          </span>
        </button>
        <div inert={!on} className={`flex w-0 grow items-center justify-between gap-2 overflow-clip pl-3.5 transition-opacity duration-300 motion-reduce:transition-none ${on ? "" : "opacity-0"}`}>
          <p role="status" className="min-w-0 text-[16px] leading-5 tracking-[-0.015em] text-pretty">
            {look === "fix" ? (
              `Fix ${errors} ${errors === 1 ? "field" : "fields"} first`
            ) : look === "failed" ? (
              failedLabel
            ) : (
              <span className="flex items-center gap-1.5">
                <RollingNumber quick>{String(Math.max(1, changes))}</RollingNumber>
                {changes > 1 ? "changes" : "change"}
              </span>
            )}
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              bar.current!.focus({ preventScroll: true })
              setStep("rest")
              onUndo()
            }}
            className={`${PRESS} cursor-pointer hover:bg-current/8 focus-visible:-outline-offset-2! disabled:cursor-not-allowed disabled:opacity-40`}
          >
            Undo all
          </button>
        </div>
      </div>
    </div>
  )
}
