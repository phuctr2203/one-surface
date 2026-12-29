"use client"

import { useId, useState, type InputHTMLAttributes } from "react"
import { noteId, type FieldProps } from "./field"
import { TextField } from "./text-field"

export type PasswordRule = { label: string; test: (value: string) => boolean }

type Props = FieldProps &
  Omit<InputHTMLAttributes<HTMLInputElement>, "prefix" | "value" | "onChange" | "type"> & {
    value: string
    onChange: (value: string) => void
    /** What a new password needs. Each line ticks off as it is met. Omit when signing in. */
    rules?: PasswordRule[]
  }

/** A password you can look at. Set autoComplete to "new-password" when choosing one. */
export function PasswordField({ hint, value, onChange, rules, error, id, disabled, autoComplete = "current-password", className = "", ...props }: Props) {
  const auto = useId()
  const own = id ?? auto
  const [shown, setShown] = useState(false)
  const [caps, setCaps] = useState(false)
  const note = caps ? "Caps Lock is on." : hint

  return (
    <div className="flex w-full flex-col">
      <TextField
        {...props}
        id={own}
        type={shown ? "text" : "password"}
        // Edge draws an eye of its own.
        className={`[&_input::-ms-reveal]:hidden ${className}`}
        autoComplete={autoComplete}
        autoCapitalize="none"
        spellCheck={false}
        disabled={disabled}
        hint={note}
        error={error}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyUp={(e) => setCaps(e.getModifierState("CapsLock"))}
        onBlur={() => setCaps(false)}
        aria-describedby={[noteId(own, { hint: note, error }), rules && `${own}-rules`].filter(Boolean).join(" ") || undefined}
        suffix={
          !disabled && (
            <button
              type="button"
              aria-label="Show password"
              aria-pressed={shown}
              onClick={() => setShown(!shown)}
              className="-mr-[18px] grid size-11 cursor-pointer place-items-center rounded-full outline-none hover:bg-current/8 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
                <circle cx="12" cy="12" r="3" />
                <path d="M4 20L20 4" pathLength={1} className={`transition-[stroke-dashoffset] duration-250 ease-out [stroke-dasharray:1_2] motion-reduce:transition-none ${shown ? "[stroke-dashoffset:1.15]" : "[stroke-dashoffset:0]"}`} />
              </svg>
            </button>
          )
        }
      />
      {rules && (
        <ul id={`${own}-rules`} className="flex flex-col gap-1 px-5 pt-2 text-[14px] leading-5 tracking-[-0.01em]">
          {rules.map((r) => {
            const met = r.test(value)
            return (
              <li key={r.label} className={`flex items-center gap-2 transition-colors duration-200 ${met ? "text-on-ground-done" : "text-on-ground-muted"}`}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.75" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden="true">
                  <circle cx="12" cy="12" r="1.5" className={`transition-opacity duration-200 ${met ? "opacity-0" : ""}`} />
                  <path d="M5 12.5l4.5 4.5L19 7.5" pathLength={1} className={`transition-[stroke-dashoffset] duration-300 ease-out [stroke-dasharray:1_2] motion-reduce:transition-none ${met ? "[stroke-dashoffset:0]" : "[stroke-dashoffset:1.15]"}`} />
                </svg>
                {r.label}
                {met && <span className="sr-only">, done</span>}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
