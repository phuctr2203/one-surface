"use client"

import { useId, useState, type KeyboardEvent, type SyntheticEvent } from "react"
import { Tick } from "./button"
import { useCopy } from "./copy-button"
import { FIELD, INPUT } from "./field"
import { Fold } from "./fold"
import { told } from "./told"

const LIMIT = 50

type Props = {
  /** What the data describes, such as "Order 4821". */
  label: string
  data: unknown
  /** What every copied path starts with. */
  root?: string
  /** Paths that are open at first, such as "order.customer". */
  defaultOpen?: string[]
  /** Leaves out the search field, for a few lines of data. */
  bare?: boolean
}

type Node = { path: string; name: string; value: unknown; shown?: string; faint?: boolean; parts?: Node[]; about?: string }

const plain = (s: string) => [...s.normalize("NFC")].map((c) => c.normalize("NFD")[0].toLowerCase()[0]).join("")
const plural: Record<string, string> = { people: "person", children: "child" }
const count = (n: number, many: string, one: string) => `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`

/** "createdAt" and "created_at" both read "Created at". */
const words = (key: string) => {
  const text = key.replace(/([a-z\d])([A-Z])/g, "$1 $2").replace(/[_-]+/g, " ").trim().toLowerCase().replace(/\b(id|url|ip|vat)\b/g, (w) => w.toUpperCase())
  return text ? text[0].toUpperCase() + text.slice(1) : key
}

/** The words for many and one of what a list holds, from its key. */
const nouns = (key: string): [string, string] => {
  const many = words(key).split(" ").at(-1)!
  const last = many === many.toUpperCase() ? many : many.toLowerCase()
  const one = plural[last] ?? (/[^s]ies$/.test(last) ? last.replace(/ies$/, "y") : /(ss|x|ch|sh)es$/.test(last) ? last.slice(0, -2) : /[^s]s$/.test(last) ? last.slice(0, -1) : undefined)
  return one ? [last, one] : ["items", "item"]
}

const telling = (value: unknown) => {
  const v = value as Record<string, unknown> | null
  const found = v && typeof v === "object" ? (v.name ?? v.title ?? v.label ?? v.id) : undefined
  return typeof found === "string" || typeof found === "number" ? String(found) : undefined
}

const read = (value: unknown): { shown: string; faint?: boolean } => {
  if (value === null || value === undefined) return { shown: "Not set", faint: true }
  if (value === "") return { shown: "Empty", faint: true }
  if (typeof value === "boolean") return { shown: value ? "Yes" : "No" }
  if (typeof value === "string" && /^\d{4}-\d\d-\d\d(T\d\d:\d\d.*)?$/.test(value)) {
    const time = value.length > 10
    const date = new Date(time ? value : `${value}T00:00`)
    if (!Number.isNaN(+date)) return { shown: date.toLocaleString("en-US", { dateStyle: "medium", ...(time && { timeStyle: "short", hourCycle: "h23" }) }) }
  }
  return { shown: String(value) }
}

function nodes(value: unknown, path: string, key: string): Node[] {
  const many = Array.isArray(value)
  return Object.entries(value as object).map(([k, v]): Node => {
    const to = many ? `${path}[${k}]` : /^[\w$]+$/.test(k) && !/^\d/.test(k) ? `${path}.${k}` : `${path}[${JSON.stringify(k)}]`
    const [, one] = nouns(key)
    const name = many ? (telling(v) ?? `${one[0].toUpperCase()}${one.slice(1)} ${Number(k) + 1}`) : words(k)
    if (!v || typeof v !== "object") return { path: to, name, value: v, ...read(v) }
    if (Array.isArray(v) && v.length && v.every((x) => !x || typeof x !== "object")) {
      const line = v.map((x) => read(x).shown).join(", ")
      if (line.length < 80) return { path: to, name, value: v, shown: line }
    }
    const size = Object.keys(v).length
    if (!size) return { path: to, name, value: v, shown: "Nothing inside", faint: true }
    const own = many ? undefined : telling(v)
    const about = Array.isArray(v) ? count(size, ...nouns(k)) : count(size, "fields", "field")
    return { path: to, name, value: v, about: own ? `${own}, ${about}` : about, parts: nodes(v, to, k) }
  })
}

const Lens = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" className="shrink-0" aria-hidden="true">
    <path d="M16.5 16.5L21 21M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0z" />
  </svg>
)

