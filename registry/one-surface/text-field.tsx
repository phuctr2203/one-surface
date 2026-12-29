"use client"

import { useId, type InputHTMLAttributes, type ReactNode } from "react"
import { Field, FIELD, INPUT, noteId, type FieldProps } from "./field"

type Props = FieldProps &
  Omit<InputHTMLAttributes<HTMLInputElement>, "prefix"> & {
    /** Fixed text or an icon before the value, such as "$". */
    prefix?: ReactNode
    /** Fixed text after the value, such as "per month". */
    suffix?: ReactNode
  }

export function TextField({ label, hint, error, prefix, suffix, id, className = "", ...props }: Props) {
  const auto = useId()
  const own = id ?? auto
  const extra = "shrink-0 text-[16px] leading-6 tracking-[-0.015em] text-on-ground-muted transition-colors duration-200 group-focus-within/field:text-ink-muted"
  return (
    <Field id={own} label={label} hint={hint} error={error} off={props.disabled}>
      <div
        className={`flex h-12 cursor-text items-center gap-1.5 rounded-surface px-5 ${FIELD} ${className}`}
        onPointerDown={(e) => {
          if (e.target instanceof HTMLInputElement) return
          e.preventDefault()
          document.getElementById(own)?.focus()
        }}
      >
        {prefix && <span className={extra}>{prefix}</span>}
        <input id={own} aria-invalid={!!error} aria-describedby={noteId(own, { hint, error })} className={`h-full ${INPUT}`} {...props} />
        {suffix && <span className={extra}>{suffix}</span>}
      </div>
    </Field>
  )
}
