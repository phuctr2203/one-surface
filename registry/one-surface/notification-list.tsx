"use client"

import { Suspense, useRef, useState, useSyncExternalStore } from "react"
import { Button } from "./button"
import { EmptyState } from "./empty-state"
import { useKeepFocus } from "./keep-focus"
import { StatusLabel } from "./status-label"
import { TextMorph } from "./text-morph"
import { told } from "./told"

/** Pixels the wave runs down in one second. */
const SPEED = 900

export type NoticeAction = {
  label: string
  /** What the row says once it worked: "You joined the Lisbon office". */
  doneLabel: string
  /** Throw when it fails. */
  onSelect: () => Promise<unknown>
}

export type Notice = {
  id: string
  /** The person, company, or thing it is about. */
  from: string
  /** What happened, going on from the name: "paid invoice 4817". */
  text: string
  at: Date
  unread?: boolean
  /** Use alert when someone has to do something about it. */
  tone?: "alert"
  /** One or two things to do about it, right in the row. */
  actions?: NoticeAction[]
}

type Props = {
  /** Newest first. */
  notices: Notice[]
  /** Called with everything that was just read. */
  onRead: (ids: string[]) => void
  onOpen?: (id: string) => void
  /** What to say when there is nothing at all. */
  empty?: string
  /** The day to count from. Leave it out to use today. */
  now?: Date
}

const never = () => () => {}
const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
const dayOf = (at: Date, now: Date) => {
  const ago = Math.round((midnight(now) - midnight(at)) / 86400000)
  if (ago <= 0) return "Today"
  if (ago === 1) return "Yesterday"
  return at.toLocaleDateString("en-US", ago < 7 ? { weekday: "long" } : { month: "short", day: "numeric" })
}

function Actions({ actions, onDone }: { actions: NoticeAction[]; onDone: () => void }) {
  const [at, setAt] = useState(0)
  const [step, setStep] = useState<"rest" | "busy" | "done" | "failed">("rest")
  const place = useRef<HTMLDivElement>(null)

  const run = async (i: number) => {
    setAt(i)
    setStep("busy")
    try {
      await actions[i].onSelect()
    } catch {
      return setStep("failed")
    }
    place.current?.focus({ preventScroll: true })
    setStep("done")
    onDone()
  }

  return (
    <div ref={place} tabIndex={-1} className="flex min-h-12 flex-wrap items-center gap-x-4 gap-y-2 outline-none">
      {step === "done" ? (
        <span ref={told}>
          <StatusLabel state="done">{actions[at].doneLabel}</StatusLabel>
        </span>
      ) : (
        <>
          <span className="flex gap-1.5">
            {actions.map((a, i) => (
              <Button key={a.label} look="quiet" busy={step === "busy" && at === i} disabled={step === "busy" && at !== i} onClick={() => run(i)}>
                {step === "failed" && at === i ? "Try again" : a.label}
              </Button>
            ))}
          </span>
          {step === "failed" && (
            <span role="alert" className="text-[16px] leading-6 tracking-[-0.015em] text-on-ground-alert">
              That didn't work. Nothing was changed.
            </span>
          )}
        </>
      )}
    </div>
  )
}

/** What happened, day by day. New things are bright, and reading them all is one wave of quiet that runs down the list. */
export function NotificationList({ ...props }: Props) {
  return (
    // Without a day to count from it reads the clock, so a page that is drawn ahead of time, as in Next.js, leaves this part for the visit.
    <Suspense fallback={<div className="min-h-120" />}>
      <Days {...props} />
    </Suspense>
  )
}

