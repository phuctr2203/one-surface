"use client"

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react"
import { Spinner } from "./button"
import { FieldNote, INPUT, noteId, type FieldProps } from "./field"
import { GrowField } from "./grow-field"
import { isStill, spring } from "./motion"
import { told } from "./told"

export type Address = {
  street: string
  city: string
  /** The state or province. Only with regionLabel. */
  region?: string
  postcode: string
  country: string
}

type Props = FieldProps & {
  /** Undefined until one is picked or typed in. */
  value?: Address
  onChange: (value?: Address) => void
  /** Called shortly after someone stops typing. Return the best matches first. */
  onSearch: (query: string) => Promise<Address[]>
  placeholder?: string
  /** Adds a line for the state or province and names it: "State". For countries where an address isn't complete without one. */
  regionLabel?: string
  disabled?: boolean
}

type Part = keyof Address

const lines: { part: Part; label: string; auto: string; className: string }[] = [
  { part: "street", label: "Street and number", auto: "address-line1", className: "col-span-2 rounded-t-surface rounded-b-md" },
  { part: "city", label: "City", auto: "address-level2", className: "rounded-md" },
  { part: "postcode", label: "Postcode", auto: "postal-code", className: "rounded-md" },
  { part: "country", label: "Country", auto: "country-name", className: "col-span-2 rounded-t-md rounded-b-surface" },
]
/** With a state or province, the four short lines stand two by two. */
const withRegion = (label: string): typeof lines => [
  ...lines.slice(0, 2),
  { part: "region", label, auto: "address-level1", className: "rounded-md" },
  { ...lines[2], className: "rounded-md rounded-bl-surface" },
  { ...lines[3], className: "rounded-md rounded-br-surface" },
]
const ROW = 64
const LAST = 48
const MOST = 5
const OPTION = "flex cursor-pointer flex-col justify-center rounded-inner px-3.5"

/** The line that gets the focus lights up once its text has landed, so it can be read all the way. */
const lights = (what: "color" | "backgroundColor", from: string, to: string) => [0, 0.45, 0.65, 1].map((offset) => ({ offset, [what]: `var(${offset < 0.5 ? from : to})` }))

