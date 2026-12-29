"use client"

import { useRef, useState } from "react"
import { Tick } from "./button"
import { useKeepFocus } from "./keep-focus"

export type Step = {
  label: string
  /** One word, for when it isn't its turn. Shown where there is room. */
  short?: string
}

type Props = {
  /** What the steps lead to, for screen readers: "Checkout". */
  label: string
  /** Three to six. */
  steps: Step[]
  /** Which one it is now, counting from 0. The number of steps means all are finished. */
  at: number
  /** Lets people press a finished step to go back to it. */
  onBack?: (to: number) => void
  /** What it says once all are finished. */
  doneLabel?: string
}

const GLIDE = "duration-520 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none"

/** Where you are in something with an end. The bright part grows into the next step, which writes out its name. */
export function Steps({ label, steps, at, onBack, doneLabel = "All done" }: Props) {
  const whole = useRef<HTMLElement>(null)
  useKeepFocus(whole)
  const [aim, setAim] = useState<number>()
  const finished = at >= steps.length
  const now = Math.min(at, steps.length - 1)
  const short = (i: number) => steps[i].short ?? steps[i].label
  const back = onBack && !finished && at > 0
  const name = finished ? doneLabel : back && aim !== undefined && aim < at ? `Back to ${short(aim)}` : steps[now].label
  const lit = finished ? "bg-done text-on-state" : "bg-surface text-ink"

  const parts = (li: boolean) =>
    steps.map((s, i) => {
      const on = i === now
      const Part = li ? "li" : "span"
      return (
        <Part key={s.label} aria-current={li && on && !finished ? "step" : undefined} style={{ flexGrow: on ? 1 : 0 }} className={`relative flex min-w-0 shrink-0 basis-(--part) items-center overflow-clip transition-[flex-grow] ${GLIDE}`}>
          {li && <span className="sr-only">{`${s.label}${i < at ? ", finished" : ""}`}</span>}
          <span aria-hidden="true" className="grid w-13 shrink-0 place-items-center tabular-nums">
            {i < at ? <Tick /> : i + 1}
          </span>
          <span aria-hidden="true" className={`absolute inset-y-0 right-2 left-12 hidden items-center transition-opacity duration-300 @3xl/steps:flex ${on ? "opacity-0" : ""}`}>
            <span className="truncate">{short(i)}</span>
          </span>
          <span aria-hidden="true" className={`absolute inset-y-0 right-5 left-12 flex items-center justify-between gap-4 transition-opacity duration-300 ${on ? "" : "opacity-0"}`}>
            <span key={on ? name : s.label} className="truncate text-[20px] leading-7 tracking-[-0.03em] transition-opacity duration-300 starting:opacity-0">
              {on ? name : s.label}
            </span>
            {!finished && <span className="shrink-0 text-[14px] font-normal tracking-[-0.01em] tabular-nums">{`${i + 1} of ${steps.length}`}</span>}
          </span>
          {li && back && i < at && (
            <button
              type="button"
              aria-label={`Back to ${s.label}`}
              onClick={() => {
                setAim(undefined)
                onBack(i)
              }}
              onPointerEnter={(e) => e.pointerType === "mouse" && setAim(i)}
              onPointerLeave={() => setAim(undefined)}
              onFocus={(e) => e.target.matches(":focus-visible") && setAim(i)}
              onBlur={() => setAim(undefined)}
              className="absolute inset-0 z-10 cursor-pointer rounded-surface transition-colors duration-150 outline-none hover:bg-ink/9 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-solid focus-visible:outline-focus"
            />
          )}
        </Part>
      )
    })

  const line = (
    <span className={`absolute inset-y-0 right-5 left-0 flex items-center transition-[translate] ${GLIDE} ${back || finished ? "translate-x-12" : "translate-x-5"}`}>
      {(back || finished) && (
        <span className="absolute -left-12 grid w-13 place-items-center">
          {finished ? (
            <Tick />
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          )}
        </span>
      )}
      <span className="mr-8 truncate">{finished ? doneLabel : `Step ${at + 1} of ${steps.length}, ${steps[now].label}`}</span>
    </span>
  )

  return (
    <nav ref={whole} aria-label={label} className="@container/steps w-full text-[16px] leading-6 font-medium tracking-[-0.02em]">
      <div className="relative h-14 rounded-surface bg-quiet [--part:52px] @max-sm/steps:hidden @3xl/steps:[--part:136px]">
        <ol className="flex h-full text-on-ground-muted">{parts(true)}</ol>
        <div aria-hidden="true" style={{ clipPath: `inset(0 calc(var(--part) * ${steps.length - 1 - now}) 0 0 round 28px)` }} className={`pointer-events-none absolute inset-0 flex transition-[clip-path,background-color] ${GLIDE} ${lit}`}>
          {parts(false)}
        </div>
      </div>
      <div className="relative h-14 overflow-clip rounded-surface bg-quiet @sm/steps:hidden">
        {line}
        <div aria-hidden="true" style={{ clipPath: `inset(0 ${100 - (100 * (now + 1)) / steps.length}% 0 0 round 28px)` }} className={`pointer-events-none absolute inset-0 transition-[clip-path,background-color] ${GLIDE} ${lit}`}>
          {line}
        </div>
        {back && (
          <button
            type="button"
            aria-label={`Back to ${steps[at - 1].label}`}
            onClick={() => onBack(at - 1)}
            className="absolute inset-y-0 left-0 w-13 cursor-pointer rounded-surface outline-none focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-solid focus-visible:outline-focus"
          />
        )}
      </div>
    </nav>
  )
}
