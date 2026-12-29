"use client"

import { Suspense, useEffect, useState } from "react"
import { QuickForm } from "../one-surface/quick-form"
import { COLUMNS, JobRow } from "./job-row"
import { EVERY, newId, recordRun, RUNS_SHOWN, startingJobs, stateOf, wait, type Frequency, type Job, type State } from "./jobs"
import "./motion.css"

const LEAVE = 260

/** Everything that runs by itself, on one page. What failed is the headline, and each reason grows out of its own row. */
export function ScheduledJobs() {
  return (
    // It reads the clock, so a page that is drawn ahead of time, as in Next.js, leaves this part for the visit.
    <Suspense>
      <Jobs />
    </Suspense>
  )
}

function Jobs() {
  const [jobs, setJobs] = useState(startingJobs)
  const [now, setNow] = useState(Date.now)
  const [added, setAdded] = useState<number[]>([])
  const [leaving, setLeaving] = useState<number[]>([])
  const [news, setNews] = useState("")

  const change = (id: number, next: (job: Job) => Job) => {
    setJobs((all) => all.map((j) => (j.id === id ? next(j) : j)))
    setNow(Date.now())
  }

  useEffect(() => {
    const clock = setInterval(() => {
      const t = Date.now()
      setNow(t)
      setJobs((all) => (all.some((j) => isDue(j, t)) ? all.map((j) => (isDue(j, t) ? recordRun(j, true) : j)) : all))
    }, 10_000)
    return () => clearInterval(clock)
  }, [])

  async function retry(job: Job) {
    await wait(1000)
    const { failure } = job
    if (failure?.again) {
      change(job.id, (j) => ({ ...recordRun(j, false), failure: { ...failure, reason: failure.again!, again: undefined } }))
      throw new Error(failure.title)
    }
    change(job.id, (j) => ({ ...recordRun(j, true), failure: undefined }))
  }

  function togglePause(job: Job) {
    change(job.id, (j) => ({ ...j, paused: !j.paused, nextAt: j.paused ? Date.now() + EVERY[j.frequency] : j.nextAt }))
    setNews(`${job.name} ${job.paused ? "resumed" : "paused"}`)
  }

  function setFrequency(job: Job, frequency: Frequency) {
    change(job.id, (j) => ({ ...j, frequency, nextAt: Date.now() + EVERY[frequency] }))
    setNews(`${job.name} now runs ${frequency.toLowerCase()}`)
  }

  function remove(job: Job) {
    setLeaving((ids) => [...ids, job.id])
    setTimeout(() => setJobs((all) => all.filter((j) => j.id !== job.id)), LEAVE)
  }

  async function add(name: string) {
    await wait(700)
    const id = newId()
    const t = Date.now()
    setNow(t)
    setAdded((ids) => [...ids, id])
    setJobs((all) => [{ id, name: name.trim(), frequency: "Daily", nextAt: t + EVERY.Daily, paused: false, runs: [] }, ...all])
  }

  function checkName(value: string) {
    const name = value.trim()
    if (!name) return "Type a name for the job."
    if (name.length > 40) return "Shorten it to 40 characters or fewer."
    if (jobs.some((j) => j.name.toLowerCase() === name.toLowerCase())) return "Another job has this name. Pick a different one."
  }

  const count = (state: State) => jobs.filter((j) => stateOf(j) === state).length
  const failed = count("failed")
  const headline = !jobs.length ? "No jobs yet" : failed ? `${failed} ${failed === 1 ? "job" : "jobs"} failed` : "All clear"
  const others = (["healthy", "paused", "waiting"] as const).filter((s) => count(s)).map((s) => `${count(s)} ${s}`)

  return (
    <main className="mx-auto min-h-dvh max-w-[1168px] px-4 pt-5 pb-24 font-sans text-on-ground lg:px-6 lg:pt-8">
      <header>
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-[16px] font-medium tracking-[-0.02em]">Scheduled jobs</h1>
          <QuickForm
            label="Add job"
            field="Name. It runs daily until you change it."
            placeholder="Rotate logs"
            submitLabel="Add job"
            doneLabel="Job added"
            align="end"
            quiet
            check={checkName}
            onSubmit={add}
          />
        </div>
        <div role="status" className="pt-10 pb-10 lg:pt-14 lg:pb-14">
          <p key={headline} className={`jobs-swap-in text-[52px] leading-none font-medium tracking-[-0.06em] lg:text-[104px] ${failed ? "text-on-ground-alert" : ""}`}>
            {headline}
          </p>
          <p className="mt-4 text-[16px] tracking-[-0.015em] text-on-ground-muted">{others.join(", ")}</p>
        </div>
      </header>

      {jobs.length > 0 ? (
        <>
          <div aria-hidden="true" className={`hidden pb-3 text-[14px] text-on-ground-muted lg:grid ${COLUMNS}`}>
            <span>Job</span>
            <span>State</span>
            <span>Last {RUNS_SHOWN} runs, by duration</span>
          </div>
          <ul className="border-b border-quiet">
            {jobs.map((job) => (
              <JobRow
                key={job.id}
                job={job}
                now={now}
                motion={leaving.includes(job.id) ? "jobs-row-out" : added.includes(job.id) ? "jobs-row-in" : ""}
                onRetry={() => retry(job)}
                onPause={() => togglePause(job)}
                onFrequency={(f) => setFrequency(job, f)}
                onDelete={() => wait(700)}
                onDeleted={() => remove(job)}
              />
            ))}
          </ul>
        </>
      ) : (
        <p className="text-[16px] text-on-ground-muted">Add a job and its runs will show up here.</p>
      )}
      <p aria-live="polite" className="sr-only">
        {news}
      </p>
    </main>
  )
}

function isDue(job: Job, at: number) {
  return !job.paused && !job.failure && job.nextAt <= at
}
