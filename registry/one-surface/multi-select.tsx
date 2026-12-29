"use client"

import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react"
import { Button } from "./button"
import type { FieldProps } from "./field"
import { LIST, PickerField } from "./picker-field"
import { Marked, search } from "./search"
import { Shared } from "./surface"
import { told } from "./told"

export type MultiOption = {
  value: string
  label: string
  detail?: string
  /** What people call it in a sentence: "Felix" for Felix Tran. */
  short?: string
}

type Props = FieldProps & {
  options: MultiOption[]
  /** The picked values, in the order they were picked. */
  value: string[]
  onChange: (value: string[]) => void
  placeholder?: string
  /** Shown in the empty search box, which appears when there are more than eight options. */
  searchLabel?: string
  /** What it says when everything is picked, such as "Everyone". */
  allLabel?: string
  disabled?: boolean
}

type ListProps = Omit<Props, "hint" | "error" | "disabled"> & { onDone?: () => void }

const ROW = 48
const MOVE = "duration-420 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none"

function say(options: MultiOption[], value: string[], allLabel?: string) {
  const picked = value.flatMap((v) => options.find((o) => o.value === v) ?? [])
  if (allLabel && picked.length > 1 && picked.length === options.length) return allLabel
  if (picked.length < 2) return picked[0]?.label
  const words = picked.map((o) => o.short ?? o.label)
  if (words.length > 3) return `${words[0]}, ${words[1]} and ${words.length - 2} more`
  return `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`
}

/** Pick several. The picked ones gather into one lit block, and the field says them the way a person would. */
export function MultiSelect({ options, value, onChange, placeholder = "Choose some", searchLabel, allLabel, ...field }: Props) {
  const [open, setOpen] = useState(false)
  const words = say(options, value, allLabel)

  return (
    <PickerField
      {...field}
      open={open}
      onOpen={() => setOpen(true)}
      onClose={() => setOpen(false)}
      popup="listbox"
      icon="list"
      placeholder={placeholder}
      valueText={words}
      face={
        words && (
          <Shared id="words" className="overflow-hidden text-ellipsis">
            {words}
          </Shared>
        )
      }
    >
      <MultiList label={field.label} options={options} value={value} onChange={onChange} onDone={() => setOpen(false)} placeholder={placeholder} searchLabel={searchLabel} allLabel={allLabel} />
    </PickerField>
  )
}

