"use client"

import { useRef, useState, type ReactNode } from "react"
import { useKeepFocus } from "./keep-focus"

type Props = {
  label: string
  role?: "group" | "toolbar"
  children: ReactNode
}

/** The look of one part. Add data-part, and data-name when it shows only an icon. */
export const PART =
  "relative flex h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-[22px] px-4 text-[16px] font-medium tracking-[-0.02em] whitespace-nowrap select-none transition-[scale] duration-150 outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-focus active:scale-[.96] disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100 motion-reduce:transition-none"

/** One shape for several controls. A soft light follows the pointer, and the shape grows by a line to name an icon. */
export function Strip({ label, role = "group", children }: Props) {
  const box = useRef<HTMLDivElement>(null)
  useKeepFocus(box)
  const [name, setName] = useState<string>()
  const [last, setLast] = useState("")
  const [spot, setSpot] = useState<{ left: number; width: number; on: boolean; jump: boolean }>()

  const point = (target: EventTarget) => {
    const part = (target as Element).closest<HTMLElement>("[data-part]:not(:disabled)")
    if (!part) return
    const next = part.dataset.name
    setName(next)
    if (next) setLast(next)
    setSpot((s) => ({ left: part.offsetLeft, width: part.offsetWidth, on: true, jump: !s?.on }))
  }
  const leave = () => {
    setName(undefined)
    setSpot((s) => s && { ...s, on: false })
  }

  return (
    <div
      ref={box}
      role={role}
      aria-label={label}
      onPointerOver={(e) => e.pointerType === "mouse" && point(e.target)}
      onPointerLeave={leave}
      onFocus={(e) => e.target.matches(":focus-visible") && point(e.target)}
      onBlur={leave}
      className={`relative inline-flex max-w-full items-center p-0.5 align-top text-on-ground ${name ? "z-20" : ""}`}
    >
      <span
        aria-hidden="true"
        className={`absolute top-0 left-1/2 w-max min-w-full -translate-x-1/2 overflow-hidden rounded-surface bg-quiet text-center text-[14px] leading-5 font-medium tracking-[-0.01em] transition-[height] duration-300 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none ${name ? "h-19 ring-6 ring-ground delay-300" : "h-full"}`}
      >
        <span key={last} className="absolute inset-x-0 top-12.5 px-4 transition-opacity duration-200 starting:opacity-0">
          {last}
        </span>
        <span className="invisible px-4">{last}</span>
      </span>
      {spot && (
        <span
          aria-hidden="true"
          style={{ left: spot.left, width: spot.width }}
          className={`absolute top-0.5 h-11 rounded-[22px] bg-on-ground/9 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none ${spot.on ? "" : "opacity-0"} ${spot.jump ? "transition-opacity duration-150" : "transition-[left,width,opacity] duration-300"}`}
        />
      )}
      {children}
    </div>
  )
}
