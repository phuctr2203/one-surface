"use client"

import { useState, type ReactNode } from "react"
import { arrowKeys, Row, Trigger } from "./button"
import { Shared, Surface, type SurfaceProps } from "./surface"

export type Action = {
  label: string
  /** Short detail on the right, such as a date or a shortcut. */
  hint?: string
  /** Destroys something. For anything hard to undo, use ConfirmAction instead. */
  danger?: boolean
  disabled?: boolean
  onSelect: () => void
}

type Props = {
  label: string
  actions: Action[]
  /** Shows an icon at rest in place of the label. Plain `icon` shows three dots. */
  icon?: ReactNode
  align?: SurfaceProps["align"]
  quiet?: boolean
}

const dots = (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" className="block" aria-hidden="true">
    <circle cx="5" cy="12" r="2" />
    <circle cx="12" cy="12" r="2" />
    <circle cx="19" cy="12" r="2" />
  </svg>
)

/** The choices themselves, for any surface that grows into actions. */
export function ActionRows({ actions, onClose }: { actions: Action[]; onClose: () => void }) {
  const firstOpen = actions.findIndex((a) => !a.disabled)
  return actions.map((a, i) => (
    <Row
      key={a.label}
      disabled={a.disabled}
      className={a.danger ? "text-ink-danger" : ""}
      data-autofocus={i === firstOpen ? "" : undefined}
      onClick={() => {
        onClose()
        a.onSelect()
      }}
    >
      {a.label}
      {a.hint && <span className="text-[14px] font-normal text-ink-muted">{a.hint}</span>}
    </Row>
  ))
}

/** Two to seven actions on one thing. */
export function ActionMenu({ label, actions, icon: given, align, quiet }: Props) {
  const icon = given === true ? dots : given
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  return (
    <Surface view={open ? "actions" : "rest"} label={label} align={align} quiet={quiet} onDismiss={close}>
      {open ? (
        <div className="w-75 max-w-full p-3" onKeyDown={arrowKeys}>
          <button type="button" data-close="" aria-label={`Close ${label}`} onClick={close} className="flex h-12 w-full cursor-pointer items-center justify-between rounded-inner px-3.5 outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-focus text-[16px] font-medium tracking-[-0.02em] text-ink-muted">
            <Shared id="label">{label}</Shared>
            {icon ? (
              <Shared id="icon">{icon}</Shared>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            )}
          </button>
          <ActionRows actions={actions} onClose={close} />
        </div>
      ) : (
        <Trigger icon={!!icon} aria-label={icon ? `Actions for ${label}` : undefined} aria-haspopup="dialog" onClick={() => setOpen(true)}>
          {icon ? <Shared id="icon">{icon}</Shared> : <Shared id="label">{label}</Shared>}
        </Trigger>
      )}
    </Surface>
  )
}
