"use client"

import { useRef, useState, type ReactNode } from "react"
import { ActionRows, type Action } from "./action-menu"
import { arrowKeys } from "./button"
import { Shared, Surface, type SurfaceProps } from "./surface"

const HOLD = 450

type Props = {
  /** What the item is, for screen readers: "Q4 report". */
  label: string
  actions: Action[]
  /** Runs on a normal press. */
  onOpen?: () => void
  align?: SurfaceProps["align"]
  /** The item itself. Color its text with text-current, since it turns bright when it opens. */
  children: ReactNode
}

/** An item that grows into its own actions on right-click, a long press, or the menu key. */
export function RightClickMenu({ label, actions, onOpen, align, children }: Props) {
  const [open, setOpen] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const from = useRef({ x: 0, y: 0 })
  const close = () => setOpen(false)
  const show = () => {
    clearTimeout(timer.current)
    setOpen(true)
  }
  const item = (
    <Shared id="item" className="block! w-full whitespace-normal!">
      {children}
    </Shared>
  )

  return (
    <Surface block quiet view={open ? "actions" : "rest"} label={`Actions for ${label}`} align={align} onDismiss={close}>
      {open ? (
        <div className="w-full min-w-75" onKeyDown={arrowKeys} onContextMenu={(e) => e.preventDefault()}>
          {item}
          <div className="px-3 pb-3">
            <ActionRows actions={actions} onClose={close} />
          </div>
        </div>
      ) : (
        <button
          type="button"
          aria-label={label}
          aria-haspopup="dialog"
          onClick={onOpen}
          onContextMenu={(e) => {
            e.preventDefault()
            show()
          }}
          onPointerDown={(e) => {
            if (e.pointerType === "mouse") return
            from.current = { x: e.clientX, y: e.clientY }
            timer.current = setTimeout(show, HOLD)
          }}
          onPointerMove={(e) => Math.hypot(e.clientX - from.current.x, e.clientY - from.current.y) > 8 && clearTimeout(timer.current)}
          onPointerUp={() => clearTimeout(timer.current)}
          onPointerCancel={() => clearTimeout(timer.current)}
          className="block w-full cursor-pointer rounded-surface text-left transition-colors duration-150 select-none [-webkit-touch-callout:none] hover:bg-current/6 outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-focus"
        >
          {item}
        </button>
      )}
    </Surface>
  )
}
