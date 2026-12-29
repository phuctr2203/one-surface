"use client"

import { useState } from "react"
import { arrowKeys, Button, Done, ROW, Tick, Working } from "./button"
import { Shared, Surface, type SurfaceProps } from "./surface"
import { useTask } from "./use-task"

export type Way = {
  value: string
  /** What the button says: "Send now". */
  label: string
  detail?: string
  doneLabel: string
}

type Props = {
  /** The ways to do it. The first is the usual one. */
  ways: Way[]
  onRun: (value: string) => Promise<unknown>
  /** What to say when it fails, and what is still safe. */
  failedLabel?: string
  align?: SurfaceProps["align"]
  quiet?: boolean
}

const PRESS = "flex h-12 cursor-pointer items-center rounded-surface text-[16px] font-medium tracking-[-0.02em] whitespace-nowrap transition-colors duration-150 hover:bg-current/6 outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-focus"

/** One action with a few ways to do it. The way you pick becomes the button. */
export function SplitButton({ ways, onRun, failedLabel = "That didn't go through. Nothing was changed.", align, quiet }: Props) {
  const { step, setStep, run } = useTask()
  const [picked, setPicked] = useState(ways[0].value)
  const [back, setBack] = useState(false)
  const way = ways.find((w) => w.value === picked)!
  const start = () => {
    setBack(false)
    return run(() => onRun(picked))
  }
  const close = () => {
    setBack(true)
    setStep("rest")
  }

  return (
    <Surface view={step} label={way.label} align={align} quiet={quiet} tone={step === "done" ? "done" : "surface"} onDismiss={step === "open" || step === "failed" ? close : undefined}>
      {step === "rest" && (
        <div className="flex items-center">
          <button type="button" onClick={start} className={`${PRESS} pr-4 pl-5`}>
            <Shared id={way.value}>{way.label}</Shared>
          </button>
          <span aria-hidden="true" className="h-5 w-px bg-current/20" />
          <button type="button" aria-label="Other ways to do this" aria-haspopup="dialog" data-autofocus={back ? "" : undefined} onClick={() => setStep("open")} className={`${PRESS} w-12 justify-center pr-1`}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M6 9.5l6 6 6-6" />
            </svg>
          </button>
        </div>
      )}
      {step === "open" && (
        <div className="w-85 max-w-full p-3" onKeyDown={arrowKeys}>
          {ways.map((w) => (
            <button
              key={w.value}
              type="button"
              aria-current={w.value === picked ? "true" : undefined}
              data-autofocus={w.value === picked ? "" : undefined}
              onClick={() => {
                setPicked(w.value)
                setBack(false)
                setStep("rest")
              }}
              className={`${ROW} h-auto! gap-4! py-3`}
            >
              <span className="min-w-0">
                <Shared id={w.value} className="block! leading-6">
                  {w.label}
                </Shared>
                {w.detail && <span className="block text-[14px] leading-5 font-normal tracking-[-0.01em] text-pretty text-ink-muted">{w.detail}</span>}
              </span>
              {w.value === picked && <Tick />}
            </button>
          ))}
        </div>
      )}
      {step === "busy" && <Working label={way.label} />}
      {step === "done" && <Done>{way.doneLabel}</Done>}
      {step === "failed" && (
        <div className="w-83 max-w-full p-3">
          <p role="alert" className="px-3.5 pt-3.5 pb-6 text-[16px] leading-6 tracking-[-0.015em] text-pretty">
            {failedLabel}
          </p>
          <div className="flex gap-2">
            <Button look="soft" onClick={close}>
              Close
            </Button>
            <Button className="grow" data-autofocus="" onClick={start}>
              Try again
            </Button>
          </div>
        </div>
      )}
    </Surface>
  )
}
