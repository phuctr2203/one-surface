"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import { Link } from "./link"
import { onScroll, scrollerOf } from "./scroller"

export type TabBarItem = {
  /** One short word. */
  label: string
  href: string
  icon: ReactNode
  /** Something waiting there, such as unread messages. */
  count?: number
}

type Props = {
  /** Three to five. */
  items: TabBarItem[]
  /** The href of the page being shown. */
  current: string
  label?: string
}

const GLIDE = "duration-450 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none"

/** The main pages of an app on a phone. Put it last on the page. It steps aside while you scroll down. */
export function PhoneTabBar({ items, current, label = "Main" }: Props) {
  const bar = useRef<HTMLElement>(null)
  const [away, setAway] = useState(false)
  const at = items.findIndex((i) => i.href === current)

  useEffect(() => {
    const box = scrollerOf(bar.current!)
    let last = box.scrollTop
    return onScroll(box, () => {
      const y = box.scrollTop
      if (Math.abs(y - last) < 8) return
      setAway(y > last && y > 48 && y + box.clientHeight < box.scrollHeight - 48)
      last = y
    })
  }, [])

  const part = (i: number) => ({ flexGrow: i === at ? 1 : 0 })
  const PART = `relative block h-13 shrink-0 basis-(--part) overflow-clip transition-[flex-grow] ${GLIDE}`
  const face = (item: TabBarItem, on: boolean) => (
    <span aria-hidden="true" className={`absolute inset-0 transition-[translate] ${GLIDE} ${on ? "-translate-y-full" : ""}`}>
      <span className="grid h-full place-items-center">
        <span className="relative">
          {item.icon}
          {!!item.count && <span className="absolute -top-1 -right-1.5 size-2 rounded-full bg-current" />}
        </span>
      </span>
      <span className="grid h-full place-items-center text-[16px] leading-6 font-medium tracking-[-0.02em] whitespace-nowrap">{item.label}</span>
    </span>
  )

  return (
    <nav
      ref={bar}
      aria-label={label}
      onFocus={() => setAway(false)}
      className={`sticky bottom-0 z-40 w-full bg-ground px-3 pt-1.5 pb-[max(12px,env(safe-area-inset-bottom))] transition-[translate] ${GLIDE} ${away ? "translate-y-full" : ""}`}
    >
      <div className="rounded-surface bg-quiet p-1.5">
        <div className="relative [--part:min(60px,15.5%)]">
          <ul className="flex text-on-ground-muted">
            {items.map((item, i) => (
              <li key={item.href} style={part(i)} className={PART}>
                {face(item, i === at)}
                <Link
                  href={item.href}
                  aria-label={item.count ? `${item.label}, ${item.count} new` : item.label}
                  aria-current={i === at ? "page" : undefined}
                  className="absolute inset-0 z-10 rounded-[22px] outline-none [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:-outline-offset-3 focus-visible:outline-solid focus-visible:outline-focus"
                />
              </li>
            ))}
          </ul>
          <div
            aria-hidden="true"
            style={{ clipPath: at < 0 ? "inset(50%)" : `inset(0 calc(var(--part) * ${items.length - 1 - at}) 0 calc(var(--part) * ${at}) round 22px)` }}
            className={`pointer-events-none absolute inset-0 flex bg-surface text-ink transition-[clip-path] ${GLIDE}`}
          >
            {items.map((item, i) => (
              <span key={item.href} style={part(i)} className={PART}>
                {face(item, i === at)}
              </span>
            ))}
          </div>
        </div>
      </div>
    </nav>
  )
}
