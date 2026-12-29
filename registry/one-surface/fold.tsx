"use client"

import { useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { isStill } from "./motion"

/** Opens and closes by height. Clips only while it moves, so a surface inside can still grow past it. */
export function Fold({ open, children }: { open: boolean; children: ReactNode }) {
  const [shown, setShown] = useState(open)
  const box = useRef<HTMLDivElement>(null)
  const height = useRef<number>(undefined)
  if (open && !shown) setShown(true)

  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const from = height.current
    const to = open ? el.offsetHeight : 0
    let move: Animation | undefined
    if (from !== undefined && from !== to && !isStill()) {
      el.style.overflow = "clip"
      move = el.animate([{ height: `${from}px`, opacity: from ? 1 : 0 }, { height: `${to}px`, opacity: open ? 1 : 0 }], { duration: 380, easing: "cubic-bezier(.22,1,.36,1)", fill: "forwards" })
      move.onfinish = () => {
        el.style.overflow = ""
        if (open) move!.cancel()
        else setShown(false)
      }
    } else if (!open) setShown(false)
    return () => {
      height.current = el.isConnected ? el.offsetHeight : 0
      move?.cancel()
      el.style.overflow = ""
    }
  }, [open])

  useLayoutEffect(() => {
    if (!open && height.current === undefined) height.current = 0
  }, [open])

  if (!shown) return null
  return (
    <div ref={box} inert={!open}>
      {children}
    </div>
  )
}