function Days({ notices, onRead, onOpen, empty = "When someone pays, writes, or invites you, it shows up here.", now = new Date() }: Props) {
  const root = useRef<HTMLDivElement>(null)
  useKeepFocus(root)
  /* A server may be in another time zone, so days and hours wait for the browser. */
  const ready = useSyncExternalStore(never, () => true, () => false)
  const [wave, setWave] = useState<Record<string, { delay: number; time: number }>>({})
  const fresh = notices.filter((n) => n.unread)
  const days = [...new Set(notices.map((n) => dayOf(n.at, now)))]

  if (!notices.length)
    return (
      <EmptyState small title="Nothing has happened yet">
        {empty}
      </EmptyState>
    )

  if (!ready) return <div className="min-h-120" />

  const readAll = () => {
    const rows = [...root.current!.querySelectorAll<HTMLElement>("[data-new]")]
    const top = rows[0]?.getBoundingClientRect().top ?? 0
    setWave(
      Object.fromEntries(
        rows.map((r) => {
          const box = r.getBoundingClientRect()
          return [r.dataset.new, { delay: ((box.top - top) / SPEED) * 1000, time: (box.height / SPEED) * 1000 }]
        }),
      ),
    )
    onRead(fresh.map((n) => n.id))
  }

  const face = (n: Notice, bright: boolean) => (
    <span className="flex items-start gap-3">
      <span className={`mt-2 size-2.5 shrink-0 rounded-full ${bright ? (n.tone ? "bg-on-ground-alert" : "bg-on-ground") : ""}`} />
      <span className="min-w-0 flex-1 text-pretty wrap-anywhere">
        <span className="font-medium tracking-[-0.02em]">{n.from}</span> {n.text}
      </span>
      <span className="shrink-0 text-[14px] leading-6 tracking-[-0.01em] tabular-nums">{n.at.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</span>
    </span>
  )

  return (
    <div ref={root} className="@container w-full">
      <div className="flex min-h-12 flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h2 className="text-[28px] leading-9 font-medium tracking-[-0.045em]">
          <TextMorph>{fresh.length ? `${fresh.length} new` : "Nothing new"}</TextMorph>
        </h2>
        <Button look="quiet" disabled={!fresh.length} onClick={readAll}>
          Mark all as read
        </Button>
      </div>
      {days.map((day) => (
        <section key={day} aria-label={day} className="grid gap-x-8 pt-8 @2xl:grid-cols-[120px_minmax(0,1fr)]">
          <h3 className="pb-3 text-[16px] leading-6 font-medium tracking-[-0.02em] @2xl:pt-5">{day}</h3>
          <ul>
            {notices
              .filter((n) => dayOf(n.at, now) === day)
              .map((n) => {
                const { delay, time } = wave[n.id] ?? { delay: 0, time: 220 }
                const row = (
                  <span className="relative block">
                    {n.unread && <span className="sr-only">New: </span>}
                    {face(n, false)}
                    <span aria-hidden="true" className="absolute inset-0 text-on-ground transition-[clip-path] ease-linear motion-reduce:transition-none" style={{ clipPath: n.unread ? "inset(0 0 0 -4px)" : "inset(100% 0 0 -4px)", transitionDuration: `${time}ms`, transitionDelay: n.unread ? "0ms" : `${delay}ms` }}>
                      {face(n, true)}
                    </span>
                  </span>
                )
                const look = "block w-full py-2.5 text-left text-[16px] leading-6 tracking-[-0.015em] text-on-ground-muted"
                return (
                  <li key={n.id} data-new={n.unread ? n.id : undefined} className="border-t border-on-ground/12 py-2.5">
                    {onOpen ? (
                      <button
                        type="button"
                        onClick={() => {
                          if (n.unread) onRead([n.id])
                          onOpen(n.id)
                        }}
                        className={`${look} cursor-pointer rounded-lg outline-none hover:underline hover:underline-offset-4 focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-focus`}
                      >
                        {row}
                      </button>
                    ) : (
                      <div className={look}>{row}</div>
                    )}
                    {n.actions && (
                      <div className="pb-2.5 pl-5.5">
                        <Actions actions={n.actions} onDone={() => onRead([n.id])} />
                      </div>
                    )}
                  </li>
                )
              })}
          </ul>
        </section>
      ))}
    </div>
  )
}
