"use client"

import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import { Flight } from "./flight"
import { IconMorph } from "./icon-morph"

const query = "(prefers-reduced-motion: reduce)"
const listen = (f: () => void) => {
  const media = matchMedia(query)
  media.addEventListener("change", f)
  return () => media.removeEventListener("change", f)
}

type Props = {
  /** What the facts are about, for screen readers: "Today at Northwind". */
  label: string
  /** Two to six short facts. Words that two facts share stay in place, so start them alike. */
  facts: string[]
  /** How long each one stays. */
  seconds?: number
  className?: string
}

/** Short facts, one after the other. Only the words that differ roll. The ring shows how long is left, and waits while you point at it. */
export function RollingWords({ label, facts, seconds = 4, className = "text-[24px] leading-8 font-medium tracking-[-0.035em]" }: Props) {
  const [at, setAt] = useState(0)
  const [paused, setPaused] = useState(false)
  const [held, setHeld] = useState(false)
  const still = useSyncExternalStore(listen, () => matchMedia(query).matches, () => false)
  const ring = useRef<SVGCircleElement>(null)
  const clock = useRef<Animation>(undefined)
  const now = at % facts.length
  const waits = paused || held

  useEffect(() => {
    if (still) return
    const run = ring.current!.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: seconds * 1000, fill: "forwards" })
    run.onfinish = () => setAt((n) => n + 1)
    clock.current = run
    return () => {
      run.onfinish = null
      run.cancel()
    }
  }, [at, seconds, still])

  useEffect(() => {
    if (waits) clock.current?.pause()
    else if (clock.current?.playState === "paused") clock.current.play()
  }, [waits, at, still])

  return (
    <div role="group" aria-label={label} onPointerEnter={(e) => e.pointerType === "mouse" && setHeld(true)} onPointerLeave={() => setHeld(false)} onFocus={(e) => e.target.matches(":focus-visible") && setHeld(true)} onBlur={() => setHeld(false)} className="flex w-full items-center gap-3">
      <button
        type="button"
        aria-label={still ? "Next fact" : paused ? "Play" : "Pause"}
        onClick={() => {
          if (still) return setAt(at + 1)
          setPaused(!paused)
          setHeld(false)
        }}
        className="relative grid size-11 shrink-0 cursor-pointer place-items-center rounded-full text-on-ground-muted transition-colors duration-150 outline-none hover:text-on-ground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus motion-reduce:transition-none"
      >
        <svg width="44" height="44" viewBox="0 0 44 44" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" className="absolute inset-0 -rotate-90" aria-hidden="true">
          <circle cx="22" cy="22" r="20" className="opacity-20" />
          <circle ref={ring} cx="22" cy="22" r="20" pathLength={1} strokeDasharray="1 2" strokeDashoffset={1} className="text-on-ground motion-reduce:hidden" />
        </svg>
        <IconMorph icon={still ? "arrow" : paused ? "play" : "pause"} size={18} />
      </button>
      <ul className="sr-only">
        {facts.map((f) => (
          <li key={f}>{f}</li>
        ))}
      </ul>
      <div aria-hidden="true" className={`grid min-w-0 flex-1 items-center text-pretty ${className}`}>
        {facts.map((f) => (
          <span key={f} className="invisible [grid-area:1/1]">
            {f}
          </span>
        ))}
        <Flight by="word" roll when={now} className="[grid-area:1/1]">
          {facts[now]}
        </Flight>
      </div>
    </div>
  )
}
