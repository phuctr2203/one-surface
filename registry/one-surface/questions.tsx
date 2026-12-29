"use client"

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react"
import { CopyButton } from "./copy-button"
import { EmptyState } from "./empty-state"
import { Flight } from "./flight"
import { IconMorph } from "./icon-morph"
import { isStill, spring } from "./motion"
import { search } from "./search"
import { TextField } from "./text-field"
import { told } from "./told"

export type Question = {
  question: string
  answer: ReactNode
  /** The end of its own link. Made from the question when left out. */
  id?: string
}

type Props = {
  items: Question[]
  /** The question that is open at first, by its place. Use -1 for none. */
  defaultOpen?: number
  /** Adds a search field. It comes by itself with eight questions or more. */
  searchable?: boolean
}

const listen = () => () => {}
const idOf = (q: Question) =>
  q.id ??
  q.question
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .normalize("NFC")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N} ]/gu, "")
    .trim()
    .replace(/\s+/g, "-")

/** Questions people ask. The one you open steps forward in large type with its answer, and the others step back. */
export function Questions({ items, defaultOpen = 0, searchable = items.length > 7 }: Props) {
  const [open, setOpen] = useState<string | undefined>(items[defaultOpen] && idOf(items[defaultOpen]))
  const [query, setQuery] = useState("")
  const page = useSyncExternalStore(listen, () => location.href.split("#")[0], () => "")
  const root = useRef<HTMLDivElement>(null)
  const latest = useRef(items)
  const before = useRef<{ height: number; rules: number[] }>(undefined)
  const shown = search(items.map((q) => ({ ...q, label: q.question, detail: typeof q.answer === "string" ? q.answer : "" })), query)

  const pick = (id?: string) => {
    before.current = { height: root.current!.offsetHeight, rules: [...root.current!.querySelectorAll("[data-rule]")].map((r) => r.getBoundingClientRect().top) }
    setOpen(id)
  }

  /* The lines and icons travel with the questions, and the page below follows. */
  useLayoutEffect(() => {
    const from = before.current
    before.current = undefined
    if (!from || isStill()) return
    const timing = { duration: 520, easing: spring() }
    const moves = [...root.current!.querySelectorAll("[data-rule]")].map((r, i) => r.animate([{ transform: `translateY(${from.rules[i] - r.getBoundingClientRect().top}px)` }, { transform: "none" }], timing))
    moves.push(root.current!.animate([{ height: `${from.height}px` }, { height: `${root.current!.offsetHeight}px` }], timing))
    return () => moves.forEach((m) => m.cancel())
  }, [open])

  useEffect(() => {
    latest.current = items
  })

  useEffect(() => {
    const go = () => {
      const id = latest.current.map(idOf).find((i) => location.hash === `#${i}` || location.hash === `#${encodeURIComponent(i)}`)
      if (!id) return
      setQuery("")
      setOpen(id)
      requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: "center" }))
    }
    go()
    addEventListener("hashchange", go)
    return () => removeEventListener("hashchange", go)
  }, [])

  return (
    <div className="@container w-full">
      {searchable && (
        <div className="mb-10 max-w-116">
          <TextField label="Search the questions" type="search" placeholder="Type a word" value={query} onChange={(e) => setQuery(e.target.value)} className="[&_input::-webkit-search-cancel-button]:hidden" />
        </div>
      )}
      <div ref={root}>
        {shown.map((q) => {
          const id = idOf(q)
          const on = id === open
          return (
            <div key={id} id={id} className={`relative grid scroll-mt-24 gap-x-12 @3xl:grid-cols-2 ${on ? "pt-8 pb-12" : ""}`}>
              <span data-rule="" aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-on-ground/12" />
              <h3 className={on ? "" : "@3xl:col-span-2"}>
                <button
                  type="button"
                  aria-expanded={on}
                  aria-controls={on ? `${id}-answer` : undefined}
                  onClick={() => pick(on ? undefined : id)}
                  className={`group flex w-full cursor-pointer gap-6 rounded-inner text-left font-medium transition-colors duration-200 outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-focus motion-reduce:transition-none ${on ? "pr-12 text-[clamp(32px,5cqw,52px)] @3xl:pr-0 [line-height:round(1.04em,1px)] tracking-[-0.055em]" : "min-h-18 items-center py-5 text-[20px] leading-7 tracking-[-0.03em] text-on-ground-muted hover:text-on-ground"}`}
                >
                  <Flight by="word" when={open} className="min-w-0 flex-1 text-pretty">
                    {q.question}
                  </Flight>
                  <span data-rule="" className={on ? "absolute top-10 right-0" : ""}>
                    <IconMorph icon={on ? "minus" : "plus"} />
                  </span>
                </button>
              </h3>
              {on && (
                <div id={`${id}-answer`} className="pt-5 transition-[opacity,translate] delay-100 duration-400 ease-out @3xl:pt-1 @3xl:pr-14 motion-reduce:transition-none starting:translate-y-3 starting:opacity-0">
                  <div className="max-w-140 text-[20px] leading-7.5 tracking-[-0.025em] text-pretty">{q.answer}</div>
                  <div className="mt-6">
                    <CopyButton text={`${page}#${id}`} label="Copy link" name="Copy the link to this answer" />
                  </div>
                </div>
              )}
            </div>
          )
        })}
        <span data-rule="" aria-hidden="true" className="block h-px bg-on-ground/12" />
      </div>
      {!shown.length && (
        <div ref={told} className="pt-10">
          <EmptyState small title="No question like that yet">
            Try one other word, or write to us and we will answer you.
          </EmptyState>
        </div>
      )}
    </div>
  )
}
