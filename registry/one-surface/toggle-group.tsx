"use client"

import { useState, type ReactNode } from "react"
import { PART, Strip } from "./strip"

export type Toggle = {
  value: string
  label: string
  /** Shown in place of the label. The label appears when you point at it. */
  icon?: ReactNode
}

type Props = {
  label: string
  options: Toggle[]
  value?: string[]
  defaultValue?: string[]
  onChange?: (value: string[]) => void
}

/** Things that can each be on or off, such as bold and italic. Neighbours that are on join into one surface. */
export function ToggleGroup({ label, options, value, defaultValue = [], onChange }: Props) {
  const [own, setOwn] = useState(defaultValue)
  const on = value ?? own
  const lit = options.map((o) => on.includes(o.value))

  const shape = (i: number) => {
    const before = lit[i - 1]
    const after = lit[i + 1]
    if (lit[i]) return `inset(0px ${after ? 0 : 1}px 0px ${before ? 0 : 1}px round ${before ? 0 : 22}px ${after ? 0 : 22}px ${after ? 0 : 22}px ${before ? 0 : 22}px)`
    if (before) return "inset(0px 100% 0px 0px round 0px 0px 0px 0px)"
    if (after) return "inset(0px 0px 0px 100% round 0px 0px 0px 0px)"
    return "inset(50% 50% 50% 50% round 22px 22px 22px 22px)"
  }

  return (
    <Strip label={label}>
      {options.map((o, i) => (
        <button
          key={o.value}
          type="button"
          data-part=""
          data-name={o.icon ? o.label : undefined}
          aria-label={o.icon ? o.label : undefined}
          aria-pressed={lit[i]}
          onClick={() => {
            const next = lit[i] ? on.filter((v) => v !== o.value) : [...on, o.value]
            setOwn(next)
            onChange?.(next)
          }}
          className={`${PART} active:scale-100! ${o.icon ? "w-12 px-0!" : ""}`}
        >
          {o.icon ?? o.label}
          <span aria-hidden="true" style={{ clipPath: shape(i) }} className="absolute inset-y-0 -inset-x-px flex items-center justify-center bg-surface text-ink transition-[clip-path] duration-350 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none">
            {o.icon ?? o.label}
          </span>
        </button>
      ))}
    </Strip>
  )
}
