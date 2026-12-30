"use client"

import { useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { Fold } from "./fold"
import { Link } from "./link"
import { isStill, spring } from "./motion"

export type NavItem = {
  label: string
  /** Leave out when it only holds other pages. */
  href?: string
  icon?: ReactNode
  /** Something waiting there, such as unread messages. */
  count?: number
  /** A quiet word at the end of the line, such as Pro or New. */
  note?: string
  items?: { label: string; href: string; count?: number; note?: string }[]
}
export type NavGroup = {
  label?: string
  items: NavItem[]
  /** The label opens and closes the whole group. It is open at first when it holds the current page. For long menus. */
  folds?: boolean
}

type Props = {
  groups: NavGroup[]
  /** The href of the page being shown. */
  current: string
  /** Set when it sits inside a surface instead of on the page. */
  inSurface?: boolean
  onPick?: () => void
}

/** The links of a sidebar or phone menu. One marker slides to the current page. */
export function NavList({ groups, current, inSurface, onPick }: Props) {
  const holds = (item: NavItem) => !!item.items?.some((i) => i.href === current)
  const holdsIn = (g: NavGroup) => g.items.some((i) => i.href === current || holds(i))
  const [toggled, setToggled] = useState<Record<string, boolean>>({})
  /** A group and an entry in it may have the same name. */
  const keyOf = (g: NavGroup) => `${g.label}/`
  const [was, setWas] = useState(current)
  if (was !== current) {
    // Whoever goes to another page sees where it is, also when they had closed that part before.
    setWas(current)
    const around = groups.flatMap((g) => [...(holdsIn(g) ? [keyOf(g)] : []), ...g.items.filter(holds).map((i) => i.label)])
    if (around.some((k) => toggled[k] === false)) setToggled(Object.fromEntries(Object.entries(toggled).filter(([k, open]) => open || !around.includes(k))))
  }
  const box = useRef<HTMLDivElement>(null)
  const marker = useRef<HTMLSpanElement>(null)
  const placed = useRef(false)

  useLayoutEffect(() => {
    const place = (move: boolean) => {
      const el = box.current!.querySelector<HTMLElement>("[aria-current=page]")
      const { style } = marker.current!
      style.transition = move ? `translate 420ms ${spring()}, height 420ms ${spring()}` : "none"
      // While the part around it closes, it is already on its way out.
      const shut = el?.closest("[inert]")
      style.opacity = el && !(shut && box.current!.contains(shut)) ? "1" : "0"
      if (el) {
        const frame = box.current!.getBoundingClientRect()
        const scale = box.current!.offsetWidth / frame.width || 1
        style.translate = `0 ${(el.getBoundingClientRect().top - frame.top) * scale}px`
        style.height = `${el.offsetHeight}px`
      }
      placed.current = !!el
    }
    place(placed.current && !isStill())
    let first = true
    const watch = new ResizeObserver(() => {
      if (!first) place(false)
      first = false
    })
    watch.observe(box.current!)
    return () => watch.disconnect()
  }, [current])

  const muted = inSurface ? "text-ink-muted" : "text-on-ground-muted"
  const strong = inSurface ? "text-ink" : "text-on-ground"
  const row = `relative flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-inner px-3.5 py-2 text-left text-[16px] leading-6 font-medium tracking-[-0.02em] transition-colors duration-150 outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus motion-reduce:transition-none`
  const rest = inSurface ? "text-ink-muted hover:text-ink" : "text-on-ground-muted hover:text-on-ground"

  const arrow = (open: boolean) => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 transition-[rotate] duration-300 motion-reduce:transition-none ${open ? "rotate-90" : ""}`} aria-hidden="true">
      <path d="M9 5l7 7-7 7" />
    </svg>
  )

  const link = (item: { label: string; href?: string; icon?: ReactNode; count?: number; note?: string }, inset = "") => {
    const on = item.href === current
    return (
      <Link href={item.href!} aria-current={on ? "page" : undefined} data-autofocus={on ? "" : undefined} onClick={onPick} className={`${row} ${on ? strong : rest} ${inset}`}>
        {item.icon && <span className="grid size-5 shrink-0 place-items-center">{item.icon}</span>}
        <span className="min-w-0 flex-1 wrap-anywhere">{item.label}</span>
        {item.note && <span className={`shrink-0 text-[14px] font-normal tracking-[-0.01em] ${muted}`}>{item.note}</span>}
        {!!item.count && <span className={`text-[14px] font-normal tabular-nums ${muted}`}>{item.count.toLocaleString("en-US")}</span>}
      </Link>
    )
  }

  /** Inside a group that folds, everything stands a step further in, so the three levels can be told apart. */
  const entries = (g: NavGroup) => (
    <ul aria-label={g.label}>
      {g.items.map((item) => {
        const open = toggled[item.label] ?? holds(item)
        const inset = g.folds ? "pl-6!" : ""
        return (
          <li key={item.label}>
            {item.items ? (
              <>
                <button type="button" aria-expanded={open} onClick={() => setToggled((t) => ({ ...t, [item.label]: !open }))} className={`${row} ${holds(item) ? strong : rest} ${inset}`}>
                  {item.icon && <span className="grid size-5 shrink-0 place-items-center">{item.icon}</span>}
                  <span className="min-w-0 flex-1 wrap-anywhere">{item.label}</span>
                  {arrow(open)}
                </button>
                <Fold open={open}>
                  <ul aria-label={item.label}>
                    {item.items.map((i) => (
                      <li key={i.href}>{link(i, "pl-11.5!")}</li>
                    ))}
                  </ul>
                </Fold>
              </>
            ) : (
              link(item, inset)
            )}
          </li>
        )
      })}
    </ul>
  )

  return (
    <div ref={box} className="relative flex flex-col gap-6">
      <span ref={marker} className={`absolute inset-x-0 top-0 rounded-inner opacity-0 ${inSurface ? "bg-sunken" : "bg-quiet"}`} />
      {groups.map((g, n) => {
        const open = toggled[keyOf(g)] ?? holdsIn(g)
        // Groups that fold follow each other closely, like the entries they are.
        const next = g.folds && groups[n - 1]?.folds ? "-mt-6" : undefined
        return (
          <div key={g.label ?? n} className={next}>
            {g.label && g.folds ? (
              <>
                <button type="button" aria-expanded={open} onClick={() => setToggled((t) => ({ ...t, [keyOf(g)]: !open }))} className={`${row} ${strong}`}>
                  <span className="min-w-0 flex-1 wrap-anywhere">{g.label}</span>
                  {arrow(open)}
                </button>
                <Fold open={open}>{entries(g)}</Fold>
              </>
            ) : (
              <>
                {g.label && <p className={`px-3.5 pb-1.5 text-[14px] leading-5 tracking-[-0.01em] ${muted}`}>{g.label}</p>}
                {entries(g)}
              </>
            )}
          </div>
        )
      })}
    </div>
  )
}
