"use client"

import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react"
import { isStill } from "./motion"

type Props = {
  /** What the things are, such as "Offices". */
  label: string
  /** The name goes on the control, so keep it to one or two words. */
  items: { name: string; content: ReactNode }[]
  /** The first one to show. */
  start?: number
}

const mix = (a: number, b: number, part: number) => a + (b - a) * part

/** Things side by side. The control under them moves in step with your finger, so it always says where you are. */
export function Carousel({ label, items, start = 0 }: Props) {
  const id = useId()
  const [at, setAt] = useState(start)
  const row = useRef<HTMLDivElement>(null)
  const strip = useRef<HTMLDivElement>(null)
  const lit = useRef<HTMLDivElement>(null)
  const stops = useRef<number[]>([])
  const spots = useRef<{ left: number; width: number }[]>([])
  const wide = useRef({ strip: 0, names: 0 })
  const now = useRef(start)

  const draw = () => {
    const x = row.current!.scrollLeft
    const s = stops.current
    let i = s.findIndex((stop, n) => n > 0 && x < stop) - 1
    if (i < 0) i = x <= s[0] ? 0 : Math.max(0, s.length - 2)
    const place = s.length < 2 ? 0 : i + Math.min(1, Math.max(0, (x - s[i]) / (s[i + 1] - s[i] || 1)))
    now.current = Math.round(place)
    ;[...row.current!.children].forEach((el, n) => {
      const far = Math.min(1, Math.abs(n - place))
      const { style } = (el as HTMLElement).firstElementChild as HTMLElement
      style.transformOrigin = n < place ? "100% 50%" : "0% 50%"
      style.transform = `scale(${1 - 0.12 * far})`
      style.opacity = String(1 - 0.6 * far)
    })
    const [a, b] = [spots.current[Math.floor(place)], spots.current[Math.ceil(place)]]
    if (a && b) {
      const left = mix(a.left, b.left, place % 1)
      const width = mix(a.width, b.width, place % 1)
      lit.current!.style.clipPath = `inset(2px ${wide.current.names - left - width}px 2px ${left}px round 22px)`
      strip.current!.scrollLeft = left + width / 2 - wide.current.strip / 2
    }
    setAt(now.current)
  }

  const go = (to: number, smooth = true) => row.current!.scrollTo({ left: stops.current[to], behavior: smooth && !isStill() ? "smooth" : "instant" })

  useLayoutEffect(() => {
    const el = row.current!
    const measure = () => {
      const most = el.scrollWidth - el.clientWidth
      stops.current = [...el.children].map((c) => Math.min(most, Math.max(0, (c as HTMLElement).offsetLeft - (el.clientWidth - (c as HTMLElement).offsetWidth) / 2)))
      const names = lit.current!.parentElement!
      wide.current = { strip: strip.current!.clientWidth, names: names.offsetWidth }
      spots.current = [...names.querySelectorAll<HTMLElement>("[role=tab]")].map((c) => ({ left: c.offsetLeft, width: c.offsetWidth }))
      go(now.current, false)
      draw()
    }
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(el)
    watch.observe(lit.current!)
    return () => watch.disconnect()
  }, [items.length])

  const onKeyDown = (e: KeyboardEvent) => {
    const to = { ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: items.length - 1 }[e.key]
    if (to === undefined) return
    e.preventDefault()
    const next = Math.min(items.length - 1, Math.max(0, to))
    go(next)
    document.getElementById(`${id}-${next}`)?.focus({ preventScroll: true })
  }

  const part = "flex h-11 min-w-11 shrink-0 items-center justify-center px-4.5 text-[16px] font-medium tracking-[-0.02em] whitespace-nowrap"
  return (
    <section aria-roledescription="carousel" aria-label={label} className="w-full min-w-0">
      <div ref={row} onScroll={draw} className="relative flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain rounded-surface [scrollbar-width:none] outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-solid focus-visible:outline-focus">
        {items.map((item, i) => (
          <div key={item.name} role="tabpanel" id={`${id}-${i}-panel`} aria-labelledby={`${id}-${i}`} onClick={() => i !== at && go(i)} className={`w-[78%] shrink-0 snap-center ${i === at ? "" : "cursor-pointer"}`}>
            <div inert={i !== at} className="h-full">
              {item.content}
            </div>
          </div>
        ))}
      </div>
      <div ref={strip} className="mt-4 w-max max-w-full overflow-x-auto rounded-surface bg-quiet [scrollbar-width:none]">
        <div role="tablist" aria-label={label} onKeyDown={onKeyDown} className="group relative flex w-max p-0.5">
          {items.map((item, i) => (
            <button
              key={item.name}
              type="button"
              role="tab"
              id={`${id}-${i}`}
              aria-selected={i === at}
              aria-controls={`${id}-${i}-panel`}
              tabIndex={i === at ? 0 : -1}
              onClick={() => go(i)}
              className={`${part} relative cursor-pointer rounded-[22px] text-on-ground-muted transition-colors duration-150 outline-none hover:text-on-ground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus motion-reduce:transition-none`}
            >
              {item.name}
            </button>
          ))}
          <div ref={lit} aria-hidden="true" className="pointer-events-none absolute inset-0 flex bg-surface p-0.5 text-ink [clip-path:inset(50%)]">
            {items.map((item) => (
              <span key={item.name} className={`${part} rounded-[22px] group-has-[:focus-visible]:outline-2 group-has-[:focus-visible]:-outline-offset-2 group-has-[:focus-visible]:outline-focus`}>
                {item.name}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
