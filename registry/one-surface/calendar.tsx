"use client"

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react"
import { Button } from "./button"
import { isStill } from "./motion"
import { Shared } from "./surface"

export type CalendarOptions = {
  /** First and last day that can be picked, as "2026-12-29". */
  min?: string
  max?: string
  /** Return true for days that can't be picked, such as weekends. */
  isOff?: (day: string) => boolean
  locale?: string
  /** 1 is Monday, 0 is Sunday. */
  weekStart?: 0 | 1
  /** The day that gets the dot, when the person's own clock isn't the right one. */
  today?: string
}

type Props = CalendarOptions & {
  /** The picked day, or the first and last day of a range. */
  start?: string
  end?: string
  onPick: (day: string) => void
  /** Called with the day under the pointer or keyboard focus. */
  onPoint?: (day: string) => void
  children?: ReactNode
}

const DAY = 86400000
export const readDay = (iso: string) => new Date(`${iso}T00:00:00Z`)
const write = (d: Date) => d.toISOString().slice(0, 10)
export const addDays = (iso: string, n: number) => write(new Date(readDay(iso).getTime() + n * DAY))
export const addMonths = (iso: string, n: number) => {
  const d = readDay(iso)
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n + 1, 0))
  last.setUTCDate(Math.min(d.getUTCDate(), last.getUTCDate()))
  return write(last)
}
export const today = () => {
  const d = new Date()
  return write(new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())))
}
export const monthOf = (iso: string) => iso.slice(0, 7)

