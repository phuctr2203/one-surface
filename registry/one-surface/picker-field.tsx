"use client"

import { useId, type ReactNode } from "react"
import { Trigger } from "./button"
import { FieldNote, noteId, type FieldProps } from "./field"
import { Surface } from "./surface"

const icons = {
  list: "M8 10l4-4 4 4M8 14l4 4 4-4",
  calendar: "M4 10h16M8 3v4M16 3v4M7 5h10a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3z",
}

type Props = FieldProps & {
  open: boolean
  onOpen: () => void
  onClose: () => void
  popup: "listbox" | "dialog"
  icon: keyof typeof icons
  /** The value as words for screen readers. Omit when empty. */
  valueText?: string
  /** The value as shown. Wrap what travels in Shared. */
  face?: ReactNode
  placeholder: string
  disabled?: boolean
  /** What the field becomes. */
  children: ReactNode
}

/** A field that becomes the thing you pick from. */
export function PickerField({ label, hint, error, open, onOpen, onClose, popup, icon, valueText, face, placeholder, disabled, children }: Props) {
  const id = useId()
  return (
    <div data-off={disabled || undefined} className="flex w-full flex-col">
      <span className="self-start px-5 pb-2 text-[14px] leading-5 font-medium tracking-[-0.01em]">{label}</span>
      <Surface block quiet view={open ? "open" : "rest"} label={label} onDismiss={onClose}>
        {open ? (
          children
        ) : (
          <Trigger
            spread
            disabled={disabled}
            aria-haspopup={popup}
            aria-expanded={false}
            aria-label={`${label}: ${valueText ?? placeholder}`}
            aria-describedby={noteId(id, { hint, error })}
            className={`font-normal! disabled:cursor-not-allowed disabled:bg-ground/50 disabled:text-on-ground-muted ${error ? "not-focus-visible:outline-2! not-focus-visible:-outline-offset-2! not-focus-visible:outline-solid! not-focus-visible:outline-on-ground-alert!" : ""}`}
            onClick={onOpen}
          >
            {face ?? <span className="text-on-ground-muted">{placeholder}</span>}
            {!disabled && (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-on-ground-muted" aria-hidden="true">
                <path d={icons[icon]} />
              </svg>
            )}
          </Trigger>
        )}
      </Surface>
      <FieldNote id={id} hint={hint} error={error} />
    </div>
  )
}

/** The scrolling part of a list. Keeps the scrollbar clear of the rounded corner. */
export const LIST = "relative max-h-79 overflow-y-auto pl-3 [scrollbar-color:var(--ink-muted)_transparent] [scrollbar-width:thin]"
