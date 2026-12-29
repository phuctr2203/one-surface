"use client"

import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react"
import { Field, noteId, type FieldProps } from "./field"
import { GrowField } from "./grow-field"
import { isStill, spring } from "./motion"
import { Avatar } from "./person"
import { Marked, search } from "./search"

export type Mentionable = { id: string; name: string; detail?: string; photo?: string }

/** What was written, and the ids of everyone named in it. */
export type Mentions = { text: string; ids: string[] }

type Props = FieldProps & {
  people: Mentionable[]
  value: Mentions
  onChange: (value: Mentions) => void
  placeholder?: string
  rows?: number
  disabled?: boolean
}

const TEXT = "px-5 py-4 text-[16px] leading-6 tracking-[-0.015em] whitespace-pre-wrap wrap-break-word [word-spacing:.06em]"
const MARK = "-mx-[2px] rounded-[6px] box-decoration-clone px-[2px] transition-colors duration-200 motion-reduce:transition-none"
const LIT = "bg-surface text-ink group-focus-within/field:bg-ink group-focus-within/field:text-surface"
const ROW = 48

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

/** Text where @ names someone. The field grows a short list, and the name you pick travels into what you wrote. */
export function MentionField({ label, hint, error, people, value, onChange, placeholder, rows = 3, disabled }: Props) {
  const id = useId()
  const input = useRef<HTMLTextAreaElement>(null)
  const mirror = useRef<HTMLDivElement>(null)
  const ghost = useRef<HTMLSpanElement>(null)
  const landing = useRef<{ start: number; caret: number; from: DOMRect }>(undefined)
  const [caret, setCaret] = useState(-1)
  const [at, setAt] = useState(0)
  const [closed, setClosed] = useState(-1)
  const { text, ids } = value

  const named = people.filter((p) => ids.includes(p.id)).sort((a, b) => b.name.length - a.name.length)
  const names = named.length ? new RegExp(`@(?:${named.map((p) => escape(p.name)).join("|")})(?![\\p{L}\\p{N}])`, "gu") : undefined
  const marks = names ? [...text.matchAll(names)].map((m) => ({ start: m.index, end: m.index + m[0].length })) : []

  const asked = caret < 0 ? null : /(?:^|[\s(])@([^@\n]{0,30})$/.exec(text.slice(0, caret))
  const start = asked ? caret - asked[1].length - 1 : -1
  const query = asked?.[1] ?? ""
  const found = !asked || start === closed || marks.some((m) => m.start === start) ? [] : search(people.map((p) => ({ ...p, label: p.name })), query).slice(0, 4)
  const lit = Math.min(at, found.length - 1)

  const write = (next: string, more: string[] = ids) => {
    onChange({ text: next, ids: more.filter((x) => next.includes(`@${people.find((p) => p.id === x)?.name}`)) })
  }

  const pick = (p: Mentionable) => {
    const name = `@${p.name}`
    const rest = text.slice(caret)
    const from = document.getElementById(`${id}-${p.id}`)!.querySelector("[data-name]")!.getBoundingClientRect()
    landing.current = { start, caret: start + name.length + 1, from }
    write(`${text.slice(0, start)}${name}${/^\s/.test(rest) ? "" : " "}${rest}`, [...new Set([...ids, p.id])])
  }

  useLayoutEffect(() => {
    const land = landing.current
    if (!land) return
    landing.current = undefined
    input.current!.focus()
    input.current!.setSelectionRange(land.caret, land.caret)
    setCaret(land.caret)
    const mark = mirror.current!.querySelector(`[data-start="${land.start}"]`)
    if (!mark || isStill()) return
    const home = ghost.current!.parentElement!.getBoundingClientRect()
    const to = mark.getClientRects()[0]
    const place = (r: DOMRect) => `translate(${r.left - home.left}px, ${r.top + (r.height - 24) / 2 - home.top}px)`
    ghost.current!.textContent = mark.textContent
    ghost.current!.animate([{ visibility: "visible", transform: place(land.from) }, { visibility: "visible", transform: place(to) }], { duration: 420, easing: spring() })
    mark.animate([{ opacity: 0 }, { opacity: 0 }], 420)
  }, [text])

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.nativeEvent.isComposing) return
    if (found.length) {
      const by = { ArrowDown: 1, ArrowUp: -1 }[e.key]
      if (by) setAt((lit + by + found.length) % found.length)
      else if (e.key === "Enter" || e.key === "Tab") pick(found[lit])
      else if (e.key === "Escape") {
        e.stopPropagation()
        setClosed(start)
      } else return
      e.preventDefault()
      return
    }
    const { selectionStart, selectionEnd } = e.currentTarget
    const whole = e.key === "Backspace" && selectionStart === selectionEnd && marks.find((m) => m.end === selectionStart)
    if (whole) e.currentTarget.setSelectionRange(whole.start, whole.end)
  }

  const pieces: ReactNode[] = []
  let from = 0
  for (const m of marks) {
    pieces.push(
      text.slice(from, m.start),
      <span key={m.start} data-start={m.start} className={`${MARK} ${disabled ? "bg-on-ground-muted text-ground" : LIT}`}>
        {text.slice(m.start, m.end)}
      </span>,
    )
    from = m.end
  }
  pieces.push(text.slice(from))

  return (
    <Field id={id} label={label} hint={hint} error={error} off={disabled}>
      <GrowField
        wrong={!!error}
        off={disabled}
        grown={found.length ? found.length * ROW + 12 : 0}
        below={
          <div id={`${id}-list`} role="listbox" aria-label="People" className="px-3 pb-3">
            {found.map((p, i) => (
              <div
                key={p.id}
                id={`${id}-${p.id}`}
                role="option"
                aria-selected={i === lit}
                data-hit=""
                onPointerMove={() => i !== lit && setAt(i)}
                onPointerDown={(e) => e.preventDefault()}
                onClick={() => pick(p)}
                className={`flex h-12 cursor-pointer items-center gap-3 rounded-inner px-2 text-[16px] leading-6 tracking-[-0.015em] ${i === lit ? "bg-sunken" : ""}`}
              >
                <Avatar name={p.name} photo={p.photo} size="small" className="bg-ink/10! text-ink!" />
                <span data-name="" className={`min-w-0 truncate ${query.trim() ? "text-ink-muted" : ""}`}>
                  <Marked query={query}>{p.name}</Marked>
                </span>
                {p.detail && <span className="ml-auto shrink-0 pr-1.5 text-[14px] text-ink-muted">{p.detail}</span>}
              </div>
            ))}
          </div>
        }
      >
        <div className="max-h-72 overflow-y-auto rounded-surface [scrollbar-color:var(--on-ground-muted)_transparent] [scrollbar-width:thin]">
          <div className="relative">
            <div ref={mirror} aria-hidden="true" className={TEXT} style={{ minHeight: rows * 24 + 32 }}>
              {text ? pieces : <span className="text-on-ground-muted group-focus-within/field:text-ink-muted">{placeholder}</span>}
              {"\u200b"}
            </div>
            <textarea
              ref={input}
              id={id}
              disabled={disabled}
              placeholder={placeholder}
              aria-invalid={!!error}
              aria-describedby={noteId(id, { hint, error })}
              aria-autocomplete="list"
              aria-haspopup="listbox"
              aria-controls={found.length ? `${id}-list` : undefined}
              aria-activedescendant={found[lit] ? `${id}-${found[lit].id}` : undefined}
              value={text}
              onChange={(e) => {
                setCaret(e.target.selectionStart)
                setClosed(-1)
                setAt(0)
                write(e.target.value)
              }}
              onSelect={(e) => setCaret(e.currentTarget.selectionStart)}
              onBlur={() => setCaret(-1)}
              onKeyDown={onKeyDown}
              className={`absolute inset-0 size-full resize-none overflow-hidden bg-transparent outline-none [-webkit-text-fill-color:transparent] selection:bg-focus/35 disabled:cursor-not-allowed ${TEXT}`}
            />
          </div>
        </div>
        <span ref={ghost} aria-hidden="true" className="pointer-events-none invisible absolute top-0 left-0 z-10 rounded-[6px] bg-ink px-[2px] text-[16px] leading-6 tracking-[-0.015em] whitespace-nowrap [word-spacing:.06em] text-surface" />
      </GrowField>
      <span role="status" className="sr-only">
        {found.length ? `${found.length} ${found.length === 1 ? "person" : "people"}. Use the arrow keys, then Enter.` : ""}
      </span>
    </Field>
  )
}