export const daysBetween = (a: string, b: string) => Math.round((readDay(b).getTime() - readDay(a).getTime()) / DAY) + 1
export const dayFormat = (locale: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" })

/** One month of days. Goes inside a surface. */
export function Calendar({ start, end = start, onPick, onPoint, min, max, isOff, locale = "en-US", weekStart = 1, today: now = today(), children }: Props) {
  const clamp = (day: string) => (min && day < min ? min : max && day > max ? max : day)
  const [cursor, setCursor] = useState(() => clamp(start || now))
  const [from, setFrom] = useState(0)
  const grid = useRef<HTMLDivElement>(null)
  const byKey = useRef(false)

  const text = (iso: string, options: Intl.DateTimeFormatOptions) => dayFormat(locale, options).format(readDay(iso))
  const inRange = (day: string) => clamp(day) === day
  const column = (day: string) => (readDay(day).getUTCDay() - weekStart + 7) % 7

  const month = monthOf(cursor)
  const first = `${month}-01`
  const days = Array.from({ length: Number(addDays(addMonths(first, 1), -1).slice(8)) }, (_, i) => addDays(first, i))
  const title = { month: "long", year: "numeric" } as const

  const go = (to: string) => {
    const next = clamp(to)
    setFrom(Math.sign(monthOf(next).localeCompare(month)))
    setCursor(next)
  }

  useLayoutEffect(() => {
    if (!from || isStill()) return
    grid.current?.animate([{ transform: `translateX(${from * 28}px)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 240, easing: "cubic-bezier(.22,1,.36,1)" })
  }, [month])

  useEffect(() => {
    if (byKey.current) grid.current?.querySelector<HTMLElement>(`[data-day="${cursor}"]`)?.focus()
    byKey.current = false
  }, [cursor])

  const onKeyDown = (e: KeyboardEvent) => {
    const to = {
      ArrowLeft: () => addDays(cursor, -1),
      ArrowRight: () => addDays(cursor, 1),
      ArrowUp: () => addDays(cursor, -7),
      ArrowDown: () => addDays(cursor, 7),
      Home: () => addDays(cursor, -column(cursor)),
      End: () => addDays(cursor, 6 - column(cursor)),
      PageUp: () => addMonths(cursor, e.shiftKey ? -12 : -1),
      PageDown: () => addMonths(cursor, e.shiftKey ? 12 : 1),
    }[e.key]
    if (!to) return
    e.preventDefault()
    byKey.current = true
    go(to())
  }

  const turn = (by: 1 | -1) => (
    <Button
      look="plain"
      icon
      aria-label={by > 0 ? "Next month" : "Previous month"}
      className="aria-disabled:cursor-not-allowed aria-disabled:opacity-40"
      aria-disabled={by > 0 ? !!max && monthOf(max) <= month : !!min && monthOf(min) >= month}
      onClick={() => go(addMonths(cursor, by))}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={by > 0 ? "M9 5l7 7-7 7" : "M15 5l-7 7 7 7"} />
      </svg>
    </Button>
  )

  return (
    <div className="w-83 max-w-full min-w-full p-3">
      <div className="flex items-center">
        <span aria-live="polite" className="flex-1 px-3.5 text-[16px] leading-6 font-medium tracking-[-0.02em]">
          <DateParts parts={dayFormat(locale, title).formatToParts(readDay(first))} />
        </span>
        {turn(-1)}
        {turn(1)}
      </div>
      <div aria-hidden="true" className="grid grid-cols-7 py-1 text-center text-[14px] leading-7 text-ink-muted">
        {Array.from({ length: 7 }, (_, i) => (
          <span key={i}>{text(addDays("2024-01-01", i + weekStart - 1), { weekday: "short" })}</span>
        ))}
      </div>
      <div ref={grid} role="group" aria-label={text(first, title)} className="grid grid-cols-7" onKeyDown={onKeyDown}>
        {days.map((day, i) => {
          const off = !inRange(day) || !!isOff?.(day)
          const picked = day === start || day === end
          const between = !!start && !!end && start !== end && day >= start && day <= end
          const [leftEdge, rightEdge] = [column(day) === 0 || i === 0, column(day) === 6 || i === days.length - 1]
          return (
            <button
              key={day}
              type="button"
              data-day={day}
              data-autofocus={day === cursor ? "" : undefined}
              tabIndex={day === cursor ? 0 : -1}
              aria-label={text(day, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
              aria-pressed={picked || between}
              aria-current={day === now ? "date" : undefined}
              aria-disabled={off || undefined}
              style={i ? undefined : { gridColumnStart: column(first) + 1 }}
              onPointerEnter={() => onPoint?.(day)}
              onFocus={() => onPoint?.(day)}
              onClick={() => {
                if (off) return
                setCursor(day)
                onPick(day)
              }}
              className={`relative isolate flex h-11 cursor-pointer items-center justify-center rounded-inner text-[16px] leading-6 tracking-[-0.015em] tabular-nums transition-colors duration-150 outline-none focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-solid focus-visible:outline-focus motion-reduce:transition-none ${picked ? "font-medium text-surface" : off ? "text-ink-muted" : between ? "" : "hover:bg-sunken"} ${off ? "cursor-not-allowed!" : ""} ${off && inRange(day) ? "line-through" : ""}`}
            >
              {between && (
                <span
                  className={`absolute inset-y-0.5 -z-20 bg-sunken ${day === start ? "left-1/2" : "left-0"} ${day === end ? "right-1/2" : "right-0"} ${leftEdge ? "rounded-l-inner" : ""} ${rightEdge ? "rounded-r-inner" : ""}`}
                />
              )}
              {picked && <span className="absolute inset-0 -z-10 rounded-inner bg-ink" />}
              <Shared id={day}>{Number(day.slice(8))}</Shared>
              {day === now && <span className="absolute bottom-1.5 left-1/2 size-1 -translate-x-1/2 rounded-full bg-current" />}
            </button>
          )
        })}
      </div>
      {children}
    </div>
  )
}

/** Servers write some dates with thin spaces, and browsers do not. */
export const plainSpaces = (text: string) => text.replace(/[\u2009\u202f]/g, " ")

/** A written date whose parts can travel. Pass the days it contains, in order. */
export function DateParts({ parts, days = [] }: { parts: Intl.DateTimeFormatPart[]; days?: string[] }) {
  let at = 0
  return parts.map((p, i) => {
    const id = p.type === "day" ? days[at++] : p.type === "month" || p.type === "year" ? p.type : undefined
    return id && (days.length < 2 || p.type === "day") ? (
      <Shared key={i} id={id}>
        {p.value}
      </Shared>
    ) : (
      <span key={i} className="whitespace-pre">
        {plainSpaces(p.value)}
      </span>
    )
  })
}
