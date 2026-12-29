"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import { Button, Done } from "./button"
import { Fold } from "./fold"
import { useKeepFocus } from "./keep-focus"

export type FormStep = {
  title: string
  /** The answer in a few words. Shown once the step is finished. */
  summary?: string
  content: ReactNode
  /** Return false to stay here. Show what to fix on the fields themselves. */
  check?: () => boolean
}

type Props = {
  /** Two to six steps. */
  steps: FormStep[]
  submitLabel: string
  doneLabel: string
  onSubmit: () => Promise<unknown>
  /** What to say when it fails, and what is still safe. */
  failedLabel?: string
}

/** A long form, one question at a time. Finished steps fold into their answers and can be reopened. */
export function StepForm({ steps, submitLabel, doneLabel, onSubmit, failedLabel = "That didn't work. Your answers are still here." }: Props) {
  const [at, setAt] = useState(0)
  const [reached, setReached] = useState(0)
  const [state, setState] = useState<"edit" | "busy" | "failed" | "done">("edit")
  const list = useRef<HTMLOListElement>(null)
  const box = useRef<HTMLDivElement>(null)
  useKeepFocus(box)
  const moved = useRef(false)
  const last = steps.length - 1

  useEffect(() => {
    if (!moved.current) return
    moved.current = false
    const step = list.current?.children[at]
    const first = step?.querySelector<HTMLElement>("form :is(input,textarea,button):not(:disabled,[tabindex='-1'])")
    const picked = first?.matches("[type=radio]") && step?.querySelector<HTMLElement>("form input:checked")
    ;(picked || first)?.focus({ preventScroll: true })
    step?.scrollIntoView({ block: "nearest" })
  }, [at])

  const go = (to: number) => {
    moved.current = true
    setState("edit")
    setReached(Math.max(reached, to))
    setAt(to)
  }

  const next = async () => {
    if (steps[at].check && !steps[at].check!()) return
    if (at < last) return go(Math.max(at + 1, reached))
    setState("busy")
    try {
      await onSubmit()
      setState("done")
    } catch {
      setState("failed")
    }
  }

  return (
    <div ref={box} className="w-full outline-none">
      <ol ref={list} className="flex flex-col gap-1.5">
        {steps.map((s, i) => {
          const open = i === at && state !== "done"
          const visited = !open && i <= reached
          const answered = visited && (i < reached || state === "done")
          const locked = !visited || state === "busy" || state === "done"
          return (
            <li key={s.title} aria-current={open ? "step" : undefined}>
              <button
                type="button"
                disabled={locked}
                onClick={() => go(i)}
                className={`flex min-h-14 w-full items-center gap-3 rounded-surface px-5 text-left text-[16px] leading-6 tracking-[-0.02em] transition-[background-color,color] duration-300 outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus motion-reduce:transition-none ${
                  visited ? "bg-quiet" : open ? "text-on-ground" : "text-on-ground-muted"
                } ${locked ? "" : "cursor-pointer hover:bg-[color-mix(in_oklab,var(--quiet),var(--on-ground)_9%)]"}`}
              >
                <span className="w-4.5 shrink-0 text-on-ground-muted tabular-nums">
                  {answered ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-on-ground-done" role="img" aria-label="Finished">
                      <path d="M5 12.5l4.5 4.5L19 7.5" />
                    </svg>
                  ) : (
                    i + 1
                  )}
                </span>
                <span className="shrink-0 font-medium">{s.title}</span>
                {answered && s.summary && <span className="ml-auto min-w-0 overflow-hidden pl-3 text-[14px] text-ellipsis whitespace-nowrap text-on-ground-muted">{s.summary}</span>}
              </button>
              <Fold open={open}>
                <form
                  noValidate
                  aria-label={s.title}
                  onSubmit={(e) => {
                    e.preventDefault()
                    if (state !== "busy") next()
                  }}
                  className="flex flex-col items-start gap-8 pt-2 pb-8"
                >
                  {s.content}
                  <div className="flex flex-col items-start gap-3">
                    {state === "failed" && i === last && (
                      <p role="alert" className="px-5 text-[14px] leading-5 text-pretty text-on-ground-alert">
                        {failedLabel}
                      </p>
                    )}
                    <Button type="submit" look="bright" busy={state === "busy"}>
                      {i < last ? "Continue" : state === "failed" ? "Try again" : submitLabel}
                    </Button>
                  </div>
                </form>
              </Fold>
            </li>
          )
        })}
      </ol>
      <Fold open={state === "done"}>
        <div className="flex pt-4">
          <div className="rounded-surface bg-done text-on-state">
            <Done>{doneLabel}</Done>
          </div>
        </div>
      </Fold>
    </div>
  )
}
