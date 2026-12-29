"use client"

import { useState } from "react"
import { arrowKeys, Button, Done, Row, Trigger, Working } from "../one-surface/button"
import { Shared, Surface } from "../one-surface/surface"
import { useTask } from "../one-surface/use-task"
import { FREQUENCIES, type Frequency, type Job } from "./jobs"

type Props = { job: Job; onFrequency: (frequency: Frequency) => void; onDelete: () => Promise<void>; onDeleted: () => void }

const HEADER =
  "flex h-11 w-full cursor-pointer items-center justify-between gap-4 rounded-inner px-3.5 text-[16px] font-medium tracking-[-0.02em] text-ink-muted outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus"

function Dots() {
  return (
    <Shared id="dots">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" className="block" aria-hidden="true">
        <circle cx="5" cy="12" r="2" />
        <circle cx="12" cy="12" r="2" />
        <circle cx="19" cy="12" r="2" />
      </svg>
    </Shared>
  )
}

export function JobOptions({ job, onFrequency, onDelete, onDeleted }: Props) {
  const { step, setStep, run } = useTask(1200)
  const [page, setPage] = useState<"menu" | "schedule" | "delete">("menu")
  const view = step === "open" ? page : step
  const close = () => setStep("rest")

  return (
    <Surface view={view} label={`Options for ${job.name}`} align="end" quiet tone={step === "done" ? "done" : "surface"} onDismiss={step === "open" ? close : undefined}>
      {view === "rest" && (
        <Trigger
          aria-haspopup="dialog"
          aria-label={`Options for ${job.name}`}
          className="px-3.5!"
          onClick={() => {
            setPage("menu")
            setStep("open")
          }}
        >
          <Dots />
        </Trigger>
      )}
      {view === "menu" && (
        <div className="w-83 max-w-full p-3" onKeyDown={arrowKeys}>
          <button type="button" data-close="" aria-label={`Close options for ${job.name}`} onClick={close} className={HEADER}>
            <span className="truncate">{job.name}</span>
            <Dots />
          </button>
          <Row data-autofocus="" onClick={() => setPage("schedule")}>
            <Shared id="schedule">Change schedule</Shared>
            <Shared id={job.frequency} className="text-[14px] font-normal text-ink-muted">
              {job.frequency}
            </Shared>
          </Row>
          <Row className="text-ink-danger" onClick={() => setPage("delete")}>
            <Shared id="delete">Delete job</Shared>
          </Row>
        </div>
      )}
      {view === "schedule" && (
        <div className="w-83 max-w-full p-3">
          <button type="button" aria-label="Back to options" onClick={() => setPage("menu")} className={HEADER}>
            <Shared id="schedule">Change schedule</Shared>
            <span className="text-[14px] font-normal">Back</span>
          </button>
          <div role="listbox" aria-label={`Schedule for ${job.name}`} onKeyDown={arrowKeys}>
            {FREQUENCIES.map((f) => (
              <Row
                key={f}
                role="option"
                aria-selected={f === job.frequency}
                data-autofocus={f === job.frequency ? "" : undefined}
                className="aria-selected:bg-sunken"
                onClick={() => {
                  if (f !== job.frequency) onFrequency(f)
                  close()
                }}
              >
                <Shared id={f}>{f}</Shared>
              </Row>
            ))}
          </div>
        </div>
      )}
      {view === "delete" && (
        <div className="w-83 max-w-full p-3">
          <div className="px-4 pt-4 pb-6">
            <p className="text-[28px] leading-[1.1] font-medium tracking-[-0.04em] wrap-anywhere">{job.name}</p>
            <p className="mt-3 text-[16px] leading-[1.4] tracking-[-0.015em] text-ink-muted">This stops every future run and erases its history. You can't undo it.</p>
          </div>
          <div className="flex gap-2">
            <Button look="soft" data-autofocus="" onClick={close}>
              Cancel
            </Button>
            <Button look="danger" className="flex-1" onClick={() => run(onDelete, onDeleted)}>
              <Shared id="delete">Delete job</Shared>
            </Button>
          </div>
        </div>
      )}
      {view === "busy" && <Working label={`Deleting ${job.name}`} />}
      {view === "done" && <Done>Job deleted</Done>}
    </Surface>
  )
}
