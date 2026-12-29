"use client"

import { useState } from "react"
import { Button, Done, Trigger, Working } from "./button"
import { Shared, Surface, type SurfaceProps } from "./surface"
import { useTask } from "./use-task"

type Props = {
  label: string
  /** What will happen, in one sentence. */
  consequence: string
  doneLabel: string
  onConfirm: () => Promise<unknown>
  /** What to say when it fails, and what is still safe. */
  failedLabel?: string
  /** For what must not happen twice, such as a refund. It stays done, without a button. */
  once?: boolean
  align?: SurfaceProps["align"]
  quiet?: boolean
}

export function ConfirmAction({ label, consequence, doneLabel, onConfirm, failedLabel = "That didn't go through. Nothing was changed.", once, align, quiet }: Props) {
  const { step, setStep, run } = useTask()
  const [over, setOver] = useState(false)
  const asking = step === "open" || step === "failed"
  return (
    <Surface view={step === "failed" ? "open" : step} label={label} align={align} quiet={quiet || over} tone={step === "done" ? "done" : "surface"} onDismiss={asking ? () => setStep("rest") : undefined}>
      {step === "rest" && over && <Done>{doneLabel}</Done>}
      {step === "rest" && !over && (
        <Trigger aria-haspopup="dialog" onClick={() => setStep("open")}>
          <Shared id="label">{label}</Shared>
        </Trigger>
      )}
      {asking && (
        <div className="w-83 max-w-full p-3">
          <p className="px-3.5 pt-3.5 pb-6 text-[16px] leading-6 tracking-[-0.015em] text-pretty" role={step === "failed" ? "alert" : undefined}>
            {step === "failed" ? failedLabel : consequence}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button look="soft" className="grow" data-autofocus="" onClick={() => setStep("rest")}>
              Cancel
            </Button>
            <Button look="danger" className="grow-99" onClick={() => run(onConfirm, () => setOver(!!once))}>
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
