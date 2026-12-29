"use client"

import { useId, useState, type KeyboardEvent } from "react"
import type { FieldProps } from "./field"
import { LIST, PickerField } from "./picker-field"
import { Marked, search, useInView } from "./search"
import { Shared } from "./surface"
import { told } from "./told"

export type SearchOption = { value: string; label: string; detail?: string }

type Props = FieldProps & {
  options: SearchOption[]
  value?: string
  onChange: (value: string) => void
  placeholder?: string
  /** Shown in the empty search box, such as "Search people". */
  searchLabel?: string
  disabled?: boolean
}

/** The field becomes a search box over its own list. */
export function SearchSelect({ options, value, onChange, placeholder = "Choose one", searchLabel = "Search", ...field }: Props) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [at, setAt] = useState(0)
  const picked = options.find((o) => o.value === value)

  const found = search(options, query)
  const list = useInView([at, query, open])

  const pick = (o?: SearchOption) => {
    if (!o) return
    onChange(o.value)
    setOpen(false)
  }

  const onKeyDown = (e: KeyboardEvent) => {
    // Enter then only confirms a word, as in Japanese or Chinese.
    if (e.nativeEvent.isComposing) return
    const by = { ArrowDown: 1, ArrowUp: -1 }[e.key]
    if (by && found.length) {
      e.preventDefault()
      setAt((at + by + found.length) % found.length)
    }
    if (e.key === "Enter") {
      e.preventDefault()
      pick(found[at])
    }
  }

  return (
    <PickerField
      {...field}
      open={open}
      onOpen={() => {
        setQuery("")
        setAt(Math.max(0, options.findIndex((o) => o.value === value)))
        setOpen(true)
      }}
      onClose={() => setOpen(false)}
      popup="listbox"
      icon="list"
      placeholder={placeholder}
      valueText={picked?.label}
      face={picked && <Shared id={picked.value}>{picked.label}</Shared>}
    >
      <div className="py-3 pr-3">
        <div className="flex h-12 items-center gap-2.5 pl-6.5">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" className="shrink-0 text-ink-muted" aria-hidden="true">
            <path d="M16.5 16.5L21 21M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0z" />
          </svg>
          <input
            data-autofocus=""
            role="combobox"
            aria-label={`${searchLabel}: ${field.label}`}
            aria-expanded="true"
            aria-controls={`${id}-list`}
            aria-autocomplete="list"
            aria-activedescendant={found[at] ? `${id}-${at}` : undefined}
            autoComplete="off"
            spellCheck={false}
            placeholder={searchLabel}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setAt(0)
            }}
            onKeyDown={onKeyDown}
            className="h-full min-w-0 flex-1 bg-transparent text-[16px] leading-6 tracking-[-0.015em] outline-none placeholder:text-ink-muted"
          />
        </div>
        <div ref={list} id={`${id}-list`} role="listbox" aria-label={field.label} className={LIST}>
          {found.map((o, i) => (
            <div
              key={o.value}
              id={`${id}-${i}`}
              role="option"
              aria-selected={o.value === value}
              data-at={i === at ? "" : undefined}
              data-hit=""
              onPointerMove={() => i !== at && setAt(i)}
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => pick(o)}
              className={`flex h-12 cursor-pointer items-center gap-4 rounded-inner px-3.5 text-[16px] leading-6 tracking-[-0.015em] ${i === at ? "bg-sunken" : ""} ${query.trim() ? "text-ink-muted" : ""}`}
            >
              <Shared id={o.value} className="overflow-hidden text-ellipsis">
                <Marked query={query}>{o.label}</Marked>
              </Shared>
              <span className="ml-auto flex shrink-0 items-center gap-2.5 text-[14px] text-ink-muted">
                {o.detail}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-ink" aria-hidden="true">
                  {o.value === value && <path d="M5 12.5l4.5 4.5L19 7.5" />}
                </svg>
              </span>
            </div>
          ))}
        </div>
        {!found.length && (
          <p ref={told} className="px-6.5 pt-1.5 pb-4 text-[16px] leading-6 tracking-[-0.015em] text-pretty text-ink-muted">
            Nothing matches “{query.trim()}”. Try a shorter word.
          </p>
        )}
      </div>
    </PickerField>
  )
}