function Found({ query, children }: { query: string; children: string }) {
  const i = query ? plain(children).indexOf(query) : -1
  if (i < 0) return children
  const letters = [...children.normalize("NFC")]
  return (
    <>
      {letters.slice(0, i).join("")}
      <mark className="rounded-sm bg-surface text-ink">{letters.slice(i, i + query.length).join("")}</mark>
      {letters.slice(i + query.length).join("")}
    </>
  )
}

const PRESS = "relative min-h-11 cursor-pointer rounded-lg py-2.5 text-left outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus"

function Line({ node, level, open, onTurn, query }: { node: Node; level: number; open: boolean; onTurn: () => void; query: string }) {
  const raw = typeof node.value === "string" ? node.value : (JSON.stringify(node.value, null, node.parts ? 2 : undefined) ?? "")
  const path = useCopy(node.path)
  const value = useCopy(raw)
  const said = [
    { ...path, text: node.path, what: "Path copied", from: "starting:[clip-path:inset(0_100%_0_0)]", to: "[clip-path:inset(0_0_0_100%)]" },
    { ...value, text: node.parts ? node.about! : raw || "Empty", what: node.parts ? "Copied as JSON" : "Copied", from: "starting:[clip-path:inset(0_0_0_100%)]", to: "[clip-path:inset(0_100%_0_0)]" },
  ]
  return (
    <div data-path={node.path} className="group relative">
      <span aria-hidden="true" className="absolute right-0 bottom-0 h-px bg-on-ground/12" style={{ left: `calc(${level} * var(--in))` }} />
      <div className={`grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-start gap-x-4 text-[16px] leading-6 tracking-[-0.015em] ${node.parts ? "@max-md:grid-cols-[minmax(0,1fr)_auto]" : ""}`}>
        <button
          type="button"
          data-cell="name"
          aria-expanded={node.parts ? open : undefined}
          aria-label={node.parts ? `${node.name}, ${node.about}` : `Copy the path of ${node.name}`}
          onClick={node.parts ? onTurn : path.copy}
          className={PRESS}
          style={{ paddingLeft: `calc(${level} * var(--in))` }}
        >
          {node.parts ? (
            <span className={`flex origin-left items-center gap-1.5 font-medium tracking-[-0.02em] transition-[scale] duration-400 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none ${open ? "scale-115" : ""}`}>
              <span className="min-w-0 wrap-anywhere">
                <Found query={query}>{node.name}</Found>
              </span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 text-on-ground-muted transition-[rotate] duration-400 motion-reduce:transition-none ${open ? "rotate-180" : ""}`} aria-hidden="true">
                <path d="M6 9.5l6 6 6-6" />
              </svg>
            </span>
          ) : (
            <span className="block wrap-anywhere text-on-ground-muted transition-colors duration-150 hover:text-on-ground">
              <Found query={query}>{node.name}</Found>
            </span>
          )}
        </button>
        <button type="button" data-cell="value" aria-label={`Copy ${node.name}: ${node.shown ?? node.about}`} onClick={value.copy} className={`${PRESS} tabular-nums ${node.parts || node.faint ? "text-on-ground-muted" : ""}`}>
          <span className={`block wrap-anywhere transition-opacity duration-200 ${node.parts && open ? "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100" : ""}`}>
            <Found query={node.parts ? "" : query}>{(node.shown ?? node.about)!}</Found>
          </span>
        </button>
      </div>
      {said.map(
        (s) =>
          s.times > 0 && (
            <span
              key={`${s.what}${s.times}`}
              ref={told}
              className={`pointer-events-none absolute -inset-x-3 inset-y-0 z-10 flex items-center gap-2.5 rounded-inner px-3 text-[16px] tracking-[-0.015em] transition-[clip-path] duration-500 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none ${s.from} ${s.failed ? "bg-alert text-on-state" : "bg-surface text-ink"} ${s.state === "rest" ? `invisible [transition-property:clip-path,visibility] ${s.to}` : "[clip-path:inset(0_0_0_0)]"}`}
            >
              {!s.failed && <Tick />}
              <span className="min-w-0 flex-1 truncate">{s.text}</span>
              <span className="shrink-0 text-[14px] font-medium">{s.failed ? "Couldn't copy" : s.what}</span>
            </span>
          ),
      )}
    </div>
  )
}

/** Data that reads like a page and copies like code. Press a name for its path, or a value for the value itself. */
export function JsonViewer({ label, data, root = "data", defaultOpen = [], bare }: Props) {
  const id = useId()
  const [open, setOpen] = useState(() => new Set(defaultOpen))
  const [all, setAll] = useState(() => new Set<string>())
  const [text, setText] = useState("")
  const [at, setAt] = useState<string>()
  const query = plain(text.trim())
  const top: Node[] = data && typeof data === "object" ? nodes(data, root, root) : [{ path: root, name: words(root), value: data, ...read(data) }]

  const way = new Set<string>()
  let hits = 0
  const fits = (n: Node) => [n.name, n.shown ?? "", n.path.split(/[.[]/).at(-1)!, typeof n.value === "string" ? n.value : ""].some((s) => plain(s).includes(query))
  const find = (list: Node[]): boolean =>
    list.reduce((any, n) => {
      const self = fits(n)
      if (self) hits++
      const below = n.parts ? find(n.parts) : false
      if (below) way.add(n.path)
      return any || self || below
    }, false)
  if (query) find(top)

  const flip = (was: Set<string>, path: string) => new Set(was.has(path) ? [...was].filter((x) => x !== path) : [...was, path])
  const point = (e: SyntheticEvent) => setAt((e.target as Element).closest<HTMLElement>("[data-path]")?.dataset.path)

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    const from = e.target as HTMLElement
    const cell = from.dataset.cell
    if (!cell || !["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight"].includes(e.key)) return
    e.preventDefault()
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") return from.parentElement!.querySelector<HTMLElement>(`[data-cell=${e.key === "ArrowLeft" ? "name" : "value"}]`)!.focus()
    const list = [...e.currentTarget.querySelectorAll<HTMLElement>(`[data-cell=${cell}]`)].filter((el) => !el.closest("[inert]"))
    list[list.indexOf(from) + (e.key === "ArrowDown" ? 1 : -1)]?.focus()
  }

  const draw = (list: Node[], level: number, inHit: boolean, path: string) => {
    const shown = query || all.has(path) ? list : list.slice(0, LIMIT)
    return (
      <ul>
        {shown.map((n) => {
          const on = open.has(n.path) || way.has(n.path)
          const hit = !query || inHit || way.has(n.path) || fits(n)
          return (
            <li key={n.path}>
              <Fold open={hit}>
                <Line node={n} level={level} open={on} onTurn={() => setOpen((was) => flip(was, n.path))} query={query} />
                {n.parts && (
                  <Fold open={on}>
                    <div className="pb-4">{draw(n.parts, level + 1, inHit || (!!query && !way.has(n.path)), n.path)}</div>
                  </Fold>
                )}
              </Fold>
            </li>
          )
        })}
        {shown.length < list.length && (
          <li style={{ paddingLeft: `calc(${level} * var(--in))` }}>
            <button type="button" onClick={() => setAll((was) => flip(was, path))} className={`${PRESS} w-full text-[16px] leading-6 font-medium tracking-[-0.02em]`}>
              Show {(list.length - shown.length).toLocaleString("en-US")} more
            </button>
          </li>
        )}
      </ul>
    )
  }

  return (
    <section aria-label={label} className="@container w-full min-w-0">
      <p className="text-[16px] leading-6 font-medium tracking-[-0.02em]">{label}</p>
      {!bare && (
        <div className={`mt-3 flex h-12 items-center gap-2.5 rounded-surface px-5 ${FIELD}`}>
          <Lens />
          <input id={id} type="text" aria-label={`Search ${label}`} placeholder="Find a name or a value" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Escape" && setText("")} className={`h-full ${INPUT}`} />
          <span role="status" className="shrink-0 text-[14px] leading-5 tracking-[-0.01em] tabular-nums">
            {query && (hits ? count(hits, "places", "place") : "No match")}
          </span>
        </div>
      )}
      <p aria-hidden="true" className="mt-3 truncate border-b border-on-ground/12 pb-3 text-[14px] leading-5 tracking-[-0.01em] text-on-ground-muted">
        {at ?? "Press a name or a value to copy it."}
      </p>
      <div className="[--in:20px] @max-md:[--in:12px]" onPointerOver={point} onPointerLeave={() => setAt(undefined)} onFocus={point} onBlur={() => setAt(undefined)} onKeyDown={onKeyDown}>
        {top.length ? draw(top, 0, false, root) : <p className="py-3 text-[16px] leading-6 tracking-[-0.015em] text-on-ground-muted">Nothing inside yet.</p>}
        {query && !hits && <p className="py-3 text-[16px] leading-6 tracking-[-0.015em] text-on-ground-muted">Nothing here matches "{text.trim()}".</p>}
      </div>
    </section>
  )
}
