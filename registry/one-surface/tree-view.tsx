"use client"

import { useLayoutEffect, useRef, useState, type KeyboardEvent } from "react"
import { Spinner } from "./button"
import { Fold } from "./fold"
import { isStill, spring } from "./motion"

const PAUSE = 700
const END = 9

export type TreeItem = {
  id: string
  label: string
  /** Shown at the end of the row: "2.4 MB" or "12 files". */
  detail?: string
  /** What is inside. Leave it out for a file. */
  items?: TreeItem[]
  /** Fetches what is inside the first time it opens. Use it in place of items. */
  load?: () => Promise<TreeItem[]>
}

type Line = { item: TreeItem; level: number; parent?: string; place: number; of: number }

type Props = {
  /** What the tree holds, such as "Files". */
  label: string
  items: TreeItem[]
  /** The id of the file you are on. */
  value?: string
  defaultValue?: string
  onChange?: (id: string) => void
  /** Folders that are open at first. The way to the file you are on is always open. */
  defaultOpen?: string[]
}

const wayTo = (items: TreeItem[], id: string | undefined, inside: (item: TreeItem) => TreeItem[] | undefined): TreeItem[] | undefined => {
  for (const item of items) {
    if (item.id === id) return [item]
    const rest = wayTo(inside(item) ?? [], id, inside)
    if (rest) return [item, ...rest]
  }
}

