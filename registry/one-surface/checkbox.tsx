"use client"

import { useEffect, useId, useRef, type InputHTMLAttributes } from "react"
import { FieldNote, noteId } from "./field"

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  label: string
  /** One line of detail under the label. */
  detail?: string
  error?: string
  /** Some, but not all, of the things below it are checked. */
  mixed?: boolean
}

export function Checkbox({ label, detail, error, mixed = false, id, className = "", ...props }: Props) {
  const auto = useId()
  const own = id ?? auto
  const input = useRef<HTMLInputElement>(null)
  const about = [detail && `${own}-detail`, noteId(own, { error })].filter(Boolean).join(" ")

  useEffect(() => {
    input.current!.indeterminate = mixed
  }, [mixed, props.checked])

  return (
    <div data-off={props.disabled || undefined} className={className}>
      <label className="group relative flex min-h-11 cursor-pointer items-start gap-3 py-2.5 has-[:disabled]:cursor-not-allowed has-[:disabled]:text-on-ground-muted">
        <input ref={input} id={own} type="checkbox" aria-invalid={!!error} aria-labelledby={`${own}-label`} aria-describedby={about || undefined} className="peer sr-only" {...props} />
        <span
          aria-hidden="true"
          className={`relative grid size-6 shrink-0 place-items-center rounded-lg border-2 text-ink transition-[background-color,border-color,scale] duration-200 ease-out group-[:active:not(:has(:disabled))]:scale-90 peer-checked:border-surface peer-checked:bg-surface peer-indeterminate:border-surface peer-indeterminate:bg-surface peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus peer-disabled:opacity-40 motion-reduce:transition-none peer-checked:[&_.tick]:[stroke-dashoffset:0] peer-indeterminate:[&_.bar]:scale-x-100 peer-indeterminate:[&_.tick]:[stroke-dashoffset:1] ${error ? "border-on-ground-alert" : "border-on-ground-muted group-hover:border-on-ground"}`}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" className="absolute">
            <path d="M3 8.5l3.25 3.25L13 4.75" pathLength={1} className="tick transition-[stroke-dashoffset] duration-250 ease-out [stroke-dasharray:1_2] [stroke-dashoffset:1.15] motion-reduce:transition-none" />
          </svg>
          <span className="bar absolute h-[2.25px] w-2.5 scale-x-0 rounded-full bg-current transition-[scale] duration-200 ease-out motion-reduce:transition-none" />
        </span>
        <span className="min-w-0">
          <span id={`${own}-label`} className="block text-[16px] leading-6 tracking-[-0.015em]">
            {label}
          </span>
          {detail && (
            <span id={`${own}-detail`} className="block text-[14px] leading-5 text-pretty tracking-[-0.01em] text-on-ground-muted">
              {detail}
            </span>
          )}
        </span>
      </label>
      <div className="-mt-1 pl-4 empty:hidden">
        <FieldNote id={own} error={error} />
      </div>
    </div>
  )
}
