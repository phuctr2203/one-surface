"use client"

import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react"
import { isStill, useSpotlight } from "./motion"

type Tab = { value: string; label: string; count?: number; content: ReactNode }

type Props = {
  /** What the tabs divide, for screen readers: "Invoices". */
  label: string
  tabs: Tab[]
  value?: string
  defaultValue?: string
  onChange?: (value: string) => void
}

const TAB = "flex h-13 min-w-11 items-start gap-1.5 text-[28px] leading-10 font-medium tracking-[-0.04em] whitespace-nowrap"

/** Parts of one page, one at a time. Light moves across the words to the one you pick. */
export function Tabs({ label, tabs, value, defaultValue, onChange }: Props) {
  const id = useId()
  const [own, setOwn] = useState(defaultValue ?? tabs[0]?.value)
  const picked = value ?? own
  const at = tabs.findIndex((t) => t.value === picked)
  const [visited, setVisited] = useState([picked])
  if (!visited.includes(picked)) setVisited([...visited, picked])
  const { box, lit } = useSpotlight<HTMLDivElement, HTMLDivElement>(picked, 0)
  const panel = useRef<HTMLDivElement>(null)
  const last = useRef(at)

  useLayoutEffect(() => {
    const from = Math.sign(at - last.current)
    last.current = at
    const el = box.current!.querySelector<HTMLElement>("[aria-selected=true]")
    const strip = box.current!.parentElement!
    if (el) strip.scrollTo({ left: el.offsetLeft - (strip.clientWidth - el.offsetWidth) / 2, behavior: from && !isStill() ? "smooth" : "instant" })
    if (from && !isStill()) panel.current?.animate([{ transform: `translateX(${from * 24}px)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 320, easing: "cubic-bezier(.22,1,.36,1)" })
  }, [at])

  const pick = (to: string) => {
    setOwn(to)
    onChange?.(to)
  }

  const onKeyDown = (e: KeyboardEvent) => {
    const to = { ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: tabs.length - 1 }[e.key]
    if (to === undefined) return
    e.preventDefault()
    const next = tabs[(to + tabs.length) % tabs.length].value
    pick(next)
    document.getElementById(`${id}-${next}`)?.focus({ preventScroll: true })
  }

  const face = (t: Tab, muted: string) => (
    <>
      {t.label}
      {t.count !== undefined && <span className={`text-[14px] leading-7 font-normal tracking-[-0.01em] tabular-nums ${muted}`}>{t.count.toLocaleString("en-US")}</span>}
    </>
  )

  return (
    <div className="w-full min-w-0">
      <div className="overflow-x-auto overflow-y-hidden border-b border-on-ground/12 [scrollbar-width:none]">
        <div ref={box} role="tablist" aria-label={label} onKeyDown={onKeyDown} className="relative flex w-max gap-6">
          {tabs.map((t) => (
            <button
              key={t.value}
              type="button"
              role="tab"
              id={`${id}-${t.value}`}
              data-value={t.value}
              aria-selected={t.value === picked}
              aria-controls={t.value === picked ? `${id}-${t.value}-panel` : undefined}
              tabIndex={t.value === picked ? 0 : -1}
              onClick={() => pick(t.value)}
              className={`${TAB} cursor-pointer rounded-lg text-on-ground-muted transition-colors duration-150 outline-none hover:text-on-ground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus`}
            >
              {face(t, "")}
            </button>
          ))}
          <div ref={lit} aria-hidden="true" className="pointer-events-none absolute inset-0 flex gap-6 border-b-2 border-on-ground text-on-ground [clip-path:inset(50%)]">
            {tabs.map((t) => (
              <span key={t.value} className={TAB}>
                {face(t, "text-on-ground-muted")}
              </span>
            ))}
          </div>
        </div>
      </div>
      <div ref={panel}>
        {tabs
          .filter((t) => visited.includes(t.value))
          .map((t) => (
            <div
              key={t.value}
              role="tabpanel"
              id={`${id}-${t.value}-panel`}
              aria-labelledby={`${id}-${t.value}`}
              hidden={t.value !== picked}
              tabIndex={0}
              className="rounded-lg pt-6 outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-solid focus-visible:outline-focus"
            >
              {t.content}
            </div>
          ))}
      </div>
    </div>
  )
}
