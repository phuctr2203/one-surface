"use client"

import { useId, useRef, useState, type KeyboardEvent } from "react"
import { Field, FIELD, INPUT, noteId, type FieldProps } from "./field"
import { isStill } from "./motion"

type Props = FieldProps & {
  value: string[]
  onChange: (value: string[]) => void
  placeholder?: string
  /** Return how to fix a tag, or undefined when it is fine. */
  check?: (tag: string) => string | undefined
  max?: number
  disabled?: boolean
}

/** Short words that collect in the field. Enter or a comma adds one, and pressing one removes it. */
export function TagField({ label, hint, error, value, onChange, placeholder, check, max = Infinity, disabled }: Props) {
  const id = useId()
  const [draft, setDraft] = useState("")
  const [problem, setProblem] = useState<string>()
  const box = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const shown = problem ?? error
  const full = value.length >= max

  const shake = (tag: string) => {
    const chip = [...box.current!.querySelectorAll<HTMLElement>("button")][value.findIndex((v) => v.toLowerCase() === tag.toLowerCase())]
    if (chip && !isStill()) chip.animate([0, -4, 4, -3, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 280, easing: "ease-out" })
  }

  /** Adds what it can, and leaves the first problem in the box to be fixed. */
  const add = (texts: string[]) => {
    const next = [...value]
    let left = ""
    let wrong: string | undefined
    for (const text of texts.map((t) => t.trim()).filter(Boolean)) {
      const twin = next.some((v) => v.toLowerCase() === text.toLowerCase())
      const found = twin ? `“${text}” is already here.` : next.length >= max ? `That's the most you can add. Remove one first.` : check?.(text)
      if (!found) next.push(text)
      else if (!wrong) {
        wrong = found
        left = text
        if (twin) shake(text)
      }
    }
    setDraft(left)
    setProblem(wrong)
    if (next.length > value.length) onChange(next)
  }

  const remove = (at: number) => {
    onChange(value.filter((_, i) => i !== at))
    setProblem(undefined)
    input.current?.focus()
  }

  const chips = () => [...box.current!.querySelectorAll<HTMLElement>("button")]

  const onInputKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return
    if (e.key === "Enter" && draft.trim()) {
      e.preventDefault()
      add([draft])
    }
    if ((e.key === "Backspace" || e.key === "ArrowLeft") && e.currentTarget.selectionEnd === 0 && value.length) {
      e.preventDefault()
      chips().at(-1)?.focus()
    }
  }

  const onChipKey = (e: KeyboardEvent, at: number) => {
    if (e.key === "ArrowLeft") chips()[at - 1]?.focus()
    if (e.key === "ArrowRight") (chips()[at + 1] ?? input.current)?.focus()
    if (e.key === "Backspace" || e.key === "Delete") {
      e.preventDefault()
      remove(at)
    }
  }

  return (
    <Field id={id} label={label} hint={hint} error={shown} off={disabled}>
      <div
        ref={box}
        className={`flex min-h-12 cursor-text flex-wrap items-center gap-1 rounded-surface p-0.5 ${FIELD}`}
        onMouseDown={(e) => {
          if (e.target !== e.currentTarget) return
          e.preventDefault()
          input.current?.focus()
        }}
      >
        {value.map((tag, i) => (
          <button
            key={tag}
            type="button"
            tabIndex={-1}
            disabled={disabled}
            aria-label={`Remove ${tag}`}
            onClick={() => remove(i)}
            onKeyDown={(e) => onChipKey(e, i)}
            className="flex h-11 max-w-full cursor-pointer items-center gap-2 rounded-[22px] bg-on-ground/10 pr-3.5 pl-4.5 text-[16px] leading-6 tracking-[-0.015em] transition-[background-color,scale,opacity] duration-200 ease-out outline-none group-focus-within/field:bg-sunken not-disabled:hover:bg-on-ground/16 group-focus-within/field:hover:bg-[color-mix(in_oklab,var(--sunken),var(--ink)_9%)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus active:scale-[.97] disabled:cursor-not-allowed disabled:pr-4.5 motion-reduce:transition-none starting:scale-80 starting:opacity-0"
          >
            <span className="overflow-hidden text-ellipsis whitespace-nowrap">{tag}</span>
            {!disabled && (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" className="shrink-0" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            )}
          </button>
        ))}
        <input
          ref={input}
          id={id}
          disabled={disabled}
          autoComplete="off"
          placeholder={value.length ? (full ? "" : "Add another") : placeholder}
          aria-invalid={!!shown}
          aria-describedby={noteId(id, { hint, error: shown })}
          value={draft}
          onChange={(e) => {
            const parts = e.target.value.split(/[,\n]/)
            setProblem(undefined)
            if (parts.length > 1) add(parts)
            else setDraft(e.target.value)
          }}
          onKeyDown={onInputKey}
          onBlur={() => draft.trim() && add([draft])}
          className={`h-11 basis-31 px-4.5 ${disabled && value.length ? "hidden" : ""} ${INPUT}`}
        />
      </div>
      <span role="status" className="sr-only">
        {value.length ? `Added: ${value.join(", ")}` : ""}
      </span>
    </Field>
  )
}