/** Folders and files. One marker slides to the file you are on, and climbs into the folder when you close it. */
export function TreeView({ label, items, value, defaultValue, onChange, defaultOpen = [] }: Props) {
  const [own, setOwn] = useState(defaultValue)
  const picked = value ?? own
  const [open, setOpen] = useState(() => new Set([...defaultOpen, ...(wayTo(items, picked, (i) => i.items) ?? []).map((i) => i.id)]))
  const [fetched, setFetched] = useState<Record<string, TreeItem[] | "busy" | "failed">>({})
  const [active, setActive] = useState<string>()
  const box = useRef<HTMLDivElement>(null)
  const lit = useRef<HTMLDivElement>(null)
  const at = useRef("")
  const typed = useRef({ text: "", time: 0 })

  const inside = (item: TreeItem) => {
    const got = fetched[item.id]
    return item.items ?? (Array.isArray(got) ? got : undefined)
  }
  const isOpen = (item: TreeItem) => open.has(item.id) && !!inside(item)
  const walk = (list: TreeItem[], level = 0, parent?: string): Line[] => list.flatMap((item, i) => [{ item, level, parent, place: i + 1, of: list.length }, ...(isOpen(item) ? walk(inside(item)!, level + 1, item.id) : [])])

  const lines = walk(items)
  const way = wayTo(items, picked, inside) ?? []
  const here = way.find((item, i) => i === way.length - 1 || !isOpen(item))
  const reach = lines.some((l) => l.item.id === active) ? active : (here?.id ?? items[0]?.id)

  useLayoutEffect(() => {
    const place = (move: boolean) => {
      const el = here && box.current!.querySelector<HTMLElement>(`[data-value="${CSS.escape(here.id)}"]`)
      const next = el ? `inset(${el.offsetTop}px 0px calc(100% - ${el.offsetTop + el.offsetHeight}px) 0px round 16px)` : ""
      if (next === at.current) return
      const { style } = lit.current!
      style.transition = move && at.current ? `clip-path 420ms ${spring()}` : "none"
      style.clipPath = next || "inset(50%)"
      at.current = next
    }
    place(!isStill())
    const watch = new ResizeObserver(() => place(false))
    watch.observe(box.current!)
    return () => watch.disconnect()
  }, [here?.id])

  const set = (id: string, on: boolean) =>
    setOpen((was) => {
      const next = new Set(was)
      if (on) next.add(id)
      else next.delete(id)
      return next
    })

  const turn = (item: TreeItem) => {
    if (inside(item)) return set(item.id, !open.has(item.id))
    if (fetched[item.id] === "busy") return
    const keep = (got: TreeItem[] | "busy" | "failed") => setFetched((f) => ({ ...f, [item.id]: got }))
    keep("busy")
    set(item.id, true)
    item.load!().then(keep, () => keep("failed"))
  }

  const pick = (item: TreeItem) => {
    if (item.items || item.load) return turn(item)
    setOwn(item.id)
    onChange?.(item.id)
  }

  const go = (id?: string) => id && box.current!.querySelector<HTMLElement>(`button[data-value="${CSS.escape(id)}"]`)?.focus()

  const onKeyDown = (e: KeyboardEvent) => {
    const i = lines.findIndex((l) => l.item.id === reach)
    if (i < 0 || e.ctrlKey || e.metaKey || e.altKey) return
    const { item, parent } = lines[i]
    const branch = !!(item.items || item.load)
    if (e.key.length === 1 && e.key !== " ") {
      const text = (e.timeStamp - typed.current.time < PAUSE ? typed.current.text : "") + e.key.toLocaleLowerCase()
      typed.current = { text, time: e.timeStamp }
      const from = text.length > 1 ? i : i + 1
      go([...lines.slice(from), ...lines.slice(0, from)].find((l) => l.item.label.toLocaleLowerCase().startsWith(text))?.item.id)
    } else if (e.key === "ArrowDown") go(lines[i + 1]?.item.id)
    else if (e.key === "ArrowUp") go(lines[i - 1]?.item.id)
    else if (e.key === "Home") go(lines[0].item.id)
    else if (e.key === "End") go(lines.at(-1)!.item.id)
    else if (e.key === "ArrowRight") {
      if (isOpen(item)) go(lines[i + 1]?.item.id)
      else if (branch) turn(item)
    } else if (e.key === "ArrowLeft") {
      if (isOpen(item)) set(item.id, false)
      else go(parent)
    } else return
    e.preventDefault()
  }

  const face = (item: TreeItem, level: number, bright: boolean) => {
    const holds = item === here && item.id !== picked
    const state = fetched[item.id]
    const tail = item.label.length > 2 * END ? item.label.slice(-END).replace(/^\S*\s/, "") : ""
    const muted = bright ? "text-ink-muted" : "text-on-ground-muted"
    return (
      <span className="flex min-h-11 w-full items-center gap-2 pr-3.5" style={{ paddingLeft: 12 + level * 24 }}>
        <span className="grid size-5 shrink-0 place-items-center">
          {state === "busy" ? (
            <Spinner />
          ) : (
            (item.items || item.load) && (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" className={`transition-[rotate] duration-300 motion-reduce:transition-none ${isOpen(item) ? "rotate-90" : ""}`} aria-hidden="true">
                <path d="M9 5l7 7-7 7" />
              </svg>
            )
          )}
        </span>
        <span title={item.label} className="flex min-w-0 flex-1 whitespace-pre">
          <span className="overflow-hidden text-ellipsis">{item.label.slice(0, item.label.length - tail.length)}</span>
          <span className="shrink-0">{tail}</span>
        </span>
        {holds ? (
          <span className={`max-w-1/2 shrink-0 truncate text-[14px] font-normal tracking-[-0.01em] transition-opacity duration-300 starting:opacity-0 ${muted}`}>{way.at(-1)!.label}</span>
        ) : state === "failed" ? (
          <span role="alert" className={`shrink-0 text-[14px] font-normal tracking-[-0.01em] ${bright ? "" : "text-on-ground-alert"}`}>Didn't load. Try again</span>
        ) : (
          item.detail && <span className={`shrink-0 text-[14px] font-normal tracking-[-0.01em] tabular-nums ${muted}`}>{item.detail}</span>
        )}
      </span>
    )
  }

  const branch = (list: TreeItem[], level: number, bright: boolean) => (
    <ul role="none">
      {list.map((item, i) => {
        const within = item.items || item.load ? inside(item) : undefined
        return (
          <li key={item.id} role="none">
            {bright ? (
              <span className={ROW}>{face(item, level, true)}</span>
            ) : (
              <button
                type="button"
                role="treeitem"
                data-value={item.id}
                aria-level={level + 1}
                aria-posinset={i + 1}
                aria-setsize={list.length}
                aria-selected={item.id === picked}
                aria-expanded={item.items || item.load ? isOpen(item) : undefined}
                aria-busy={fetched[item.id] === "busy" || undefined}
                tabIndex={item.id === reach ? 0 : -1}
                onFocus={() => setActive(item.id)}
                onClick={() => pick(item)}
                className={`${ROW} cursor-pointer rounded-inner transition-colors duration-150 outline-none hover:text-on-ground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus motion-reduce:transition-none ${way.includes(item) ? "text-on-ground" : "text-on-ground-muted"}`}
              >
                {face(item, level, false)}
              </button>
            )}
            {within && (
              <Fold open={isOpen(item)}>
                {within.length ? (
                  branch(within, level + 1, bright)
                ) : (
                  <p className={`flex h-11 items-center text-[16px] leading-6 tracking-[-0.015em] ${bright ? "text-ink-muted" : "text-on-ground-muted"}`} style={{ paddingLeft: 64 + level * 24 }}>
                    Nothing in here
                  </p>
                )}
              </Fold>
            )}
          </li>
        )
      })}
    </ul>
  )

  return (
    <div ref={box} role="tree" aria-label={label} onKeyDown={onKeyDown} className="relative w-full min-w-0">
      {branch(items, 0, false)}
      <div ref={lit} aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-inner bg-surface text-ink [clip-path:inset(50%)]">
        {branch(items, 0, true)}
      </div>
    </div>
  )
}

const ROW = "block w-full text-left text-[16px] leading-6 font-medium tracking-[-0.02em]"
