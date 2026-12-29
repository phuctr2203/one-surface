"use client"

import { Fragment, type ReactNode } from "react"
import { PART, Strip } from "./strip"

export type GroupAction = {
  label: string
  /** Shown in place of the label. The label appears when you point at it. */
  icon?: ReactNode
  disabled?: boolean
  onSelect: () => void
}

/** Two to five related actions in one shape, such as undo and redo. */
export function ButtonGroup({ label, actions }: { label: string; actions: GroupAction[] }) {
  return (
    <Strip label={label}>
      {actions.map((a, i) => (
        <Fragment key={a.label}>
          {i > 0 && !a.icon && <span aria-hidden="true" className="relative h-4.5 w-px shrink-0 bg-on-ground/16" />}
          <button type="button" data-part="" data-name={a.icon ? a.label : undefined} aria-label={a.icon ? a.label : undefined} disabled={a.disabled} onClick={a.onSelect} className={`${PART} ${a.icon ? "w-12 px-0!" : ""}`}>
            {a.icon ?? a.label}
          </button>
        </Fragment>
      ))}
    </Strip>
  )
}
