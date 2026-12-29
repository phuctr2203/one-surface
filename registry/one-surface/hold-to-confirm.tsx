"use client"

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react"
import { Button, Done, Trigger, Working } from "./button"
import { Shared, Surface, type SurfaceProps } from "./surface"
import { useTask } from "./use-task"

const PRESS = 250

type Props = {
  label: string
  /** What will happen, in one sentence. Shown to people who press instead of hold. */
  consequence: string
  doneLabel: string
  onConfirm: () => Promise<unknown>
  /** What to say when it fails, and what is still safe. */
  failedLabel?: string
  /** How long to hold. */
  seconds?: number
  align?: SurfaceProps["align"]
}

/** Hold to do it at once. A short press asks first, so nobody has to be able to hold. */
export function HoldToConfirm({ label, consequence, doneLabel, onConfirm, failedLabel = "That didn't go through. Nothing was changed.", seconds = 1.2, align }: Props) {
  const { step, setStep, run } = useTask()
  const [holding, setHolding] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const since = useRef(0)
  const id = useId()
  const asking = step === "open" || step === "failed"

  useEffect(() => () => clearTimeout(timer.current), [])

  const start = () => {
    since.current = performance.now()
    setHolding(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      setHolding(false)
      since.current = 0
      run(onConfirm)
    }, seconds * 1000)
  }
  const stop = (ask: boolean) => {
    if (!since.current) return
    const short = performance.now() - since.current < PRESS
    since.current = 0
    clearTimeout(timer.current)
    setHolding(false)
    if (ask && short) setStep("open")
  }
  const isPress = (e: KeyboardEvent) => e.key === "Enter" || e.key === " "

  return (
    <Surface quiet view={step === "failed" ? "open" : step} label={label} align={align} tone={step === "done" ? "done" : "surface"} onDismiss={asking ? () => setStep("rest") : undefined}>
      {step === "rest" && (
        <Trigger
          aria-describedby={id}
          className="relative touch-manipulation overflow-hidden select-none [-webkit-touch-callout:none]"
          onContextMenu={(e) => e.preventDefault()}
          onPointerDown={(e) => e.button === 0 && start()}
          onPointerUp={() => stop(true)}
          onPointerLeave={() => stop(false)}
          onPointerCancel={() => stop(false)}
          onKeyDown={(e) => {
            if (!isPress(e)) return
            e.preventDefault()
            if (!e.repeat) start()
          }}
          onKeyUp={(e) => {
            if (!isPress(e)) return
            e.preventDefault()
            stop(true)
          }}
          onBlur={() => stop(false)}
          onClick={(e) => e.detail === 0 && setStep("open")}
        >
          <Shared id="label">{label}</Shared>
          <span
            aria-hidden="true"
            style={{ transitionDuration: holding ? `${seconds}s` : "250ms" }}
            className={`absolute inset-0 flex items-center justify-center bg-danger text-white transition-[clip-path] ${holding ? "ease-linear [clip-path:inset(0_0_0_0)]" : "ease-out [clip-path:inset(0_100%_0_0)]"}`}
          >
            {label}
          </span>
          <span id={id} hidden>
            Hold to do it at once, or press to be asked first.
          </span>
        </Trigger>
      )}
      {asking && (
        <div className="w-83 max-w-full p-3">
          <p className="px-3.5 pt-3.5 text-[16px] leading-6 tracking-[-0.015em] text-pretty" role={step === "failed" ? "alert" : undefined}>
            {step === "failed" ? failedLabel : consequence}
          </p>
          <p className="px-3.5 pt-1 pb-6 text-[14px] leading-5 tracking-[-0.01em] text-ink-muted">Hold the button next time to skip this.</p>
          <div className="flex flex-wrap gap-2">
            <Button look="soft" className="grow" data-autofocus="" onClick={() => setStep("rest")}>
              Cancel
            </Button>
            <Button look="danger" className="grow-99" onClick={() => run(onConfirm)}>
              {step === "failed" ? "Try again" : <Shared id="label">{label}</Shared>}
            </Button>
          </div>
        </div>
      )}
      {step === "busy" && <Working label={label} />}
      {step === "done" && <Done>{doneLabel}</Done>}
    </Surface>
  )
}
