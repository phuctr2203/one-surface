"use client"

import { useContext, useEffect, useState } from "react"
import { ButtonLink } from "./button"
import { Flight } from "./flight"
import { Link, Navigate } from "./link"
import { isStill } from "./motion"
import { search } from "./search"
import { TextField } from "./text-field"

export type KnownPage = { label: string; href: string }

type Props = {
  /** The address people asked for: "/invocies". */
  path: string
  /** The pages there are. */
  pages: KnownPage[]
  /** Where the way out goes. */
  home?: string
}

/** Marks the letters that stay when one word is corrected into the other, and counts the ones that don't. */
function compare(from: string, to: string) {
  const table = Array.from({ length: from.length + 1 }, () => new Array<number>(to.length + 1).fill(0))
  for (let i = from.length - 1; i >= 0; i--) for (let j = to.length - 1; j >= 0; j--) table[i][j] = from[i] === to[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1])
  const kept = new Array<boolean>(from.length).fill(false)
  for (let i = 0, j = 0; i < from.length && j < to.length; )
    if (from[i] === to[j]) {
      kept[i] = true
      i++
      j++
    } else if (table[i + 1][j] >= table[i][j + 1]) i++
    else j++
  return { kept, close: (2 * table[0][0]) / (from.length + to.length || 1) }
}

function clean(path: string) {
  let text = path.split(/[?#]/)[0]
  try {
    text = decodeURIComponent(text)
  } catch {}
  return text.toLowerCase().replace(/\/+$/, "") || "/"
}

/** Tries the whole address, then shorter and shorter beginnings of it. */
function closeness(path: string, page: KnownPage) {
  const parts = path.split("/").filter(Boolean)
  const tries = parts.map((_, i) => `/${parts.slice(0, parts.length - i).join("/")}`)
  return Math.max(0, ...tries.map((t, i) => compare(t.slice(1), page.href.toLowerCase().slice(1)).close - i * 0.05), ...parts.map((p) => compare(p, page.label.toLowerCase()).close - 0.1))
}

/** For an address that leads nowhere. It puts the wrong letters right before your eyes, and lets people look for the rest in the same place. */
export function NotFound({ path, pages, home = "/" }: Props) {
  const go = useContext(Navigate)
  const [fixed, setFixed] = useState(false)
  const [query, setQuery] = useState("")
  const asked = clean(path)
  const near = pages
    .map((page) => ({ ...page, close: closeness(asked, page) }))
    .sort((a, b) => b.close - a.close)
  const guess = near[0]?.close >= 0.6 ? near[0] : undefined
  const { kept } = compare(asked, guess?.href.toLowerCase() ?? asked)
  const shown = query.trim() ? search(pages, query).slice(0, 5) : near.filter((p) => p !== guess).slice(0, guess ? 3 : 5)
  const size = (text: string) => `clamp(28px, ${Math.floor(168 / text.length)}cqw, 128px)`
  const biggest = guess && guess.href.length < asked.length ? guess.href : asked

  useEffect(() => {
    if (!guess) return
    const timer = setTimeout(() => setFixed(true), isStill() ? 0 : 1300)
    return () => clearTimeout(timer)
  }, [guess?.href])

  return (
    <div className="@container w-full">
      <h1 className="sr-only">
        There is no page at {asked}. {guess ? `Did you mean ${guess.label}?` : ""}
      </h1>
      <div aria-hidden="true">
        <p className="grid text-[20px] leading-7 tracking-[-0.025em] text-on-ground-muted *:[grid-area:1/1]">
          <span className={`transition-opacity motion-reduce:transition-none ${fixed ? "opacity-0 duration-100" : "duration-300"}`}>There is no page at</span>
          <span className={`transition-opacity motion-reduce:transition-none ${fixed ? "delay-150 duration-300" : "opacity-0"}`}>Did you mean</span>
        </p>
        <p className="mt-2 flex h-[1.2em] items-end leading-[1.2] font-medium tracking-[-0.06em]" style={{ fontSize: size(biggest) }}>
          <span className="block max-w-full overflow-x-clip pr-[.08em]" style={{ fontSize: size(fixed && guess ? guess.href : asked) }}>
            <Flight by="letter" fit when={fixed}>
              {fixed && guess
                ? guess.href
                : [...asked].map((c, i) => (
                    <span key={i} className={kept[i] ? "" : "text-on-ground-alert"}>
                      {c}
                    </span>
                  ))}
            </Flight>
          </span>
        </p>
      </div>
      <div className="mt-8 flex flex-wrap items-center gap-1.5">
        {guess && (
          <ButtonLink look="bright" href={guess.href}>
            Go to {guess.label}
          </ButtonLink>
        )}
        <ButtonLink look={guess ? "quiet" : "bright"} href={home}>
          Go home
        </ButtonLink>
      </div>
      <form
        className="mt-16 max-w-116"
        onSubmit={(e) => {
          e.preventDefault()
          const first = query.trim() && shown[0]
          if (!first) return
          if (go) go(first.href)
          else location.assign(first.href)
        }}
      >
        <TextField label={guess ? "Or look for another page" : "Look for the page"} type="search" placeholder="Type what it is about" autoComplete="off" value={query} onChange={(e) => setQuery(e.target.value)} className="[&_input::-webkit-search-cancel-button]:hidden" />
        <ul aria-live="polite" className="mt-3 min-h-51">
          {shown.map((p) => (
            <li key={p.href} className="border-b border-on-ground/12">
              <Link href={p.href} className="group flex min-h-16 items-center justify-between gap-6 rounded-lg px-5 text-[16px] leading-6 tracking-[-0.015em] outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus">
                <span className="font-medium group-hover:underline group-hover:underline-offset-4">{p.label}</span>
                <span className="min-w-0 truncate text-on-ground-muted">{p.href}</span>
              </Link>
            </li>
          ))}
          {!shown.length && <li className="px-5 py-5 text-[16px] leading-6 tracking-[-0.015em] text-on-ground-muted">No page is about that. Try one other word.</li>}
        </ul>
      </form>
    </div>
  )
}
