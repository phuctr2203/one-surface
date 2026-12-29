"use client"

import { useId, useState, type TextareaHTMLAttributes } from "react"
import { Field, FIELD, INPUT, noteId, type FieldProps } from "./field"

type Props = FieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>

/** Grows with its text. With maxLength, it counts down once space runs low. */
export function TextArea({ label, hint, error, id, rows = 3, className = "", onChange, ...props }: Props) {
  const auto = useId()
  const own = id ?? auto
  const [typed, setTyped] = useState(String(props.defaultValue ?? "").length)
  const length = props.value === undefined ? typed : String(props.value).length
  const left = props.maxLength === undefined ? Infinity : props.maxLength - length
  const low = left <= Math.max(20, (props.maxLength ?? 0) * 0.1)
  const count = left === 0 ? "No characters left." : `${left} ${left === 1 ? "character" : "characters"} left.`

  return (
    <Field id={own} label={label} hint={low ? count : hint} error={error} off={props.disabled}>
      <div
        className={`flex cursor-text rounded-surface py-4 pr-2 ${FIELD} ${className}`}
        onPointerDown={(e) => {
          if (e.target instanceof HTMLTextAreaElement) return
          e.preventDefault()
          document.getElementById(own)?.focus()
        }}
      >
        <textarea
          id={own}
          rows={rows}
          aria-invalid={!!error}
          aria-describedby={noteId(own, { hint: low ? count : hint, error })}
          onChange={(e) => {
            setTyped(e.target.value.length)
            onChange?.(e)
          }}
          className={`max-h-72 resize-none pr-3 pl-5 field-sizing-content [scrollbar-color:var(--on-ground-muted)_transparent] [scrollbar-width:thin] group-focus-within/field:[scrollbar-color:var(--ink-muted)_transparent] ${INPUT}`}
          style={{ minHeight: rows * 24 }}
          {...props}
        />
      </div>
    </Field>
  )
}
