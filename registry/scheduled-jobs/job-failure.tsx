"use client"

import { Button, Done, Trigger, Working } from "../one-surface/button"
import { Shared, Surface } from "../one-surface/surface"
import { useTask } from "../one-surface/use-task"
import type { Job } from "./jobs"

export function JobFailure({ job, onRetry }: { job: Job; onRetry: () => Promise<void> }) {
  const { step, setStep, run } = useTask()
  const { failure, name, paused } = job
  const reading = step === "open" || step === "failed"
  if (!failure && step === "rest") return null

  return (
    <div className={step === "done" ? "jobs-leave-soon" : undefined}>
      <Surface
        view={step === "failed" ? "open" : step}
        label={`Why ${name} failed`}
        align="end"
        quiet={paused}
        tone={step === "done" ? "done" : step === "rest" && !paused ? "alert" : "surface"}
        onDismiss={reading ? () => setStep("rest") : undefined}
      >
        {step === "rest" && failure && (
          <Trigger aria-haspopup="dialog" aria-label={`${failure.title}. See why ${name} failed`} onClick={() => setStep("open")}>
            <Shared id="title">{failure.title}</Shared>
          </Trigger>
        )}
        {reading && failure && (
          <div className="w-111 max-w-full p-3">
            <div className="px-4 pt-4 pb-5">
              <p className="truncate text-[16px] font-medium tracking-[-0.02em]">{name}</p>
              <Shared id="title" className="mt-3 text-[64px] leading-none font-medium tracking-[-0.055em]">
                {failure.title}
              </Shared>
              <p className="mt-4 text-[16px] leading-[1.4] tracking-[-0.015em] text-ink-muted" role={step === "failed" ? "alert" : undefined}>
                {failure.reason}
              </p>
            </div>
            <ol aria-label="End of the log" className="mb-2 rounded-inner bg-sunken px-4 py-3 font-mono text-[14px] leading-[1.6]">
              {failure.log.map((line, i) => (
                <li key={line} className={i === failure.log.length - 1 ? "font-medium text-ink-danger" : "text-ink-muted"}>
                  {line}
                </li>
              ))}
            </ol>
            <div className="flex gap-2">
              <Button look="soft" onClick={() => setStep("rest")}>
                Close
              </Button>
              <Button data-autofocus="" className="flex-1" onClick={() => run(onRetry)}>
                Retry job
              </Button>
            </div>
          </div>
        )}
        {step === "busy" && <Working label={`Retrying ${name}`} />}
        {step === "done" && <Done>Retry worked</Done>}
      </Surface>
    </div>
  )
}
