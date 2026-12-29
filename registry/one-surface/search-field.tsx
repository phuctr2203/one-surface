"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import { Spinner } from "./button"

type Props = {
  /** What it searches, such as "Search invoices". */
  label: string
  value: string
  onChange: (value: string) => void
  /** How many things match. Shown once something is typed. */
  count?: number
  busy?: boolean
  /** A short field with its name at rest, instead of a round button. */
  named?: boolean
  /** Lets people press / anywhere on the page to get here. */
  slash?: boolean
  align?: "start" | "end"
  /** What shares its line, such as a heading. The field covers it while in use. */
  children?: ReactNode
}

const MOVE = "duration-420 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none"
const isTyping = (el: Element | null) => !!el?.closest("input,textarea,select,[contenteditable=true]")

/** A small button that becomes a full-width field in the line it already has, so nothing on the page moves. */
export function SearchField({ label, value, onChange, count, busy, named, slash, align = "end", children }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const [active, setActive] = useState(false)
  const open = active || !!value
  const width = named ? 184 : 48
  const atEnd = align === "end"

  useEffect(() => {
    if (!slash) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || isTyping(document.activeElement)) return
      e.preventDefault()
      input.current!.focus()
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [slash])

  const small = `calc(100% - ${width}px)`
  const clip = `inset(0px ${open || atEnd ? "0px" : small} 0px ${open || !atEnd ? "0px" : small} round 24px)`

  return (
    <div role="search" className="relative flex h-12 w-full items-center">
      <div inert={open} style={{ [atEnd ? "paddingRight" : "paddingLeft"]: width + 12 }} className={`min-w-0 flex-1 transition-opacity duration-200 motion-reduce:transition-none ${open ? "opacity-0 delay-150" : ""}`}>
        {children}
      </div>
      <label
        style={{ clipPath: clip }}
        onFocus={(e) => e.target instanceof HTMLInputElement && setActive(true)}
        onPointerDown={() => setActive(true)}
        onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setActive(false)}
        className={`absolute inset-0 flex items-center overflow-clip transition-[clip-path,background-color,color] ${MOVE} ${active ? "bg-surface text-ink" : "bg-quiet text-on-ground"} ${open ? "cursor-text" : "cursor-pointer hover:bg-[color-mix(in_oklab,var(--quiet),var(--on-ground)_9%)]"}`}
      >
        <span
          aria-hidden="true"
          style={{ transform: `translateX(${open ? "4px" : atEnd ? `calc(100% - ${width}px)` : "0px"})` }}
          className={`pointer-events-none absolute inset-y-0 left-0 flex w-full items-center transition-transform ${MOVE}`}
        >
          <span className="grid size-12 shrink-0 place-items-center">
            {busy && open ? (
              <Spinner />
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round">
                <path d="M16.5 16.5L21 21M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0z" />
              </svg>
            )}
          </span>
          <span className={`-ml-1.5 truncate text-[16px] leading-6 tracking-[-0.015em] transition-opacity duration-200 motion-reduce:transition-none ${active ? "text-ink-muted" : "text-on-ground-muted"} ${value || (!open && !named) ? "opacity-0" : ""}`} style={{ maxWidth: open ? undefined : width - 68 }}>
            {label}
          </span>
        </span>
        {slash && named && !open && (
          <kbd aria-hidden="true" style={atEnd ? { right: 20 } : { left: width - 28 }} className="pointer-events-none absolute font-sans text-[14px] text-on-ground-muted">
            /
          </kbd>
        )}
        <input
          ref={input}
          type="text"
          inputMode="search"
          enterKeyHint="search"
          aria-label={label}
          aria-keyshortcuts={slash ? "/" : undefined}
          autoComplete="off"
          spellCheck={false}
          value={value}
          onChange={(e) => {
            setActive(true)
            onChange(e.target.value)
          }}
          onKeyDown={(e) => {
            if (e.key !== "Escape" || !open) return
            e.preventDefault()
            e.stopPropagation()
            if (value) onChange("")
            else setActive(false)
          }}
          className={`peer h-full min-w-0 flex-1 bg-transparent pl-11.5 text-[16px] leading-6 tracking-[-0.015em] outline-none ${open ? "" : "cursor-pointer opacity-0"}`}
        />
        {open && (
          <>
            <span role="status" className={`shrink-0 pl-3 text-[14px] leading-5 tracking-[-0.01em] tabular-nums transition-opacity duration-200 motion-reduce:transition-none ${active ? "text-ink-muted" : "text-on-ground-muted"} ${busy ? "opacity-50" : ""}`}>
              {value.trim() && count !== undefined && (count ? `${count.toLocaleString("en-US")} found` : busy ? "" : "Nothing found")}
            </span>
            <button
              type="button"
              aria-label={value ? "Clear" : "Close search"}
              onPointerDown={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.preventDefault()}
              onClick={(e) => {
                e.preventDefault()
                if (value) {
                  onChange("")
                  input.current!.focus()
                } else {
                  setActive(false)
                  input.current!.blur()
                }
              }}
              className="m-0.5 grid size-11 shrink-0 cursor-pointer place-items-center rounded-full transition-colors duration-150 outline-none hover:bg-current/8 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus motion-reduce:transition-none"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </>
        )}
        {!open && <span aria-hidden="true" style={{ width, [atEnd ? "right" : "left"]: 0 }} className="pointer-events-none absolute inset-y-0 rounded-surface -outline-offset-2 outline-focus peer-focus-visible:outline-2 peer-focus-visible:outline-solid" />}
      </label>
    </div>
  )
}
