"use client"

import { useLayoutEffect, useRef, useState } from "react"
import { spring } from "./motion"

export type BandNumber = {
  /** As it should read: "$41M". Keep it under seven letters. */
  value: string
  /** What it counts, in a few words. */
  label: string
  /** Where it comes from or what it means, in one or two sentences. */
  story: string
}

/** How much the one you point at grows, and how wide its story gets. */
const GROW = 1.6
const STORY = 400
const TALLEST = 176

/** Three or four numbers that share one line. Point at one and it grows and tells its story, and the others make room. */
export function NumbersBand({ numbers }: { numbers: BandNumber[] }) {
  const root = useRef<HTMLDivElement>(null)
  const [on, setOn] = useState<number>()
  const [size, setSize] = useState<{ wide: number; letters: number[]; ease: string }>()

  /* Widths are measured once in letter heights, so everything after that is arithmetic. */
  useLayoutEffect(() => {
    const el = root.current!
    const look = () => {
      const ruler = el.querySelector<HTMLElement>("[data-ruler]")!
      setSize({ wide: el.clientWidth, letters: [...ruler.children].map((c) => (c as HTMLElement).offsetWidth / 100), ease: spring() })
    }
    look()
    document.fonts.ready.then(look)
    const watch = new ResizeObserver(look)
    watch.observe(el)
    return () => watch.disconnect()
  }, [numbers])

  const gap = 0.32
  const line = size && size.wide >= 720
  const all = size ? size.letters.reduce((n, w) => n + w, 0) + gap * (numbers.length - 1) : 1
  const rest = Math.min(TALLEST, (size?.wide ?? 0) / all)
  const free = on === undefined || !size ? 0 : all - size.letters[on] - (on === numbers.length - 1 ? gap : 0)
  const grown = on === undefined || !size ? 1 : Math.min(GROW, 1 + (0.5 * free) / size.letters[on])
  const shrunk = on === undefined || !size ? 1 : (all - size.letters[on] * grown) / (all - size.letters[on])
  const scale = numbers.map((_, i) => (on === undefined ? 1 : i === on ? grown : shrunk))
  const left = numbers.map((_, i) => numbers.slice(0, i).reduce((x, _n, k) => x + ((size?.letters[k] ?? 0) * scale[k] + gap * (on === undefined ? 1 : shrunk)) * rest, 0))
  const move = { transitionDuration: "560ms", transitionTimingFunction: size?.ease }

  return (
    <div ref={root} className="@container relative w-full">
      <div data-ruler="" aria-hidden="true" className="invisible absolute top-0 left-0 flex size-0 overflow-hidden text-[100px] leading-none font-medium tracking-[-0.065em]">
        {numbers.map((n) => (
          <span key={n.label} className="shrink-0 pr-[.065em] whitespace-nowrap tabular-nums">
            {n.value}
          </span>
        ))}
      </div>
      {line ? (
        <ul className="relative" style={{ height: Math.round(rest * GROW) + 140 }} onPointerLeave={(e) => e.pointerType === "mouse" && setOn(undefined)}>
          {numbers.map((n, i) => {
            const lit = on === undefined || on === i
            return (
              <li key={n.label} className={`transition-colors duration-300 motion-reduce:transition-none ${lit ? "" : "text-on-ground-muted"}`}>
                <button
                  type="button"
                  aria-label={`${n.value} ${n.label}`}
                  aria-expanded={on === i}
                  onPointerEnter={(e) => e.pointerType === "mouse" && setOn(i)}
                  onFocus={(e) => e.currentTarget.matches(":focus-visible") && setOn(i)}
                  onBlur={() => setOn(undefined)}
                  onClick={() => setOn(i)}
                  style={{ ...move, fontSize: rest, lineHeight: `${Math.round(rest)}px`, top: Math.round(rest * (GROW - 1)), transform: `translateX(${left[i]}px) scale(${scale[i]})` }}
                  className="absolute left-0 origin-bottom-left cursor-pointer rounded-lg pr-[.065em] text-left font-medium tracking-[-0.065em] whitespace-nowrap tabular-nums transition-transform outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-focus motion-reduce:transition-none"
                >
                  {n.value}
                </button>
                <span style={{ ...move, top: Math.round(rest * GROW) + 12, transform: `translateX(${left[i]}px)` }} className="absolute left-0 transition-transform motion-reduce:transition-none">
                  <span style={{ width: Math.max(96, (size.letters[i] * scale[i] + (on === undefined ? gap * 0.5 : 0)) * rest) }} className={`block text-[16px] leading-6 font-medium tracking-[-0.02em] text-balance transition-opacity duration-200 motion-reduce:transition-none ${lit ? "delay-75" : "opacity-0"}`}>
                    {n.label}
                  </span>
                </span>
                <p
                  style={{ width: STORY, left: Math.max(0, Math.min(left[i], size.wide - STORY)), top: Math.round(rest * GROW) + 40 }}
                  className={`absolute text-[16px] leading-6 tracking-[-0.015em] text-pretty text-on-ground-muted transition-[opacity,translate] ease-out motion-reduce:transition-none ${on === i ? "delay-150 duration-300" : "pointer-events-none translate-y-2 opacity-0 duration-100"}`}
                >
                  {n.story}
                </p>
              </li>
            )
          })}
        </ul>
      ) : (
        <ul className="grid gap-10">
          {numbers.map((n) => (
            <li key={n.label}>
              <p className="text-[clamp(72px,28cqw,144px)] leading-none font-medium tracking-[-0.065em] whitespace-nowrap tabular-nums">{n.value}</p>
              <p className="mt-2 text-[16px] leading-6 font-medium tracking-[-0.02em]">{n.label}</p>
              <p className="max-w-104 text-[16px] leading-6 tracking-[-0.015em] text-pretty text-on-ground-muted">{n.story}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
