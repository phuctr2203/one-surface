"use client"

import { useState, type ReactNode } from "react"
import { Button } from "./button"
import { Shared, Surface } from "./surface"

type Props = {
  title: string
  /** One line under the title at rest. */
  detail?: string
  /** An amount or a state in one or two words. It travels too. */
  value?: string
  /** Facts, shown as label and value. */
  facts?: { label: string; value: ReactNode }[]
  /** Anything else about it. Draw it in surface colors, and don't put another surface inside. */
  children?: ReactNode
  /** Buttons at the bottom. Use solid for the main one and soft for the rest. */
  actions?: (close: () => void) => ReactNode
}

/** A row that grows into everything about itself. Use instead of a drawer or a separate page. */
export function DetailPanel({ title, detail, value, facts, children, actions }: Props) {
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  return (
    <Surface block quiet view={open ? "detail" : "rest"} label={title} onDismiss={close}>
      {open ? (
        <div className="w-0 min-w-full p-3">
          <div className="flex items-start justify-between gap-2 pl-4">
            <p className="min-w-0 pt-2 text-[32px] leading-9 font-medium tracking-[-0.045em]">
              <Shared id="title" className="max-w-full whitespace-normal! wrap-anywhere">
                {title}
              </Shared>
            </p>
            <Button look="plain" icon data-autofocus="" aria-label="Close" onClick={close}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </Button>
          </div>
          <div className="px-4 pt-1 pb-5">
            {value && (
              <p className="text-[32px] leading-9 tracking-[-0.045em] text-ink-muted tabular-nums">
                <Shared id="value">{value}</Shared>
              </p>
            )}
            {facts && (
              <dl className="mt-6">
                {facts.map((f) => (
                  <div key={f.label} className="flex justify-between gap-6 border-t border-ink/12 py-2.5 text-[16px] leading-6 tracking-[-0.015em]">
                    <dt className="shrink-0 text-ink-muted">{f.label}</dt>
                    <dd className="min-w-0 text-right wrap-anywhere">{f.value}</dd>
                  </div>
                ))}
              </dl>
            )}
            {children && <div className="mt-4 text-[16px] leading-6 tracking-[-0.015em] text-pretty">{children}</div>}
          </div>
          {actions && <div className="flex flex-wrap gap-2">{actions(close)}</div>}
        </div>
      ) : (
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
          className="flex min-h-17 w-full cursor-pointer items-center justify-between gap-6 rounded-surface px-5 py-2.5 text-left transition-colors duration-150 outline-none hover:bg-on-ground/6 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus"
        >
          <span className="min-w-0">
            <span title={title} className="block truncate text-[16px] leading-6 font-medium tracking-[-0.02em]">
              <Shared id="title" className="inline!">
                {title}
              </Shared>
            </span>
            {detail && <span className="block truncate text-[14px] leading-5 tracking-[-0.01em] text-on-ground-muted">{detail}</span>}
          </span>
          {value && (
            <span className="shrink-0 text-[16px] leading-6 font-medium tracking-[-0.02em] tabular-nums">
              <Shared id="value">{value}</Shared>
            </span>
          )}
        </button>
      )}
    </Surface>
  )
}