/** What the field becomes. Goes inside a surface. */
export function MultiList({ label, options, value, onChange, onDone, placeholder, searchLabel = "Search", allLabel }: ListProps) {
  const id = useId()
  const [query, setQuery] = useState("")
  const [at, setAt] = useState(-1)
  const list = useRef<HTMLDivElement>(null)

  const long = options.length > 8
  const words = say(options, value, allLabel)
  const arrange = (q: string) => {
    const found = search(options, q)
    const on = value.flatMap((v) => found.find((o) => o.value === v) ?? [])
    return { on: on.length, order: [...on, ...found.filter((o) => !value.includes(o.value))] }
  }
  const { on, order } = arrange(query)
  const place = new Map(order.map((o, i) => [o.value, i]))
  const listed = options.filter((o) => place.has(o.value))

  useLayoutEffect(() => {
    const box = list.current
    if (!box || at < 0) return
    box.scrollTop = Math.min(at * ROW, Math.max(box.scrollTop, (at + 1) * ROW - box.clientHeight))
  }, [at])

  const toggle = (o: MultiOption | undefined, byKey?: boolean) => {
    if (!o) return
    const adds = !value.includes(o.value)
    onChange(adds ? [...value, o.value] : value.filter((v) => v !== o.value))
    if (query) {
      setQuery("")
      setAt(-1)
    } else if (byKey && adds) setAt(Math.min(at + 1, order.length - 1))
  }

  const onKeyDown = (e: KeyboardEvent) => {
    // Enter then only confirms a word, as in Japanese or Chinese.
    if (e.nativeEvent.isComposing) return
    const last = order.length - 1
    const to = { ArrowDown: at === last ? 0 : at + 1, ArrowUp: at > 0 ? at - 1 : last, ...(!long && { Home: 0, End: last }) }[e.key]
    if (to !== undefined && order.length) {
      e.preventDefault()
      setAt(to)
    }
    if (e.key === "Enter" || (e.key === " " && !long)) {
      e.preventDefault()
      toggle(order[at], true)
    }
    if (e.key === "Backspace" && !query && value.length) onChange(value.slice(0, -1))
  }

  const keys = {
    "data-autofocus": "",
    "aria-controls": long ? `${id}-list` : undefined,
    "aria-activedescendant": order[at] ? `${id}-${order[at].value}` : undefined,
    onKeyDown,
  }

  const rows = (lit: boolean) =>
    listed.map((o) => {
      const i = place.get(o.value)!
      return (
        <div
          key={o.value}
          {...(!lit && { id: `${id}-${o.value}`, role: "option", "aria-selected": value.includes(o.value), "aria-setsize": order.length, "aria-posinset": i + 1 })}
          style={{ transform: `translateY(${i * ROW}px)` }}
          className={`absolute inset-x-0 top-0 flex h-12 items-center gap-4 px-3.5 text-[16px] leading-6 tracking-[-0.015em] transition-transform ${MOVE}`}
        >
          <span className={`min-w-0 flex-1 truncate ${query.trim() && !lit ? "text-ink-muted" : ""}`}>{lit ? o.label : <Marked query={query}>{o.label}</Marked>}</span>
          {o.detail && <span className={`shrink-0 text-[14px] ${lit ? "text-surface/75" : "text-ink-muted"}`}>{o.detail}</span>}
          {lit && (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
              <path d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
          )}
        </div>
      )
    })

  return (
    <div className="py-3 pr-3">
      <div className="flex h-11 items-center gap-2 pl-6.5">
        <Shared id="words" role="status" className={`w-0 grow overflow-hidden text-[16px] leading-6 tracking-[-0.015em] text-ellipsis ${words ? "" : "text-ink-muted"}`}>
          {words ?? placeholder}
        </Shared>
        <Button look="soft" onClick={onDone}>
          Done
        </Button>
      </div>
      {long ? (
        <div className="flex h-12 items-center gap-2.5 pl-6.5">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" className="shrink-0 text-ink-muted" aria-hidden="true">
            <path d="M16.5 16.5L21 21M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0z" />
          </svg>
          <input
            {...keys}
            role="combobox"
            aria-label={`${searchLabel}: ${label}`}
            aria-expanded="true"
            aria-autocomplete="list"
            autoComplete="off"
            spellCheck={false}
            placeholder={searchLabel}
            value={query}
            onChange={(e) => {
              const next = arrange(e.target.value)
              setQuery(e.target.value)
              setAt(!e.target.value.trim() ? -1 : next.on < next.order.length ? next.on : 0)
            }}
            className="h-full min-w-0 flex-1 bg-transparent text-[16px] leading-6 tracking-[-0.015em] outline-none placeholder:text-ink-muted"
          />
        </div>
      ) : (
        <div className="h-2" />
      )}
      <div ref={list} id={`${id}-list`} role="listbox" aria-label={label} aria-multiselectable="true" className={`${LIST} outline-none`} {...(!long && { ...keys, tabIndex: 0 })}>
        <div
          className="relative cursor-pointer touch-manipulation select-none"
          style={{ height: order.length * ROW }}
          onPointerDown={(e) => e.preventDefault()}
          onPointerMove={(e) => {
            const i = Math.floor((e.clientY - e.currentTarget.getBoundingClientRect().top) / ROW)
            if (e.pointerType === "mouse" && i !== at) setAt(i)
          }}
          onPointerLeave={() => setAt(-1)}
          onClick={(e) => toggle(order[Math.floor((e.clientY - e.currentTarget.getBoundingClientRect().top) / ROW)])}
        >
          {at >= on && <div aria-hidden="true" className="absolute inset-x-0 h-12 rounded-inner bg-sunken" style={{ top: at * ROW }} />}
          {rows(false)}
          <div
            aria-hidden="true"
            style={{ clipPath: `inset(0px 0px ${(order.length - on) * ROW}px 0px round 16px)` }}
            className={`pointer-events-none absolute inset-0 bg-ink text-surface transition-[clip-path] ${MOVE}`}
          >
            {at >= 0 && at < on && <div className="absolute inset-x-0 h-12 rounded-inner bg-surface/16" style={{ top: at * ROW }} />}
            {rows(true)}
          </div>
        </div>
      </div>
      {!order.length && (
        <p ref={told} className="px-6.5 pt-1.5 pb-4 text-[16px] leading-6 tracking-[-0.015em] text-pretty text-ink-muted">
          Nothing matches “{query.trim()}”. Try a shorter word.
        </p>
      )}
    </div>
  )
}
