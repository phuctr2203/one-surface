"use client"

import { useId, type InputHTMLAttributes } from "react"

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  label: string
  /** One line of detail under the label. */
  detail?: string
}

/** For settings that take effect at once. Use a Checkbox when there is a save button. The knob stretches on its way across and lands round. */
export function Switch({ label, detail, id, className = "", ...props }: Props) {
  const auto = useId()
  const own = id ?? auto
  return (
    <label data-off={props.disabled || undefined} className={`group relative flex min-h-12 cursor-pointer items-center justify-between gap-6 py-2 has-[:disabled]:cursor-not-allowed has-[:disabled]:text-on-ground-muted ${className}`}>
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
      <input id={own} type="checkbox" role="switch" aria-labelledby={`${own}-label`} aria-describedby={detail && `${own}-detail`} className="peer sr-only" {...props} />
      <span
        aria-hidden="true"
        className="relative h-8 w-13 shrink-0 rounded-full bg-quiet text-on-ground-muted transition-[background-color,color] duration-200 ease-out peer-checked:bg-surface peer-checked:text-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus peer-disabled:opacity-40 motion-reduce:transition-none peer-checked:*:right-1 peer-checked:*:left-6 peer-checked:*:duration-[360ms,180ms] group-[:active:not(:has(:disabled))]:*:right-5 group-[:active:not(:has(:disabled))]:*:duration-300 group-[:active:not(:has(:disabled))]:*:ease-[cubic-bezier(.3,1.35,.5,1)] peer-checked:group-[:active:not(:has(:disabled))]:*:right-1 peer-checked:group-[:active:not(:has(:disabled))]:*:left-5 peer-checked:group-[:active:not(:has(:disabled))]:*:duration-300"
      >
        {/* The edge in front takes half as long as the one behind, so the knob stretches on its way. */}
        <span className="absolute inset-y-1 right-6 left-1 rounded-full bg-current transition-[left,right] duration-[180ms,360ms] ease-in-out motion-reduce:transition-none" />
      </span>
    </label>
  )
}
