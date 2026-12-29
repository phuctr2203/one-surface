"use client"

import { useRef, useState, type ReactNode } from "react"
import { arrowKeys, Row, Tick } from "./button"
import { useKeepFocus } from "./keep-focus"
import { RollingNumber } from "./rolling-number"
import { LIST } from "./picker-field"
import { Shared, Surface } from "./surface"

type WordProps = {
  /** What the word chooses: "Status". */
  label: string
  /** Each label is how it reads in the sentence. The first one means no limit, such as "any customer", and stays quiet. */
  options: { value: string; label: string; detail?: string }[]
  value: string
  onChange: (value: string) => void
  /** A comma or full stop that must stay on the same line as the word. */
  after?: string
}

/** One word of the sentence. It grows into its choices, and the one you pick takes its place. */
export function FilterWord({ label, options, value, onChange, after }: WordProps) {
  const [open, setOpen] = useState(false)
  const picked = options.find((o) => o.value === value) ?? options[0]
  return (
    <span className="inline-block py-1 align-top whitespace-nowrap">
      <Surface inline quiet={picked === options[0]} view={open ? "open" : "rest"} label={label} onDismiss={() => setOpen(false)}>
        {open ? (
          <span className="block w-75 max-w-full py-3 pr-3">
            <button type="button" data-close="" aria-label={`Close ${label}`} onClick={() => setOpen(false)} className="ml-3 flex h-12 w-[calc(100%-12px)] cursor-pointer items-center justify-between rounded-inner px-3.5 text-[16px] leading-6 font-medium tracking-[-0.02em] text-ink-muted outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-focus">
              {label}
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
            <span role="listbox" aria-label={label} data-scroll="" onKeyDown={arrowKeys} className={`block ${LIST}`}>
              {options.map((o) => (
                <Row
                  key={o.value}
                  role="option"
                  aria-selected={o === picked}
                  data-autofocus={o === picked ? "" : undefined}
                  className="gap-4! text-[18px]! leading-6 tracking-[-0.025em]! font-normal! aria-selected:bg-sunken"
                  onClick={() => {
                    onChange(o.value)
                    setOpen(false)
                  }}
                >
                  <Shared id={o.value} className="overflow-hidden text-ellipsis">
                    {o.label}
                  </Shared>
                  <span className="flex shrink-0 items-center gap-3 text-[14px] tracking-[-0.01em] text-ink-muted tabular-nums">
                    {o.detail}
                    {o === picked && <Tick />}
                  </span>
                </Row>
              ))}
            </span>
          </span>
        ) : (
          <button
            type="button"
            aria-haspopup="listbox"
            aria-label={`${label}: ${picked.label}`}
            onClick={() => setOpen(true)}
            className="block h-11 cursor-pointer rounded-surface px-[.55em] leading-11 whitespace-nowrap transition-colors duration-150 outline-none hover:bg-current/6 focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none"
          >
            <Shared id={picked.value} className="leading-11">
              {picked.label}
            </Shared>
          </button>
        )}
      </Surface>
      {after && <span className="inline-block leading-11 align-top">{after}</span>}
    </span>
  )
}

type Props = {
  /** For screen readers: "Filter invoices". */
  label: string
  /** How many match right now. It opens the sentence. */
  count: number
  /** Puts every word back. Leave it out while nothing is set. */
  onClear?: () => void
  /** The rest of the sentence, with a FilterWord for each part people can change. */
  children: ReactNode
}

/** A sentence that is both the filter and the answer. Change a word, and the number at the start rolls to what matches. */
export function FilterBar({ label, count, onClear, children }: Props) {
  const box = useRef<HTMLDivElement>(null)
  useKeepFocus(box)
  return (
    <div ref={box} role="group" aria-label={label} className="@container w-full outline-none">
      <div className="text-[clamp(22px,5.4cqw,32px)] leading-13 tracking-[-0.04em]">
        <span className="inline-flex h-13 items-center align-top">
          <RollingNumber quick className="tracking-[-0.045em]!">
            {count.toLocaleString("en-US")}
          </RollingNumber>
        </span>{" "}
        {children}
        {onClear && (
          <button
            type="button"
            onClick={onClear}
            className="my-1 ml-1.5 inline-flex h-11 cursor-pointer items-center rounded-surface px-4 align-top text-[16px] leading-6 font-medium tracking-[-0.02em] text-on-ground-muted transition-[background-color,color,opacity] duration-150 outline-none hover:bg-current/6 hover:text-on-ground focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none starting:opacity-0"
          >
            Start over
          </button>
        )}
      </div>
      <p role="status" className="sr-only">
        {count === 1 ? "1 match" : `${count} matches`}
      </p>
    </div>
  )
}
