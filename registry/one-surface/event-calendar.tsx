"use client"

import { Suspense, useLayoutEffect, useRef, useState } from "react"
import { Button } from "./button"
import { addDays, addMonths, dayFormat, monthOf, readDay, today } from "./calendar"
import { useKeepFocus } from "./keep-focus"
import { isStill } from "./motion"
import { Shared, Surface } from "./surface"

export type CalendarEvent = {
  id: string
  /** As "2026-12-29". */
  day: string
  title: string
  /** As it should read: "14:00". Leave out for the whole day. */
  time?: string
}

type Props = {
  events: CalendarEvent[]
  /** Makes each event in an open day pressable. */
  onOpen?: (event: CalendarEvent) => void
  /** The month shown first, as any day in it. */
  start?: string
  locale?: string
  /** 1 is Monday, 0 is Sunday. */
  weekStart?: 0 | 1
}

/** A month with events on it. A day with events grows into its own list. */
export function EventCalendar({ ...props }: Props) {
  return (
    // It marks today, so a page that is drawn ahead of time, as in Next.js, leaves this part for the visit.
    <Suspense>
      <Month {...props} />
    </Suspense>
  )
}

function Month({ events, onOpen, start = today(), locale = "en-US", weekStart = 1 }: Props) {
  const box = useRef<HTMLDivElement>(null)
  useKeepFocus(box)
  const [first, setFirst] = useState(`${monthOf(start)}-01`)
  const [open, setOpen] = useState<string>()
  const [from, setFrom] = useState(0)
  const grid = useRef<HTMLUListElement>(null)

  const text = (iso: string, options: Intl.DateTimeFormatOptions) => dayFormat(locale, options).format(readDay(iso))
  const now = today()
  const lead = (readDay(first).getUTCDay() - weekStart + 7) % 7
  const days = Array.from({ length: Number(addDays(addMonths(first, 1), -1).slice(8)) }, (_, i) => addDays(first, i))

  const go = (to: string) => {
    const next = `${monthOf(to)}-01`
    setFrom(Math.sign(next.localeCompare(first)))
    setFirst(next)
  }

  useLayoutEffect(() => {
    if (!from || isStill()) return
    grid.current?.animate([{ transform: `translateX(${from * 28}px)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 260, easing: "cubic-bezier(.22,1,.36,1)" })
  }, [first])

  const turn = (by: 1 | -1) => (
    <Button look="quiet" icon aria-label={by > 0 ? "Next month" : "Previous month"} onClick={() => go(addMonths(first, by))}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={by > 0 ? "M9 5l7 7-7 7" : "M15 5l-7 7 7 7"} />
      </svg>
    </Button>
  )

  return (
    <div ref={box} className="@container w-full min-w-0">
      <div className="flex items-center gap-1.5">
        <h2 aria-live="polite" className="min-w-0 flex-1 text-[28px] leading-9 font-medium tracking-[-0.04em]">
          {text(first, { month: "long" })} <span className="text-on-ground-muted">{first.slice(0, 4)}</span>
        </h2>
        {monthOf(first) !== monthOf(now) && (
          <Button look="quiet" onClick={() => go(now)}>
            Today
          </Button>
        )}
        {turn(-1)}
        {turn(1)}
      </div>
      <div aria-hidden="true" className="mt-5 grid grid-cols-7 gap-1 pb-2 text-[14px] leading-5 text-on-ground-muted @max-2xl:text-center @2xl:gap-1.5">
        {Array.from({ length: 7 }, (_, i) => (
          <span key={i} className="@2xl:pl-3">{text(addDays("2024-01-01", i + weekStart - 1), { weekday: "short" })}</span>
        ))}
      </div>
      <ul ref={grid} aria-label={text(first, { month: "long", year: "numeric" })} className="grid grid-cols-7 gap-1 @2xl:gap-1.5">
        {days.map((day, i) => {
          const list = events.filter((e) => e.day === day).sort((a, b) => (a.time ?? "").localeCompare(b.time ?? ""))
          const full = text(day, { weekday: "long", day: "numeric", month: "long" })
          const column = (lead + i) % 7
          const number = (
            <span className={`text-[16px] leading-6 tracking-[-0.015em] tabular-nums ${day === now ? "-mx-2 min-w-8 rounded-full bg-on-ground px-2 text-center font-medium text-ground" : list.length ? "font-medium" : "text-on-ground-muted"}`}>
              <Shared id="day">{Number(day.slice(8))}</Shared>
            </span>
          )
          const cell = "flex h-14 w-full flex-col items-center gap-1.5 pt-2 text-left @2xl:h-26 @2xl:items-start @2xl:gap-1 @2xl:px-3 @2xl:pt-2.5"
          return (
            <li key={day} aria-current={day === now ? "date" : undefined} style={i ? undefined : { gridColumnStart: lead + 1 }} className="min-w-0">
              {list.length ? (
                <Surface block quiet label={full} view={open === day ? "open" : "rest"} align={column > 3 ? "end" : column === 3 ? "center" : "start"} onDismiss={() => setOpen(undefined)}>
                  {open === day ? (
                    <div className="w-79 max-w-full p-3">
                      <div className="flex items-start justify-between pt-1.5 pl-3.5">
                        <div>
                          <p className="text-[52px] leading-none font-medium tracking-[-0.06em]">
                            <Shared id="day">{Number(day.slice(8))}</Shared>
                          </p>
                          <p className="mt-1.5 text-[16px] leading-6 tracking-[-0.015em] text-ink-muted">{text(day, { weekday: "long" })}</p>
                        </div>
                        <Button look="plain" icon aria-label="Close" className="-mt-1.5" onClick={() => setOpen(undefined)}>
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" aria-hidden="true">
                            <path d="M6 6l12 12M18 6L6 18" />
                          </svg>
                        </Button>
                      </div>
                      <ul className="relative mt-4 max-h-79 overflow-y-auto">
                        {list.map((e, i) => {
                          const inside = (
                            <>
                              <Shared id={e.id} className="min-w-0 font-medium whitespace-normal! wrap-anywhere">
                                {e.title}
                              </Shared>
                              <span className="shrink-0 text-[14px] leading-6 text-ink-muted tabular-nums">{e.time ?? "All day"}</span>
                            </>
                          )
                          const row = "flex min-h-11 w-full items-start justify-between gap-4 px-3.5 py-2.5 text-left text-[16px] leading-6 tracking-[-0.02em]"
                          return (
                            <li key={e.id}>
                              {onOpen ? (
                                <button
                                  type="button"
                                  data-autofocus={i ? undefined : ""}
                                  onClick={() => onOpen(e)}
                                  className={`${row} cursor-pointer rounded-inner transition-colors duration-150 outline-none hover:bg-sunken focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus`}
                                >
                                  {inside}
                                </button>
                              ) : (
                                <div className={row}>{inside}</div>
                              )}
                            </li>
                          )
                        })}
                      </ul>
                    </div>
                  ) : (
                    <button
                      type="button"
                      aria-haspopup="dialog"
                      aria-expanded={false}
                      aria-label={`${full}, ${list.length} ${list.length === 1 ? "event" : "events"}`}
                      onClick={() => setOpen(day)}
                      className={`${cell} cursor-pointer rounded-surface transition-colors duration-150 outline-none hover:bg-on-ground/6 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus`}
                    >
                      {number}
                      <span className="flex gap-1 @2xl:hidden">
                        {list.slice(0, 3).map((e) => (
                          <span key={e.id} className="size-1.5 rounded-full bg-on-ground-muted" />
                        ))}
                      </span>
                      <span className="hidden w-full text-[14px] leading-5 tracking-[-0.01em] @2xl:block">
                        <span className="block truncate">
                          <Shared id={list[0].id} className="inline!">
                            {list[0].title}
                          </Shared>
                        </span>
                        {list.length > 1 && <span className="block truncate text-on-ground-muted">{list.length === 2 ? list[1].title : `${list.length - 1} more`}</span>}
                      </span>
                    </button>
                  )}
                </Surface>
              ) : (
                <div className={cell}>{number}</div>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
