"use client"

import { useId, useState, type KeyboardEvent } from "react"
import { LIST } from "./picker-field"
import { Marked, search, useInView } from "./search"
import { Shared } from "./surface"
import { told } from "./told"

type Props = {
  label: string
  options: { value: string; label: string; detail?: string }[]
  value?: string
  onPick: (value: string) => void
  /** Shown in the empty search box, which appears when there are more than eight options. */
  searchLabel?: string
  /** The part that travels back into the field. */
  carry?: "label" | "detail"
}

/** A list to pick one thing from, for fields that grow into it. Goes inside a surface. */
export function SearchList({ label, options, value, onPick, searchLabel = "Search", carry = "label" }: Props) {
  const id = useId()
  const [query, setQuery] = useState("")
  const [at, setAt] = useState(() => Math.max(0, options.findIndex((o) => o.value === value)))
  const long = options.length > 8
  const found = search(options, query)
  const list = useInView([at, query])

  const onKeyDown = (e: KeyboardEvent) => {
    // Enter then only confirms a word, as in Japanese or Chinese.
    if (e.nativeEvent.isComposing) return
    const by = { ArrowDown: 1, ArrowUp: -1 }[e.key]
    if (by && found.length) {
      e.preventDefault()
      setAt((at + by + found.length) % found.length)
    }
    if (e.key === "Enter" || (e.key === " " && !long)) {
      e.preventDefault()
      if (found[at]) onPick(found[at].value)
    }
  }
  const keys = { "data-autofocus": "", "aria-activedescendant": found[at] ? `${id}-${at}` : undefined, onKeyDown }

  return (
    <div className="pr-3 pb-3">
      {long && (
        <div className="flex h-12 items-center gap-2.5 pl-6.5">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" className="shrink-0 text-ink-muted" aria-hidden="true">
            <path d="M16.5 16.5L21 21M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0z" />
          </svg>
          <input
            {...keys}
            role="combobox"
            aria-label={`${searchLabel}: ${label}`}
            aria-expanded="true"
            aria-controls={`${id}-list`}
            aria-autocomplete="list"
            autoComplete="off"
            spellCheck={false}
            placeholder={searchLabel}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setAt(0)
            }}
            className="h-full min-w-0 flex-1 bg-transparent text-[16px] leading-6 tracking-[-0.015em] outline-none placeholder:text-ink-muted"
          />
        </div>
      )}
      <div ref={list} id={`${id}-list`} role="listbox" aria-label={label} className={`${LIST} outline-none`} {...(!long && { ...keys, tabIndex: 0 })}>
        {found.map((o, i) => {
          const name = <Marked query={query}>{o.label}</Marked>
          return (
            <div
              key={o.value}
              id={`${id}-${i}`}
              role="option"
              aria-selected={o.value === value}
              data-at={i === at ? "" : undefined}
              data-hit=""
              onPointerMove={() => i !== at && setAt(i)}
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => onPick(o.value)}
              className={`flex h-12 cursor-pointer items-center gap-4 rounded-inner px-3.5 text-[16px] leading-6 tracking-[-0.015em] ${i === at ? "bg-sunken" : ""} ${query.trim() ? "text-ink-muted" : ""}`}
            >
              {carry === "label" ? (
                <Shared id={o.value} className="overflow-hidden text-ellipsis">
                  {name}
                </Shared>
              ) : (
                <span className="truncate">{name}</span>
              )}
              <span className={`ml-auto flex shrink-0 items-center gap-2.5 tabular-nums ${carry === "detail" ? "" : "text-[14px] text-ink-muted"}`}>
                {o.detail && (carry === "detail" ? <Shared id={o.value}>{o.detail}</Shared> : o.detail)}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-ink" aria-hidden="true">
                  {o.value === value && <path d="M5 12.5l4.5 4.5L19 7.5" />}
                </svg>
              </span>
            </div>
          )
        })}
      </div>
      {!found.length && (
        <p ref={told} className="px-6.5 pt-1.5 pb-1 text-[16px] leading-6 tracking-[-0.015em] text-pretty text-ink-muted">
          Nothing matches “{query.trim()}”. Try a shorter word.
        </p>
      )}
    </div>
  )
}
