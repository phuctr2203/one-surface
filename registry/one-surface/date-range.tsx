"use client"

import { useState } from "react"
import { Calendar, DateParts, dayFormat, daysBetween, plainSpaces, readDay, type CalendarOptions } from "./calendar"
import type { FieldProps } from "./field"
import { PickerField } from "./picker-field"

export type Range = { start: string; end: string }

type Props = FieldProps &
  CalendarOptions & {
    /** Days as "2026-12-29". Both ends are included. */
    value?: Range
    onChange: (value: Range) => void
    placeholder?: string
    disabled?: boolean
  }

const order = (a: string, b: string): Range => (a < b ? { start: a, end: b } : { start: b, end: a })

/** Pick the first day, then the last. The days between fill in as you point. */
export function DateRange({ label, hint, error, value: given, onChange, placeholder = "Choose dates", disabled, locale = "en-US", ...options }: Props) {
  const [open, setOpen] = useState(false)
  const [first, setFirst] = useState<string>()
  const [point, setPoint] = useState<string>()
  // A form often starts with two empty texts instead of nothing.
  const value = given?.start && given.end ? given : undefined
  const format = dayFormat(locale, { month: "short", day: "numeric", year: "numeric" })
  const write = (r: Range) => plainSpaces(format.formatRange(readDay(r.start), readDay(r.end)))
  const shown = first ? order(first, point ?? first) : value
  const count = shown ? daysBetween(shown.start, shown.end) : 0

  return (
    <PickerField
      label={label}
      hint={hint}
      error={error}
      disabled={disabled}
      open={open}
      onOpen={() => {
        setFirst(undefined)
        setPoint(undefined)
        setOpen(true)
      }}
      onClose={() => setOpen(false)}
      popup="dialog"
      icon="calendar"
      placeholder={placeholder}
      valueText={value && write(value)}
      face={
        value && (
          <span className="tabular-nums">
            <DateParts parts={format.formatRangeToParts(readDay(value.start), readDay(value.end))} days={[value.start, value.end]} />
          </span>
        )
      }
    >
      <Calendar
        {...options}
        locale={locale}
        start={shown?.start}
        end={shown?.end}
        onPoint={setPoint}
        onPick={(day) => {
          if (!first) return setFirst(day)
          onChange(order(first, day))
          setOpen(false)
        }}
      >
        <p className="flex justify-between gap-4 px-3.5 pt-3 pb-2 text-[14px] leading-5 tracking-[-0.01em] text-ink-muted">
          <span role="status">{first ? "Now pick the last day." : "Pick the first day."}</span>
          {shown && (
            <span className="tabular-nums">
              {count} {count === 1 ? "day" : "days"}
            </span>
          )}
        </p>
      </Calendar>
    </PickerField>
  )
}
