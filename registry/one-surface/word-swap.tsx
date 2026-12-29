"use client"

import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { isStill, spring } from "./motion"

const SWEEP = 640

type Props = {
  /** The words that change. It goes through them once and stays on the last, so end with the one that sums it up. */
  words: string[]
  /** What comes before the word: "Built for". */
  before?: string
  /** What comes after it, such as a full stop. */
  after?: string
  /** How long each word stays. */
  seconds?: number
}

/** One word in a headline that changes. An edge passes through it, with the old letters ahead and the new ones behind. */
export function WordSwap({ words, before = "", after = "", seconds = 1.7 }: Props) {
  const [at, setAt] = useState(0)
  const [apart, setApart] = useState(false)
  const root = useRef<HTMLSpanElement>(null)
  const slot = useRef<HTMLSpanElement>(null)
  const width = useRef<number>(undefined)
  const last = words.length - 1

  useEffect(() => {
    if (at >= last) return
    let timer: ReturnType<typeof setTimeout>
    const watch = new IntersectionObserver(([e]) => {
      clearTimeout(timer)
      if (e.isIntersecting) timer = setTimeout(() => setAt(isStill() ? last : at + 1), isStill() ? 0 : seconds * 1000)
    })
    watch.observe(root.current!)
    return () => {
      clearTimeout(timer)
      watch.disconnect()
    }
  }, [at, last, seconds])

  /* When any of the words would wrap, all of them start on their own line. Nothing moves from line to line halfway. */
  useLayoutEffect(() => {
    const check = () => setApart([...root.current!.querySelectorAll<HTMLElement>("[data-try]")].some((el) => el.offsetTop > el.offsetHeight / 2))
    check()
    const watch = new ResizeObserver(check)
    watch.observe(root.current!)
    return () => watch.disconnect()
  }, [words, before, after])

  useLayoutEffect(() => {
    const [old, edge, now] = [...slot.current!.children] as HTMLElement[]
    const from = width.current
    const to = now.offsetWidth
    width.current = to
    if (from === undefined || !at || isStill()) return
    const far = Math.max(from, to)
    const gap = parseFloat(getComputedStyle(now).fontSize) * 0.06
    const move = { duration: SWEEP, easing: "cubic-bezier(.6,0,.2,1)" }
    const cut = (left: number, right: number) => ({ clipPath: `inset(-20% ${right}px -20% ${left}px)` })
    const running = [
      now.animate([cut(-far, to + gap), cut(-far, to - far + gap)], move),
      old.animate([{ ...cut(gap, -far), visibility: "visible" }, { ...cut(far + gap, -far), visibility: "visible" }], move),
      edge.animate([{ transform: "translateX(0px)" }, { transform: `translateX(${far}px)` }], move),
      edge.firstElementChild!.animate([{ scale: "1 0" }, { scale: "1 1", offset: 0.22 }, { scale: "1 1", offset: 0.78 }, { scale: "1 0" }], SWEEP),
      slot.current!.animate([{ width: `${from}px` }, { width: `${to}px` }], { duration: SWEEP, easing: spring() }),
    ]
    return () => running.forEach((a) => a.cancel())
  }, [at])

  const space = before && " "
  return (
    <span ref={root} className="relative grid">
      <span className="sr-only">{`${before}${space}${words.join(", ")}${after}`}</span>
      {words.map((w) => (
        <span key={w} aria-hidden="true" className="invisible text-wrap [grid-area:1/1]">
          {before}
          {space}
          <span data-try="" className="inline-block whitespace-nowrap">
            {w}
          </span>
          {after}
        </span>
      ))}
      <span aria-hidden="true" className="text-wrap [grid-area:1/1]">
        {before}
        {apart && before ? <br /> : space}
        <span ref={slot} className="relative inline-block whitespace-nowrap">
          <span className="invisible absolute top-0 left-0">{words[at - 1]}</span>
          <span className="absolute inset-y-[.06em] -left-[.025em] w-[.05em]">
            <span className="block h-full scale-y-0 rounded-full bg-current" />
          </span>
          <span className="inline-block">{words[at]}</span>
        </span>
        {after}
      </span>
    </span>
  )
}
