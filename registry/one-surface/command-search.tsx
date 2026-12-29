"use client"

import { useEffect, useId, useState, type KeyboardEvent, type ReactNode } from "react"
import { Spinner, Trigger } from "./button"
import { isMac, useMac } from "./mac"
import { Marked, search, useInView } from "./search"
import { Shared, Surface, type SurfaceProps } from "./surface"
import { told } from "./told"

export type Command = {
  id: string
  label: string
  /** Short extra words, also searched. */
  detail?: string
  icon?: ReactNode
  /** Heading it sits under. Keep commands of one group together. */
  group?: string
  onSelect: () => void
}

type Props = {
  commands: Command[]
  label?: string
  align?: SurfaceProps["align"]
  /** Shows only the icon when there is little room. */
  icon?: boolean
  /** Called as someone types, to fetch more commands. */
  onQuery?: (query: string) => void
  busy?: boolean
}

/** Finds anything and goes there. The field becomes its own results. Opens with Ctrl K, or Command K on a Mac. */
export function CommandSearch({ commands, label = "Search or jump to", align, icon, onQuery, busy }: Props) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [at, setAt] = useState(0)
  const [byPointer, setByPointer] = useState(false)

  const mac = useMac()
  const typed = !!query.trim()
  const found = search(commands, query)
  const icons = found.some((c) => c.icon)
  const list = useInView(byPointer ? [] : [at, query, open])

  const show = () => {
    setQuery("")
    setAt(0)
    setOpen(true)
  }

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.defaultPrevented || e.key.toLowerCase() !== "k" || !(isMac() ? e.metaKey : e.ctrlKey) || e.shiftKey || e.altKey) return
      e.preventDefault()
      show()
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [])

  const run = (c?: Command) => {
    if (!c) return
    setOpen(false)
    c.onSelect()
  }

  const onKeyDown = (e: KeyboardEvent) => {
    // Enter then only confirms a word, as in Japanese or Chinese.
    if (e.nativeEvent.isComposing) return
    const by = { ArrowDown: 1, ArrowUp: -1 }[e.key]
    if (by && found.length) {
      e.preventDefault()
      setByPointer(false)
      setAt((at + by + found.length) % found.length)
    }
    if (e.key === "Enter") {
      e.preventDefault()
      run(found[at])
    }
  }

  const glass = (
    <Shared id="glass">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" className="block" aria-hidden="true">
        <path d="M16.5 16.5L21 21M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0z" />
      </svg>
    </Shared>
  )

  return (
    <Surface quiet align={align} view={open ? "results" : "rest"} label={label} onDismiss={() => setOpen(false)}>
      {open ? (
        <div className="w-143 max-w-full py-3">
          <div className="flex h-13 items-center gap-3 px-6.5">
            {glass}
            <input
              data-autofocus=""
              role="combobox"
              aria-label={label}
              aria-expanded="true"
              aria-controls={`${id}-list`}
              aria-autocomplete="list"
              aria-activedescendant={found[at] ? `${id}-${at}` : undefined}
              autoComplete="off"
              spellCheck={false}
              placeholder={label}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setAt(0)
                setByPointer(false)
                onQuery?.(e.target.value)
              }}
              onKeyDown={onKeyDown}
              className="h-full min-w-0 flex-1 bg-transparent text-[20px] leading-7 font-medium tracking-[-0.03em] outline-none placeholder:font-normal placeholder:text-ink-muted"
            />
            {busy && <Spinner />}
          </div>
          <div ref={list} id={`${id}-list`} role="listbox" aria-label={label} className="relative max-h-[min(400px,60svh)] overflow-y-auto px-3 [scrollbar-width:none]">
            {found.map((c, i) => (
              <div key={c.id} role="presentation">
                {!typed && c.group && c.group !== found[i - 1]?.group && (
                  <p role="presentation" className="px-3.5 pt-4 pb-1.5 text-[14px] leading-5 tracking-[-0.01em] text-ink-muted">
                    {c.group}
                  </p>
                )}
                <div
                  id={`${id}-${i}`}
                  role="option"
                  aria-selected={i === at}
                  data-at={i === at ? "" : undefined}
                  data-hit=""
                  onPointerMove={() => {
                    if (i === at) return
                    setByPointer(true)
                    setAt(i)
                  }}
                  onPointerDown={(e) => e.preventDefault()}
                  onClick={() => run(c)}
                  className={`flex h-12 cursor-pointer items-center gap-3 rounded-inner px-3.5 text-[16px] leading-6 tracking-[-0.015em] ${i === at ? "bg-sunken" : ""}`}
                >
                  {icons && <span className="grid size-5 shrink-0 place-items-center text-ink-muted">{c.icon}</span>}
                  <span className={`min-w-0 flex-1 truncate ${typed ? "text-ink-muted" : "font-medium"}`}>
                    <Marked query={query}>{c.label}</Marked>
                  </span>
                  <span className="shrink-0 text-[14px] text-ink-muted">{typed ? (c.group ?? c.detail) : c.detail}</span>
                </div>
              </div>
            ))}
          </div>
          {!found.length && (
            <p ref={told} className="px-6.5 pt-2 pb-4 text-[16px] leading-6 tracking-[-0.015em] text-pretty text-ink-muted">
              {busy ? "Looking…" : `Nothing matches “${query.trim()}”. Try a shorter word.`}
            </p>
          )}
        </div>
      ) : (
        <Trigger icon={icon} aria-haspopup="dialog" aria-label={label} aria-keyshortcuts={mac ? "Meta+K" : "Control+K"} className={icon ? "min-w-12" : "gap-3! font-normal!"} onClick={show}>
          {glass}
          {!icon && (
            <>
              <span className="text-on-ground-muted">{label}</span>
              <kbd className="ml-6 font-sans text-[14px] text-on-ground-muted">{mac ? "⌘K" : "Ctrl K"}</kbd>
            </>
          )}
        </Trigger>
      )}
    </Surface>
  )
}
