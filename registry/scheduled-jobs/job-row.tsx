"use client"

import { Button } from "../one-surface/button"
import { JobFailure } from "./job-failure"
import { JobOptions } from "./job-options"
import { ago, RUNS_SHOWN, stateOf, until, type Frequency, type Job, type State } from "./jobs"

export const COLUMNS = "lg:grid-cols-[minmax(0,1fr)_152px_200px_300px] lg:gap-x-8"

const WORDS: Record<State, string> = { failed: "Failed", paused: "Paused", healthy: "Healthy", waiting: "Waiting" }

const PAUSE = "M8 5v14M16 5v14"
const PLAY = "M8 5l11 7-11 7z"
const MARKS: Record<State, string> = { failed: "M6 6l12 12M18 6L6 18", paused: PAUSE, healthy: "M5 12.5l4.5 4.5L19 7.5", waiting: "M12 7v5l3 2" }

function Icon({ path, size = 16, className }: { path: string; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d={path} />
    </svg>
  )
}

function History({ job }: { job: Job }) {
  const failed = job.runs.filter((r) => !r.ok).length
  if (!job.runs.length) return <p className="text-[14px] text-on-ground-muted">No runs yet</p>
  return (
    <div role="img" aria-label={`Last ${job.runs.length} runs, ${failed || "none"} failed`} className="flex h-9 items-end gap-0.5 lg:gap-1">
      {job.runs.map((r, i) => (
        <span
          key={r.id}
          className={`jobs-bar-in w-[3px] rounded-full lg:w-1.5 ${r.ok ? (job.paused ? "bg-on-ground-muted/25" : "bg-on-ground-muted/60") : job.paused ? "bg-on-ground-alert/50" : "bg-on-ground-alert"}`}
          style={{ height: `${r.length * 100}%`, animationDelay: `${i * 12}ms` }}
        />
      ))}
      {Array.from({ length: RUNS_SHOWN - job.runs.length }, (_, i) => (
        <span key={i} className="h-[3px] w-[3px] rounded-full bg-quiet lg:w-1.5" />
      ))}
    </div>
  )
}

type Props = {
  job: Job
  now: number
  motion: string
  onRetry: () => Promise<void>
  onPause: () => void
  onFrequency: (frequency: Frequency) => void
  onDelete: () => Promise<void>
  onDeleted: () => void
}

export function JobRow({ job, now, motion, onRetry, onPause, onFrequency, onDelete, onDeleted }: Props) {
  const state = stateOf(job)
  const timing = `${job.frequency}, ${job.paused ? "no next run" : until(job.nextAt, now)}`
  return (
    <li className={`grid grid-rows-[1fr] border-t border-quiet ${motion}`}>
      <div className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2.5 py-3 lg:gap-y-0 lg:py-2.5 ${COLUMNS}`}>
        <div className="min-w-0">
          <h2 title={job.name} className={`truncate text-[16px] font-medium tracking-[-0.02em] ${job.paused ? "text-on-ground-muted" : ""}`}>
            {job.name}
          </h2>
          <p key={`${job.frequency}${job.paused}`} className="jobs-swap-in truncate text-[14px] text-on-ground-muted tabular-nums">
            {timing}
          </p>
        </div>
        <div className="flex flex-col items-end text-[14px] lg:items-start">
          <p key={state} className={`jobs-swap-in flex items-center gap-1.5 text-[16px] font-medium tracking-[-0.02em] ${state === "failed" ? "text-on-ground-alert" : "text-on-ground-muted"}`}>
            <Icon path={MARKS[state]} className={state === "healthy" ? "text-on-ground-done" : undefined} />
            {WORDS[state]}
          </p>
          <p className="whitespace-nowrap text-on-ground-muted tabular-nums">{job.ranAt === undefined ? "Never ran" : `Ran ${ago(job.ranAt, now)}`}</p>
        </div>
        <History job={job} />
        <div className="flex justify-end gap-1.5 lg:gap-2">
          <JobFailure job={job} onRetry={onRetry} />
          <Button
            look="quiet"
            aria-label={`${job.paused ? "Resume" : "Pause"} ${job.name}`}
            className="h-12! gap-2 rounded-surface! px-4! lg:w-28 lg:px-0!"
            onClick={onPause}
          >
            <Icon path={job.paused ? PLAY : PAUSE} />
            <span className="max-lg:hidden">{job.paused ? "Resume" : "Pause"}</span>
          </Button>
          <JobOptions job={job} onFrequency={onFrequency} onDelete={onDelete} onDeleted={onDeleted} />
        </div>
      </div>
    </li>
  )
}
