const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

export const EVERY = {
  "Every 5 minutes": 5 * MINUTE,
  Hourly: HOUR,
  Daily: DAY,
  Weekly: 7 * DAY,
}
export type Frequency = keyof typeof EVERY
export const FREQUENCIES = Object.keys(EVERY) as Frequency[]

export type Run = { id: number; ok: boolean; /** Share of the slowest run, 0 to 1. */ length: number }
export type Failure = { title: string; reason: string; log: string[]; /** Shown after a retry fails. Its presence makes the next retry fail. */ again?: string }
export type Job = {
  id: number
  name: string
  frequency: Frequency
  ranAt?: number
  nextAt: number
  paused: boolean
  failure?: Failure
  runs: Run[]
}
export type State = "failed" | "paused" | "healthy" | "waiting"

export const RUNS_SHOWN = 20

let nextId = 1
export const newId = () => nextId++

export const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms))

export const stateOf = (job: Job): State => (job.paused ? "paused" : job.failure ? "failed" : job.ranAt === undefined ? "waiting" : "healthy")

export function recordRun(job: Job, ok: boolean): Job {
  const now = Date.now()
  const typical = job.runs.findLast((r) => r.ok)?.length ?? 0.5
  const run = { id: newId(), ok, length: ok ? Math.min(1, typical * (0.85 + Math.random() * 0.3)) : 1 }
  return { ...job, ranAt: now, nextAt: now + EVERY[job.frequency], runs: [...job.runs, run].slice(-RUNS_SHOWN) }
}

function span(ms: number) {
  if (ms < HOUR) return `${Math.max(1, Math.round(ms / MINUTE))} min`
  if (ms < DAY) return `${Math.round(ms / HOUR)} h`
  const days = Math.round(ms / DAY)
  return `${days} ${days === 1 ? "day" : "days"}`
}
export const ago = (at: number, now: number) => (now - at < MINUTE ? "just now" : `${span(now - at)} ago`)
export const until = (at: number, now: number) => (at <= now ? "due now" : `next in ${span(at - now)}`)

function history(seed: number, base: number, failedAt: number[]): Run[] {
  return Array.from({ length: RUNS_SHOWN }, (_, i) => {
    const wobble = Math.abs(Math.sin(seed * 12.9 + i * 78.2))
    const ok = !failedAt.includes(i)
    return { id: newId(), ok, length: ok ? base * (0.7 + wobble * 0.5) : 1 }
  })
}

function job(name: string, frequency: Frequency, ranAgo: number, runs: Run[], rest: Partial<Job> = {}): Job {
  const ranAt = Date.now() - ranAgo
  return { id: newId(), name, frequency, ranAt, nextAt: ranAt + EVERY[frequency], paused: false, runs, ...rest }
}

/** Made up, so there is something to see. Give the screen your own jobs here. */
export const startingJobs = (): Job[] => [
  job("Nightly backup", "Daily", 9 * HOUR, history(1, 0.6, [19]), {
    failure: {
      title: "Disk full",
      reason: "The backup drive ran out of space at 82%. Last night's data isn't saved. Old backups have been cleared since, so a retry should fit.",
      log: ["dump finished, 41.8 GB", "copying to /mnt/backups", "write error: no space left on device"],
    },
  }),
  job("Sync invoices", "Hourly", 14 * MINUTE, history(2, 0.4, [12, 18, 19]), {
    failure: {
      title: "Timed out",
      reason: "The accounting service didn't answer within 30 seconds. 12 invoices are waiting, and none were lost.",
      log: ["12 invoices to send", "connecting to accounting", "no answer after 30 s, stopped"],
      again: "It timed out again after 30 seconds. The 12 invoices are still safe. The service may be restarting, so give it a moment and retry.",
    },
  }),
  job("Check uptime", "Every 5 minutes", 2 * MINUTE, history(3, 0.25, [])),
  job("Refresh exchange rates", "Hourly", 38 * MINUTE, history(4, 0.35, [6])),
  job("Send daily digest", "Daily", 5 * HOUR, history(5, 0.5, [])),
  job("Import old orders", "Daily", 3 * DAY, history(6, 0.8, [9, 10]), { paused: true }),
  job("Clean up temp files", "Weekly", 4 * DAY, history(7, 0.55, [])),
]
