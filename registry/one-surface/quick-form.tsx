"use client"

import { useId, useState } from "react"
import { Button, Done, Trigger, Working } from "./button"
import { Shared, Surface, type SurfaceProps } from "./surface"
import { useTask } from "./use-task"

type Props = {
  label: string
  field: string
  placeholder?: string
  type?: "text" | "email"
  submitLabel: string
  doneLabel: string
  /** Return how to fix the value, or undefined when it is fine. */
  check?: (value: string) => string | undefined
  onSubmit: (value: string) => Promise<unknown>
  /** What to say when it fails, and what is still safe. */
  failedLabel?: string
  align?: SurfaceProps["align"]
  quiet?: boolean
}

export function QuickForm({ label, field, placeholder, type = "text", submitLabel, doneLabel, check, onSubmit, failedLabel = "That didn't work. Your text is still here.", align, quiet }: Props) {
  const { step, setStep, run } = useTask()
  const [value, setValue] = useState("")
  const [problem, setProblem] = useState<string>()
  const id = useId()
  const editing = step === "open" || step === "failed"
  const note = step === "failed" ? failedLabel : problem

  return (
    <Surface view={step === "failed" ? "open" : step} label={label} align={align} quiet={quiet} tone={step === "done" ? "done" : "surface"} onDismiss={editing ? () => setStep("rest") : undefined}>
      {step === "rest" && (
        <Trigger aria-haspopup="dialog" onClick={() => setStep("open")}>
          <Shared id="label">{label}</Shared>
        </Trigger>
      )}
      {editing && (
        <form
          noValidate
          className="w-87 max-w-full p-3"
          onSubmit={(e) => {
            e.preventDefault()
            const found = check?.(value) ?? (value.trim() ? undefined : "Fill this in first.")
            setProblem(found)
            if (!found) run(() => onSubmit(value), () => setValue(""))
          }}
        >
          <div className="flex items-center justify-between gap-2 pb-3 pl-3.5 text-[16px] font-medium tracking-[-0.02em]">
            <Shared id="label">{label}</Shared>
            <button type="button" data-close="" aria-label={`Close ${label}`} onClick={() => setStep("rest")} className="grid size-12 shrink-0 cursor-pointer place-items-center rounded-inner text-ink-muted outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-focus">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
          <label htmlFor={id} className="block px-3.5 pb-1.5 text-[14px] leading-5 text-ink-muted">
            {field}
          </label>
          <input
            id={id}
            data-autofocus=""
            type={type}
            autoComplete={type === "email" ? "email" : undefined}
            value={value}
            placeholder={placeholder}
            aria-invalid={!!problem}
            aria-describedby={note ? `${id}-note` : undefined}
            onChange={(e) => {
              setValue(e.target.value)
              if (problem) setProblem(check?.(e.target.value))
            }}
            className="h-12 w-full rounded-inner bg-sunken px-3.5 text-[16px] tracking-[-0.015em] text-ink outline-none placeholder:text-ink-muted focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-focus aria-invalid:outline-2 aria-invalid:-outline-offset-2 aria-invalid:outline-solid aria-invalid:outline-ink-danger autofill:[-webkit-text-fill-color:currentColor] autofill:[transition:background-color_99999s]"
          />
          {note && (
            <p id={`${id}-note`} role="alert" className="px-3.5 pt-2 text-[14px] leading-5 text-pretty text-ink-danger">
              {note}
            </p>
          )}
          <Button type="submit" className="mt-4 w-full">
            {submitLabel}
          </Button>
        </form>
      )}
      {step === "busy" && <Working label={submitLabel} />}
      {step === "done" && <Done>{doneLabel}</Done>}
    </Surface>
  )
}
