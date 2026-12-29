"use client"

import { useState } from "react"
import { Calendar, DateParts, dayFormat, readDay, type CalendarOptions } from "./calendar"
import type { FieldProps } from "./field"
import { PickerField } from "./picker-field"

type Props = FieldProps &
  CalendarOptions & {
    /** A day as "2026-12-29". */
    value?: string
    onChange: (value: string) => void
    placeholder?: string
    disabled?: boolean
  }

/** The field becomes a calendar. The month, day, and year each travel to their place in it. */
export function DatePicker({ label, hint, error, value, onChange, placeholder = "Choose a day", disabled, locale = "en-US", ...options }: Props) {
  const [open, setOpen] = useState(false)
  const format = dayFormat(locale, { dateStyle: "long" })

  return (
    <PickerField
      label={label}
      hint={hint}
      error={error}
      disabled={disabled}
      open={open}
      onOpen={() => setOpen(true)}
      onClose={() => setOpen(false)}
      popup="dialog"
      icon="calendar"
      placeholder={placeholder}
      valueText={value && format.format(readDay(value))}
      face={
        value && (
          <span className="tabular-nums">
            <DateParts parts={format.formatToParts(readDay(value))} days={[value]} />
          </span>
        )
      }
    >
      <Calendar
        {...options}
        locale={locale}
        start={value}
        onPick={(day) => {
          onChange(day)
          setOpen(false)
        }}
      />
    </PickerField>
  )
}
