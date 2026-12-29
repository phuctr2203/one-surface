"use client"

import { useLayoutEffect, useRef, type HTMLAttributes, type ReactNode } from "react"
import { isStill } from "./motion"

const MOVE = "duration-360 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none"

type Props = Omit<HTMLAttributes<HTMLDivElement>, "className"> & {
  /** How many pixels it grows below its lower edge. Zero when closed. */
  grown: number
  /** What it grows into. */
  below: ReactNode
  wrong?: boolean
  off?: boolean
  children: ReactNode
}

/** A field whose lower edge grows into a list while someone types. The caret stays, and neighbours don't move. */
export function GrowField({ grown, below, wrong, off, children, ...props }: Props) {
  const list = useRef<HTMLDivElement>(null)
  const open = grown > 0

  useLayoutEffect(() => {
    if (!open) return
    const box = list.current!.parentElement!.getBoundingClientRect()
    const past = box.bottom + grown + 12 - document.documentElement.clientHeight
    const by = Math.min(past, box.top - 12)
    if (by > 0) window.scrollBy({ top: by, behavior: isStill() ? "auto" : "smooth" })
  }, [open])

  return (
    <div className={`group/field relative text-on-ground transition-colors duration-200 focus-within:text-ink ${off ? "text-on-ground-muted" : ""} ${open ? "z-50" : "z-0 [transition:color_200ms,z-index_0s_360ms]"}`} {...props}>
      <div
        aria-hidden="true"
        style={{ bottom: -grown }}
        className={`absolute inset-x-0 top-0 rounded-surface transition-[bottom,background-color] group-focus-within/field:bg-surface ${MOVE} ${off ? "bg-quiet/50" : "bg-quiet"} ${wrong ? "not-group-focus-within/field:outline-2 not-group-focus-within/field:-outline-offset-2 not-group-focus-within/field:outline-on-ground-alert group-focus-within/field:outline-6 group-focus-within/field:outline-ground" : "outline-6 outline-ground"}`}
      />
      <div className="relative">{children}</div>
      <div ref={list} style={{ height: grown }} className={`absolute inset-x-0 top-full overflow-clip rounded-b-surface transition-[height] ${MOVE}`}>
        {below}
      </div>
    </div>
  )
}
