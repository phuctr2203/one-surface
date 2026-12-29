"use client"

import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react"
import { ROW, Trigger } from "./button"
import { isStill } from "./motion"
import { onScroll, scrollerOf } from "./scroller"
import { Shared, Surface } from "./surface"

export type OutlineItem = {
  /** The id of the section, or of its heading. */
  id: string
  label: string
}

type Props = {
  /** In the order they appear. */
  items: OutlineItem[]
  label?: string
  /** The text itself. It sits beside the outline, or under it on phones. */
  children: ReactNode
}

/** The room the line on phones takes at the top. */
const LEAD = 72

/** What is on a long page, and which of it you are looking at. The marker is as long as what fits on your screen. */
export function PageOutline({ items, label = "On this page", children }: Props) {
  const root = useRef<HTMLDivElement>(null)
  const text = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const marker = useRef<HTMLSpanElement>(null)
  const go = useRef<(at: number) => void>(undefined)
  const [seen, setSeen] = useState([0, 0])
  const [open, setOpen] = useState(false)
  const ids = items.map((i) => i.id).join(" ")

  useEffect(() => {
    const box = scrollerOf(root.current!)
    const page = box === document.scrollingElement
    let tops: number[] = []
    let rows: number[] = []
    let screen = 0
    let lead = 24

    const place = () => {
      const at = (y: number) => {
        const i = Math.max(0, tops.findLastIndex((t, n) => t <= y && n < tops.length - 1))
        return { i, y: rows[i] + (rows[i + 1] - rows[i]) * Math.min(1, Math.max(0, (y - tops[i]) / (tops[i + 1] - tops[i] || 1))) }
      }
      const from = at(box.scrollTop + lead + 1)
      const to = at(box.scrollTop + screen - 24)
      marker.current!.style.clipPath = `inset(${from.y}px 0 ${rows.at(-1)! - to.y}px 0 round 2px)`
      setSeen((s) => (s[0] === from.i && s[1] === to.i ? s : [from.i, to.i]))
    }
    const measure = () => {
      const zero = (page ? 0 : box.getBoundingClientRect().top) - box.scrollTop
      const found = ids.split(" ").map((id) => text.current!.querySelector(`#${CSS.escape(id)}`))
      // A section can be missing, or gone a moment before its line is. Its line then has no length.
      tops = [text.current!.getBoundingClientRect().bottom - zero]
      for (const el of found.reverse()) tops.unshift(el ? el.getBoundingClientRect().top - zero : tops[0])
      rows = [...list.current!.children].map((r) => (r as HTMLElement).offsetTop)
      rows.push(list.current!.offsetHeight)
      screen = box.clientHeight
      lead = list.current!.offsetHeight ? 24 : LEAD
      place()
    }
    go.current = (i) => {
      const target = text.current!.querySelector<HTMLElement>(`#${CSS.escape(ids.split(" ")[i])}`)
      if (!target) return
      box.scrollTo({ top: tops[i] - lead, behavior: isStill() ? "instant" : "smooth" })
      target.tabIndex = -1
      target.style.outline = "none"
      target.focus({ preventScroll: true })
    }

    const watch = new ResizeObserver(measure)
    watch.observe(text.current!)
    watch.observe(list.current!)
    const off = onScroll(box, place)
    return () => {
      watch.disconnect()
      off()
    }
  }, [ids])

  const pick = (e: MouseEvent, i: number) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    setOpen(false)
    requestAnimationFrame(() => go.current!(i))
  }
  const on = (i: number) => i >= seen[0] && i <= seen[1]
  const now = items[Math.min(seen[0], items.length - 1)]

  return (
    <div ref={root} className="@container/outline w-full">
      <div className="gap-12 @3xl/outline:grid @3xl/outline:grid-cols-[minmax(0,1fr)_224px]">
        <nav aria-label={label} className="sticky top-0 z-30 order-2 bg-ground py-2 @3xl/outline:top-6 @3xl/outline:z-auto @3xl/outline:self-start @3xl/outline:py-0">
          <div className="@3xl/outline:hidden">
            <Surface block quiet view={open ? "list" : "rest"} label={label} onDismiss={() => setOpen(false)}>
              {open ? (
                <div className="w-0 min-w-full p-3">
                  {items.map((item, i) => (
                    <a key={item.id} href={`#${item.id}`} aria-current={i === seen[0] ? "location" : undefined} data-autofocus={i === seen[0] ? "" : undefined} onClick={(e) => pick(e, i)} className={`${ROW} hover:bg-sunken ${on(i) ? "" : "text-ink-muted"}`}>
                      <Shared id={item.id} className="min-w-0 truncate">
                        {item.label}
                      </Shared>
                    </a>
                  ))}
                </div>
              ) : (
                <Trigger spread aria-haspopup="dialog" aria-label={`${label}: ${now.label}`} onClick={() => setOpen(true)}>
                  <Shared id={now.id} className="min-w-0 truncate">
                    {now.label}
                  </Shared>
                  <span className="shrink-0 text-[14px] font-normal tracking-[-0.01em] text-on-ground-muted tabular-nums">
                    {seen[0] + 1} of {items.length}
                  </span>
                </Trigger>
              )}
            </Surface>
          </div>
          <div className="@max-3xl/outline:hidden">
            <p className="pb-2 pl-5 text-[14px] leading-5 tracking-[-0.01em] text-on-ground-muted">{label}</p>
            <div className="relative">
              <span aria-hidden="true" className="absolute inset-y-0 left-0 w-0.75 rounded-full bg-on-ground/12" />
              <span ref={marker} aria-hidden="true" className="absolute inset-y-0 left-0 w-0.75 bg-on-ground [clip-path:inset(0_0_100%_0)]" />
              <ul ref={list} className="relative">
                {items.map((item, i) => (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      aria-current={i === seen[0] ? "location" : undefined}
                      onClick={(e) => pick(e, i)}
                      className={`flex min-h-11 items-center rounded-inner py-2 pl-5 text-[16px] leading-6 tracking-[-0.015em] text-pretty transition-colors duration-300 outline-none hover:text-on-ground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus motion-reduce:transition-none ${on(i) ? "text-on-ground" : "text-on-ground-muted"}`}
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </nav>
        <div ref={text} className="min-w-0">
          {children}
        </div>
      </div>
    </div>
  )
}
