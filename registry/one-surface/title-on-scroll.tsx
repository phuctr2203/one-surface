"use client"

import { useLayoutEffect, useRef, type ReactNode } from "react"
import { isStill } from "./motion"

const BAR = 72
const SMALL = 20

type Props = {
  title: string
  /** What stands in the bar before the title, such as a way back. */
  start?: ReactNode
  /** The main action. It stays in the bar the whole time. */
  actions?: ReactNode
  /** A line under the title. It scrolls away with the page. */
  detail?: ReactNode
  /** Distance to the top of the window, when something else already sits there. */
  top?: number
  children: ReactNode
}

const scrollerOf = (el: HTMLElement) => {
  for (let up = el.parentElement; up && up !== document.body; up = up.parentElement) if (/auto|scroll/.test(getComputedStyle(up).overflowY)) return up
  return window
}

/** A page whose large title shrinks into the bar as you scroll. It is one title the whole way, and your scrolling moves it. */
export function TitleOnScroll({ title, start, actions, detail, top = 0, children }: Props) {
  const page = useRef<HTMLDivElement>(null)
  const mark = useRef<HTMLDivElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const lead = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const { style } = page.current!
    const text = heading.current!.firstElementChild as HTMLElement
    const bar = page.current!.firstElementChild!
    const scroller = scrollerOf(page.current!)
    let frame = 0
    let way = 1
    let rest = 0

    const size = () => {
      const height = text.offsetHeight
      const small = Math.min(SMALL / parseFloat(getComputedStyle(text).fontSize), (BAR - 16) / height)
      rest = top + (BAR - height * small) / 2
      way = mark.current!.offsetTop + mark.current!.offsetHeight - (BAR - height * small) / 2
      style.setProperty("--small", String(small))
      style.setProperty("--rest", `${rest}px`)
      style.setProperty("--lead", `${lead.current!.offsetWidth}px`)
      place()
    }
    const place = () => {
      frame = 0
      const left = mark.current!.getBoundingClientRect().bottom - bar.getBoundingClientRect().top - (rest - top)
      const part = 1 - Math.min(1, Math.max(0, left / way))
      style.setProperty("--part", String(isStill() ? Math.floor(part) : part))
    }
    const onScroll = () => {
      frame ||= requestAnimationFrame(place)
    }

    size()
    scroller.addEventListener("scroll", onScroll, { passive: true })
    const watch = new ResizeObserver(size)
    watch.observe(text)
    watch.observe(lead.current!)
    return () => {
      cancelAnimationFrame(frame)
      scroller.removeEventListener("scroll", onScroll)
      watch.disconnect()
    }
  }, [title, top])

  return (
    <div ref={page} className="@container relative w-full [--part:0]">
      <div style={{ top }} className="sticky z-30 flex h-18 items-center justify-between gap-4 bg-ground">
        <div ref={lead} className="flex shrink-0 items-center pr-4 empty:pr-0">
          {start}
        </div>
        <div className="flex shrink-0 items-center gap-1.5">{actions}</div>
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-px bg-on-ground/12 opacity-(--part)" />
      </div>
      <div ref={mark} className="h-8" />
      <h1 ref={heading} className="pointer-events-none sticky top-(--rest) z-31 text-[clamp(44px,11cqw,88px)] leading-none font-medium tracking-[-0.05em]">
        <span className="block w-fit max-w-full origin-top-left text-balance wrap-anywhere [transform:translateX(calc(min(1,var(--part)*1.6)*var(--lead)))_scale(calc(1-var(--part)*(1-var(--small))))]">{title}</span>
      </h1>
      {detail && <div className="mt-4 text-[20px] leading-7 tracking-[-0.025em] text-pretty text-on-ground-muted">{detail}</div>}
      {children}
    </div>
  )
}
