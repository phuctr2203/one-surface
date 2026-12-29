"use client"

import { useEffect, useRef, useState } from "react"
import { Flight } from "./flight"
import { isStill } from "./motion"
import { told } from "./told"

const STEP = 75

type Props = {
  /** What is being done while working, and then what came of it: "Thinking", then "Thought for 4 seconds". */
  children: string
  working: boolean
  className?: string
}

/** Says that something is being worked on. Light walks through the letters, and the letters then become the result. */
export function ShimmerText({ children, working, className = "" }: Props) {
  const [last, setLast] = useState(children)
  const [appeared] = useState(working)
  const lit = useRef<HTMLSpanElement>(null)
  if (working && last !== children) setLast(children)

  useEffect(() => {
    if (!working || isStill()) return
    const letters = [...lit.current!.children] as HTMLElement[]
    const duration = letters.length * STEP + 900
    const at = (ms: number) => ms / duration
    const steps = letters.map((el, i) =>
      el.animate(
        [
          { opacity: 0, easing: "ease-out" },
          { opacity: 1, offset: at(160), easing: "ease-in-out" },
          { opacity: 0, offset: at(640) },
          { opacity: 0 },
        ],
        { duration, delay: i * STEP, iterations: Infinity },
      ),
    )
    return () => {
      for (const s of steps) s.pause()
      setTimeout(() => steps.forEach((s) => s.cancel()), 400)
    }
  }, [working, last])

  return (
    <span ref={appeared ? told : undefined} role={appeared ? undefined : "status"} className={`relative inline-block align-top ${className}`}>
      <span className={`transition-colors duration-500 motion-reduce:transition-none ${working ? "text-current/60" : ""}`}>
        <Flight by="letter" fit when={children}>
          {children}
        </Flight>
      </span>
      <span ref={lit} aria-hidden="true" className={`pointer-events-none absolute top-0 left-0 whitespace-pre transition-opacity duration-150 motion-reduce:hidden ${working ? "" : "opacity-0"}`}>
        {[...last].map((c, i) => (
          <span key={i} className="opacity-0">
            {c}
          </span>
        ))}
      </span>
    </span>
  )
}