/** One line to search in. What you pick unfolds into separate lines, already filled in and easy to change. */
export function AddressField({ label, hint, error, value, onChange, onSearch, placeholder = "Start with the street", regionLabel, disabled }: Props) {
  const id = useId()
  const box = useRef<HTMLDivElement>(null)
  const leaving = useRef<{ height: number; grown: number; parts: Map<string, DOMRect> }>(undefined)
  const [query, setQuery] = useState("")
  const [found, setFound] = useState<Address[]>()
  const [state, setState] = useState<"rest" | "busy" | "failed">("rest")
  const [inside, setInside] = useState(false)
  const [at, setAt] = useState(0)
  const unfolded = !!value

  useEffect(() => {
    const text = query.trim()
    if (!text) return
    let current = true
    const timer = setTimeout(() => {
      onSearch(text).then(
        (list) => {
          if (!current) return
          setFound(list.slice(0, MOST))
          setState("rest")
          setAt(0)
        },
        () => current && setState("failed"),
      )
    }, 250)
    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [query])

  const typed = !!query.trim()
  const results = typed ? (found ?? []) : []
  const note = typed && state === "failed" ? "The search isn't answering." : typed && found && !found.length && state === "rest" ? `Nothing found for “${query.trim()}”.` : undefined
  const open = inside && !disabled
  const grown = open && !unfolded ? results.length * ROW + (note ? 40 : 0) + LAST + 12 : 0

  const go = (to?: Address, row?: Element) => {
    const parts = new Map([...(row?.querySelectorAll<HTMLElement>("[data-part]") ?? [])].map((el) => [el.dataset.part!, el.getBoundingClientRect()]))
    leaving.current = { height: box.current!.offsetHeight, grown, parts }
    onChange(to)
  }

  useLayoutEffect(() => {
    const from = leaving.current
    leaving.current = undefined
    if (!from) return
    const inputs = [...box.current!.querySelectorAll("input")]
    ;(inputs.find((i) => !i.value) ?? inputs[0]).focus({ preventScroll: true })
    if (isStill()) return
    const timing = { duration: 460, easing: spring() }
    const height = box.current!.offsetHeight
    box.current!.animate([{ height: `${from.height}px`, zIndex: 50 }, { height: `${height}px`, zIndex: 50 }], { ...timing, easing: "cubic-bezier(.22,1,.36,1)" })
    if (!unfolded) return
    if (from.grown) box.current!.querySelector("[data-sheet]")!.animate([{ height: `${from.height + from.grown}px`, opacity: 1 }, { opacity: 1, offset: 0.7 }, { height: `${height}px`, opacity: 0 }], timing)
    const top = box.current!.getBoundingClientRect().top
    for (const back of box.current!.querySelectorAll("[data-back]")) {
      const r = back.getBoundingClientRect()
      if (r.top > top) back.animate([{ transform: `translateY(${top - r.top}px)` }, { transform: "none" }], timing)
    }
    for (const input of inputs) {
      const start = from.parts.get(input.dataset.line ?? "")
      const end = input.getBoundingClientRect()
      if (start) input.animate([{ transform: `translate(${start.left - end.left}px, ${start.top - end.top}px)` }, { transform: "none" }], timing)
      const line = input.parentElement!
      line.querySelector("[data-name]")!.animate([{ opacity: 0 }, { opacity: 0, offset: 0.6 }, { opacity: 1 }], timing.duration)
      if (input !== document.activeElement) continue
      line.animate(lights("color", "--on-ground", "--ink"), timing.duration)
      line.querySelector("[data-back]")!.animate(lights("backgroundColor", "--quiet", "--surface"), timing.duration)
    }
  }, [unfolded])

  const byHand = () => go({ street: query.trim(), city: "", ...(regionLabel && { region: "" }), postcode: "", country: "" })
  const row = (i: number) => document.getElementById(`${id}-${i}`)

  const onKeyDown = (e: KeyboardEvent) => {
    // Enter then only confirms a word, as in Japanese or Chinese.
    if (e.nativeEvent.isComposing) return
    if (e.key === "Escape" && open) {
      e.stopPropagation()
      return setInside(false)
    }
    const by = { ArrowDown: 1, ArrowUp: -1 }[e.key]
    if (by) {
      e.preventDefault()
      if (open) setAt((at + by + results.length + 1) % (results.length + 1))
      setInside(true)
    }
    if (e.key === "Enter" && open) {
      e.preventDefault()
      if (results[at]) go(results[at], row(at)!)
      else if (at === results.length && state !== "busy") byHand()
    }
  }

  const option = (i: number, pick: () => void) => ({
    id: `${id}-${i}`,
    role: "option",
    "aria-selected": i === at,
    "data-hit": "",
    onPointerMove: () => i !== at && setAt(i),
    onClick: pick,
  })

  return (
    <div data-off={disabled || undefined} role={unfolded ? "group" : undefined} aria-labelledby={unfolded ? `${id}-label` : undefined} aria-describedby={unfolded ? noteId(id, { hint, error }) : undefined} className="flex w-full flex-col">
      <div className="flex justify-between gap-4 px-5 pb-2 text-[14px] leading-5 font-medium tracking-[-0.01em]">
        <label id={`${id}-label`} htmlFor={unfolded ? undefined : id}>
          {label}
        </label>
        {unfolded && !disabled && (
          <button type="button" onClick={() => go(undefined)} className="-mx-3 -my-3 h-11 cursor-pointer rounded-inner px-3 text-on-ground-muted transition-colors duration-150 outline-none hover:text-on-ground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus motion-reduce:transition-none">
            Search again
          </button>
        )}
      </div>
      <div ref={box} className="relative">
        {value ? (
          <div className="relative isolate grid grid-cols-2 gap-0.5">
            <span data-sheet="" aria-hidden="true" className="absolute inset-x-0 top-0 -z-30 h-full rounded-surface bg-quiet opacity-0 outline-6 outline-ground" />
            {(regionLabel ? withRegion(regionLabel) : lines).map(({ part, label, auto, className }) => (
              <label key={part} className={`group/field relative flex h-16 min-w-0 cursor-text flex-col justify-center px-5 text-on-ground transition-colors duration-200 focus-within:text-ink motion-reduce:transition-none ${className}`}>
                <span
                  data-back=""
                  className={`absolute inset-0 ${part === "street" ? "-z-10" : "-z-20"} rounded-[inherit] transition-colors duration-200 group-focus-within/field:bg-surface motion-reduce:transition-none ${disabled ? "bg-quiet/50" : "bg-quiet"} ${error && !value[part]?.trim() ? "not-group-focus-within/field:outline-2 not-group-focus-within/field:-outline-offset-2 not-group-focus-within/field:outline-on-ground-alert" : ""}`}
                />
                <span data-name="" className="truncate text-[14px] leading-5 tracking-[-0.01em] text-on-ground-muted group-focus-within/field:text-ink-muted">{label}</span>
                <input data-line={part} autoComplete={auto} disabled={disabled} aria-invalid={!!error && !value[part]?.trim()} value={value[part] ?? ""} onChange={(e) => onChange({ ...value, [part]: e.target.value })} className={`w-full flex-none! ${INPUT}`} />
              </label>
            ))}
          </div>
        ) : (
          <GrowField
            wrong={!!error}
            off={disabled}
            onBlur={() => setInside(false)}
            grown={grown}
            below={
              <div className="px-3 pb-3" onPointerDown={(e) => e.preventDefault()}>
                {note && (
                  <p ref={told} className="h-10 truncate px-3.5 pt-1 text-[16px] leading-6 tracking-[-0.015em] text-ink-muted">
                    {note}
                  </p>
                )}
                <div id={`${id}-list`} role="listbox" aria-label={label}>
                  {results.map((a, i) => (
                    <div key={`${a.street}${a.postcode}${i}`} {...option(i, () => go(a, row(i)!))} className={`${OPTION} h-16 ${i === at ? "bg-sunken" : ""}`}>
                      <span className="truncate text-[16px] leading-6 tracking-[-0.015em]">
                        <span data-part="street">{a.street}</span>
                      </span>
                      <span className="truncate text-[14px] leading-5 tracking-[-0.01em] text-ink-muted">
                        <span data-part="postcode">{a.postcode}</span> <span data-part="city">{a.city}</span>, {regionLabel && a.region && <><span data-part="region">{a.region}</span>, </>}<span data-part="country">{a.country}</span>
                      </span>
                    </div>
                  ))}
                  <div {...option(results.length, byHand)} className={`${OPTION} h-12 text-[16px] leading-6 tracking-[-0.015em] ${results.length ? "text-ink-muted" : ""} ${at === results.length ? "bg-sunken text-ink" : ""}`}>
                    Type it in myself
                  </div>
                </div>
              </div>
            }
          >
            <div className="flex h-12 items-center gap-2.5 pr-4 pl-5">
              <input
                id={id}
                role="combobox"
                aria-expanded={open}
                aria-controls={`${id}-list`}
                aria-autocomplete="list"
                aria-activedescendant={open ? `${id}-${at}` : undefined}
                aria-invalid={!!error}
                aria-describedby={noteId(id, { hint, error })}
                autoComplete="off"
                spellCheck={false}
                disabled={disabled}
                placeholder={placeholder}
                value={query}
                onFocus={() => setInside(true)}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setInside(true)
                  setState(e.target.value.trim() ? "busy" : "rest")
                  if (!e.target.value.trim()) {
                    setFound(undefined)
                    setAt(0)
                  }
                }}
                onKeyDown={onKeyDown}
                className={`h-full ${INPUT}`}
              />
              <span role="status" aria-label={state === "busy" ? "Looking" : undefined} className="grid size-5 shrink-0 place-items-center text-on-ground-muted transition-colors duration-200 group-focus-within/field:text-ink-muted">
                {state === "busy" ? (
                  <Spinner />
                ) : (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" aria-hidden="true">
                    <path d="M16.5 16.5L21 21M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0z" />
                  </svg>
                )}
              </span>
            </div>
          </GrowField>
        )}
      </div>
      <FieldNote id={id} hint={hint} error={error} />
    </div>
  )
}
