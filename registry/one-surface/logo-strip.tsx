"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import { isStill } from "./motion"

export type StripName = {
  name: string
  /** What they do with the product, in one line. It follows the name. */
  does: string
  /** Their own mark, drawn in one color on a 24 by 24 grid. */
  mark?: ReactNode
}

type Props = {
  /** What the names have in common, for screen readers: "Who uses Northwind". */
  label: string
  names: StripName[]
  /** Said under the names while nothing is pointed at. */
  hint?: string
  /** Pixels in one second. */
  speed?: number
}

/** Names in one slow line. Point at one and the line comes to rest, and the name goes on to say what they do with it. */
export function LogoStrip({ label, names, hint = "Pick a name to see what they do with it.", speed = 36 }: Props) {
  const [on, setOn] = useState<string>()
  const [kept, setKept] = useState(false)
  const [left, setLeft] = useState(0)
  const [last, setLast] = useState(names[0])
  const root = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const line = useRef<HTMLParagraphElement>(null)
  const move = useRef<Animation>(undefined)
  const picked = names.find((n) => n.name === on)
  if (picked && picked !== last) setLast(picked)
  // A list written inside the page is a new one each time it draws. Only other names start the line again.
  const who = names.map((n) => n.name).join("|")

  useEffect(() => {
    if (isStill()) return
    const el = track.current!
    const start = () => {
      const half = el.scrollWidth / 2
      const at = move.current?.effect?.getComputedTiming().progress ?? 0
      const rate = move.current?.playbackRate ?? 1
      move.current?.cancel()
      move.current = el.animate([{ transform: "translateX(0px)" }, { transform: `translateX(${-half}px)` }], { duration: (half / speed) * 1000, iterations: Infinity })
      move.current.currentTime = at * (half / speed) * 1000
      move.current.playbackRate = rate
    }
    start()
    const watch = new ResizeObserver(start)
    watch.observe(el.firstElementChild!)
    const see = new IntersectionObserver(([e]) => (e.isIntersecting ? move.current?.play() : move.current?.pause()))
    see.observe(root.current!)
    return () => {
      watch.disconnect()
      see.disconnect()
      move.current?.cancel()
      move.current = undefined
    }
  }, [speed, who])

  /* It slows down and speeds up again, and never stops dead. */
  const stops = on !== undefined
  useEffect(() => {
    let frame = 0
    const ease = () => {
      const run = move.current
      if (!run) return
      const want = stops ? 0 : 1
      const next = run.playbackRate + (want - run.playbackRate) * 0.12
      run.playbackRate = Math.abs(next - want) < 0.01 ? want : next
      if (run.playbackRate !== want) frame = requestAnimationFrame(ease)
    }
    ease()
    return () => cancelAnimationFrame(frame)
  }, [stops])

  const point = (el: HTMLElement, name: string, by = 0) => {
    const box = root.current!.getBoundingClientRect()
    const at = el.getBoundingClientRect()
    setOn(name)
    setLeft(Math.max(0, Math.min(at.left - by - box.left, box.width - (line.current?.offsetWidth ?? 0))))
  }
  const leave = () => !kept && setOn(undefined)

  /** A name may be off to the side, so the line moves until all of it shows. */
  const bring = (el: HTMLElement, name: string) => {
    const box = root.current!.getBoundingClientRect()
    const at = el.getBoundingClientRect()
    const by = at.left < box.left ? at.left - box.left : at.right > box.right ? at.right - box.right : 0
    const run = move.current
    if (by && run) {
      const whole = Number(run.effect!.getTiming().duration)
      const start = performance.now()
      let gone = 0
      const step = (time: number) => {
        const part = 1 - (1 - Math.min(1, Math.max(0, time - start) / 420)) ** 3
        run.currentTime = (Number(run.currentTime) + (((part - gone) * by) / speed) * 1000 + whole) % whole
        gone = part
        if (part < 1 && run === move.current) requestAnimationFrame(step)
      }
      requestAnimationFrame(step)
    }
    point(el, name, by)
  }

  const row = (copy: boolean) => (
    <ul aria-hidden={copy || undefined} aria-label={copy ? undefined : label} className={`flex shrink-0 gap-3 pr-3 motion-reduce:shrink motion-reduce:flex-wrap ${copy ? "motion-reduce:hidden" : ""}`}>
      {names.map((n) => (
        <li key={n.name}>
          <button
            type="button"
            tabIndex={copy ? -1 : undefined}
            aria-label={`${n.name} ${n.does}`}
            aria-pressed={on === n.name}
            onPointerEnter={(e) => e.pointerType === "mouse" && !kept && point(e.currentTarget, n.name)}
            onFocus={(e) => e.currentTarget.matches(":focus-visible") && bring(e.currentTarget, n.name)}
            onBlur={() => {
              setKept(false)
              setOn(undefined)
            }}
            onClick={(e) => {
              if (kept && on === n.name) return setKept(false)
              setKept(true)
              bring(e.currentTarget, n.name)
            }}
            className={`flex h-20 cursor-pointer items-center gap-3 rounded-surface px-6 text-[28px] leading-9 font-medium tracking-[-0.045em] whitespace-nowrap transition-colors duration-300 outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus motion-reduce:transition-none @2xl:text-[40px] @2xl:leading-12 @2xl:tracking-[-0.055em] ${on === n.name ? "text-on-ground" : "text-on-ground-muted"}`}
          >
            {n.mark && (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" className="size-7 shrink-0 @2xl:size-9" aria-hidden="true">
                {n.mark}
              </svg>
            )}
            {n.name}
          </button>
        </li>
      ))}
    </ul>
  )

  return (
    <div
      ref={root}
      className="@container w-full"
      onPointerLeave={leave}
      onKeyDown={(e) => {
        if (e.key !== "Escape") return
        setKept(false)
        setOn(undefined)
      }}
    >
      <div className="overflow-clip">
        <div ref={track} className="flex w-max motion-reduce:w-full">
          {row(false)}
          {row(true)}
        </div>
      </div>
      <div className="relative mt-1 h-14 text-[20px] leading-7 tracking-[-0.025em] @max-2xl:text-[16px] @max-2xl:leading-6">
        <p aria-hidden="true" className={`absolute top-0 left-0 px-6 text-on-ground-muted transition-opacity duration-200 motion-reduce:transition-none ${on ? "opacity-0" : "delay-200"}`}>
          {hint}
        </p>
        <p ref={line} aria-hidden="true" style={{ left }} className={`absolute top-0 max-w-full px-6 transition-[clip-path,opacity] ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none ${on ? "delay-100 duration-500 [clip-path:inset(0)]" : "opacity-0 duration-150 [clip-path:inset(0_100%_0_0)]"}`}>
          {last.does}
        </p>
      </div>
    </div>
  )
}
