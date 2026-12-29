"use client"

import { useId, useState } from "react"
import { useSpotlight } from "./motion"

type Props = {
  /** What is being chosen, for screen readers: "Period". */
  label: string
  options: { value: string; label: string }[]
  value?: string
  defaultValue?: string
  onChange?: (value: string) => void
  /** Fills the width, with equal parts. */
  block?: boolean
}

const PART = "flex h-11 min-w-11 items-center justify-center rounded-[22px] px-4 text-[16px] leading-6 font-medium tracking-[-0.02em] whitespace-nowrap"

/** Two to four ways to look at the same thing. The surface slides to the one you pick. */
export function SegmentedControl({ label, options, value, defaultValue, onChange, block }: Props) {
  const id = useId()
  const [own, setOwn] = useState(defaultValue ?? options[0]?.value)
  const picked = value ?? own
  const { box, lit } = useSpotlight<HTMLDivElement, HTMLDivElement>(picked, 22)
  const part = `${PART} ${block ? "flex-1" : ""}`

  return (
    <div ref={box} role="radiogroup" aria-label={label} className={`group relative max-w-full rounded-surface bg-quiet p-0.5 ${block ? "flex w-full" : "inline-flex"}`}>
      {options.map((o) => (
        <label key={o.value} data-value={o.value} className={`${part} cursor-pointer text-on-ground-muted transition-colors duration-150 hover:text-on-ground`}>
          <input
            type="radio"
            name={id}
            value={o.value}
            checked={o.value === picked}
            onChange={() => {
              setOwn(o.value)
              onChange?.(o.value)
            }}
            className="absolute opacity-0"
          />
          {o.label}
        </label>
      ))}
      <div ref={lit} aria-hidden="true" className="pointer-events-none absolute inset-0 flex bg-surface p-0.5 text-ink [clip-path:inset(50%)]">
        {options.map((o) => (
          <span key={o.value} className={`${part} group-has-[:focus-visible]:outline-2 group-has-[:focus-visible]:-outline-offset-2 group-has-[:focus-visible]:outline-focus`}>
            {o.label}
          </span>
        ))}
      </div>
    </div>
  )
}
