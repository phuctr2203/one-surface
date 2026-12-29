"use client"

import { useId, useState } from "react"
import { FieldNote, noteId, type FieldProps } from "./field"
import { useSpotlight } from "./motion"

export type Choice = { value: string; label: string; detail?: string; disabled?: boolean }

type Props = FieldProps & {
  options: Choice[]
  value?: string
  defaultValue?: string
  onChange?: (value: string) => void
  name?: string
}

const ROW = "flex min-h-12 flex-col justify-center rounded-inner px-3.5 py-3 text-[16px] leading-6 font-medium tracking-[-0.02em]"
const DETAIL = "text-[14px] leading-5 font-normal tracking-[-0.01em] text-pretty"

/** Two to six choices, all visible. The surface slides to the one you pick. */
export function RadioGroup({ label, hint, error, options, value, defaultValue, onChange, name }: Props) {
  const id = useId()
  const [own, setOwn] = useState(defaultValue)
  const picked = value ?? own
  const { box, lit } = useSpotlight<HTMLDivElement, HTMLDivElement>(picked)
  const note = noteId(id, { hint, error })

  return (
    <fieldset aria-describedby={note} aria-invalid={error ? true : undefined} className="w-full min-w-0">
      <legend className="px-5 pb-2 text-[14px] leading-5 font-medium tracking-[-0.01em]">{label}</legend>
      <div ref={box} className={`group relative rounded-surface bg-quiet p-3 outline-2 -outline-offset-2 ${error ? "outline-on-ground-alert" : "outline-transparent"}`}>
        {options.map((o) => (
          <label
            key={o.value}
            data-value={o.value}
            className={`${ROW} cursor-pointer has-[:disabled]:cursor-not-allowed has-[:disabled]:text-on-ground-muted has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2 has-[:focus-visible]:outline-focus`}
          >
            <input
              type="radio"
              name={name ?? id}
              value={o.value}
              checked={o.value === picked}
              disabled={o.disabled}
              aria-labelledby={`${id}-${o.value}`}
              aria-describedby={o.detail && `${id}-${o.value}-detail`}
              onChange={() => {
                setOwn(o.value)
                onChange?.(o.value)
              }}
              className="absolute opacity-0"
            />
            <span id={`${id}-${o.value}`}>{o.label}</span>
            {o.detail && (
              <span id={`${id}-${o.value}-detail`} className={`${DETAIL} text-on-ground-muted`}>
                {o.detail}
              </span>
            )}
          </label>
        ))}
        <div ref={lit} aria-hidden="true" className="pointer-events-none absolute inset-0 bg-surface p-3 text-ink [clip-path:inset(50%)]">
          {options.map((o) => (
            <div key={o.value} className={`${ROW} group-has-[:focus-visible]:outline-2 group-has-[:focus-visible]:-outline-offset-2 group-has-[:focus-visible]:outline-focus`}>
              <span>{o.label}</span>
              {o.detail && <span className={`${DETAIL} text-ink-muted`}>{o.detail}</span>}
            </div>
          ))}
        </div>
      </div>
      <FieldNote id={id} hint={hint} error={error} />
    </fieldset>
  )
}
