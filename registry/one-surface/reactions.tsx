"use client"

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react"
import { Button, Trigger } from "./button"
import { useKeepFocus } from "./keep-focus"
import { isStill, spring } from "./motion"
import { RollingNumber } from "./rolling-number"
import { Shared, Surface } from "./surface"

const FLIGHT = 520

/** "Omar, Zoë and you", or "Omar, Zoë and 5 more". */
const say = (names: string[]) => {
  const all = names.length > 3 ? [...names.slice(0, 2), `${names.length - 2} more`] : names
  return all.length > 1 ? `${all.slice(0, -1).join(", ")} and ${all.at(-1)}` : all[0]
}

export type Answer = {
  value: string
  /** One or two words: "Agree". */
  label: string
  icon: ReactNode
}

const Mark = ({ d }: { d: string }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" className="block" aria-hidden="true">
    <path d={d} />
  </svg>
)

/** Six answers that cover most messages. */
export const ANSWERS: Answer[] = [
  { value: "agree", label: "Agree", icon: <Mark d="M7 11v9H3.5v-9zM7 11l3.8-7.5a2.6 2.6 0 0 1 2.7 2.6V9.5h4.8a2 2 0 0 1 2 2.4l-1.2 6a2.6 2.6 0 0 1-2.5 2.1H7" /> },
  { value: "love", label: "Love it", icon: <Mark d="M12 20S3.5 15 3.5 9A4.4 4.4 0 0 1 12 7.2 4.4 4.4 0 0 1 20.5 9C20.5 15 12 20 12 20z" /> },
  { value: "bravo", label: "Well done", icon: <Mark d="M12 3v4.5M12 16.5V21M3 12h4.5M16.5 12H21M5.6 5.6l3.2 3.2M15.2 15.2l3.2 3.2M18.4 5.6l-3.2 3.2M8.8 15.2l-3.2 3.2" /> },
  { value: "done", label: "Done", icon: <Mark d="M4 12.5l5.5 5.5L20 6.5" /> },
  { value: "looking", label: "Looking", icon: <Mark d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 14.8a2.8 2.8 0 1 0 0-5.6 2.8 2.8 0 0 0 0 5.6z" /> },
  { value: "unsure", label: "Not sure", icon: <Mark d="M8 8.7a4 4 0 1 1 6 3.5c-1.4.8-2 1.6-2 3M12 19.5h.01" /> },
]

type Props = {
  /** Who gave which answer, without you: { agree: ["Maya Lindström"] }. */
  given: Record<string, string[]>
  /** The answers you gave. */
  mine?: string[]
  defaultMine?: string[]
  onChange?: (mine: string[]) => void
  /** The answers to choose from. */
  answers?: Answer[]
}

/** Small answers to a message. The one you pick flies out of the picker into the row, and counts up. Point at one, or hold it on a phone, to see who gave it. */
export function Reactions({ given, mine, defaultMine = [], onChange, answers = ANSWERS }: Props) {
  const [own, setOwn] = useState(defaultMine)
  const [open, setOpen] = useState(false)
  const [named, setNamed] = useState<{ value: string; pill: number; width: number; shift: number; leaving?: boolean }>()
  const picked = mine ?? own
  const count = (v: string) => (given[v]?.length ?? 0) + (picked.includes(v) ? 1 : 0)

  const here = answers.filter((a) => count(a.value)).map((a) => a.value)
  const [first] = useState(here)
  const [order, setOrder] = useState(here)
  const added = here.filter((v) => !order.includes(v))
  if (added.length) setOrder([...order, ...added])

  const row = useRef<HTMLDivElement>(null)
  useKeepFocus(row)
  const flight = useRef<{ value: string; from: DOMRect }>(undefined)
  const timer = useRef(0)
  const held = useRef(false)
  useEffect(() => () => clearTimeout(timer.current), [])

  useLayoutEffect(() => {
    const f = flight.current
    flight.current = undefined
    const el = f && row.current!.querySelector<HTMLElement>(`[data-mark="${CSS.escape(f.value)}"]`)
    if (!el || isStill()) return
    const to = el.getBoundingClientRect()
    const area = row.current!.getBoundingClientRect()
    const ghost = el.cloneNode(true) as HTMLElement
    delete ghost.dataset.mark
    // Difference turns the icon dark over a bright surface and bright over a dark page, all along its way.
    ghost.className = "pointer-events-none absolute z-60 text-white mix-blend-difference"
    ghost.style.left = `${to.left - area.left}px`
    ghost.style.top = `${to.top - area.top}px`
    row.current!.append(ghost)
    el.animate([{ opacity: 0 }, { opacity: 0, offset: 0.98 }, { opacity: 1 }], { duration: FLIGHT })
    ghost.animate([{ transform: `translate(${f.from.left - to.left}px, ${f.from.top - to.top}px)` }, { transform: "none" }], { duration: FLIGHT, easing: spring() }).onfinish = () => ghost.remove()
  })

  const turn = (value: string) => {
    const next = picked.includes(value) ? picked.filter((v) => v !== value) : [...picked, value]
    setOwn(next)
    onChange?.(next)
  }

  const name = (value: string, el: HTMLElement) => {
    const pill = el.offsetWidth
    const width = Math.max(pill, (el.previousElementSibling!.firstElementChild as HTMLElement).offsetWidth + 36)
    const over = el.getBoundingClientRect().left + width - row.current!.getBoundingClientRect().right
    setNamed({ value, pill, width, shift: Math.max(0, over) })
  }
  const leave = () => setNamed((now) => now && { ...now, leaving: true })

  const face = (a: Answer, mark?: boolean) => (
    <>
      <span data-mark={mark ? a.value : undefined}>{a.icon}</span>
      <RollingNumber quick>{String(count(a.value) || 1)}</RollingNumber>
    </>
  )

  return (
    <div ref={row} role="group" aria-label="Answers" className="relative flex flex-wrap items-center gap-y-1.5 outline-none">
      {order.map((value) => {
        const a = answers.find((x) => x.value === value)
        if (!a) return null
        const n = count(value)
        const on = picked.includes(value)
        const who = [...(given[value] ?? []), ...(on ? ["you"] : [])]
        return (
          <span
            key={value}
            inert={!n}
            className={`grid transition-[grid-template-columns,opacity] duration-450 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none ${named?.value === value ? "z-20" : ""} ${n ? "grid-cols-[1fr]" : "grid-cols-[0fr] opacity-0"} ${first.includes(value) ? "" : "starting:grid-cols-[0fr]"}`}
          >
            <span className="flex min-w-0">
              <span className="relative mr-1.5 shrink-0">
                <span
                  key={named?.value === value ? "named" : "rest"}
                  aria-hidden="true"
                  style={named?.value === value ? ({ width: named.width, left: -named.shift, "--from": `${named.shift}px`, "--to": `${named.width - named.shift - named.pill}px` } as CSSProperties) : undefined}
                  className={`absolute top-0 left-0 h-19 w-full overflow-hidden rounded-surface bg-quiet px-4.5 pt-12 text-[14px] leading-5 font-medium tracking-[-0.01em] whitespace-nowrap ring-6 ring-ground transition-[clip-path] duration-300 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none ${named?.value === value ? "starting:[clip-path:inset(0_var(--to)_28px_var(--from)_round_24px)]" : "invisible"} ${named?.value === value && !named.leaving ? "delay-300 [clip-path:inset(-6px_round_34px)]" : "[clip-path:inset(0_var(--to,0)_28px_var(--from,0)_round_24px)]"}`}
                >
                  <span className="inline-block">{say(who.map((name) => name.split(" ")[0]))}</span>
                </span>
                <button
                  type="button"
                  aria-pressed={on}
                  aria-label={`${a.label}, ${n}: ${who.join(", ")}`}
                  onClick={() => (held.current ? (held.current = false) : turn(value))}
                  onPointerEnter={(e) => e.pointerType === "mouse" && name(value, e.currentTarget)}
                  onPointerDown={(e) => {
                    const el = e.currentTarget
                    held.current = false
                    clearTimeout(timer.current)
                    if (e.pointerType === "mouse") return
                    leave()
                    timer.current = window.setTimeout(() => {
                      held.current = true
                      name(value, el)
                    }, 350)
                  }}
                  onPointerLeave={(e) => {
                    clearTimeout(timer.current)
                    if (e.pointerType === "mouse") leave()
                    else if (held.current) timer.current = window.setTimeout(leave, 2000)
                  }}
                  onFocus={(e) => e.currentTarget.matches(":focus-visible") && name(value, e.currentTarget)}
                  onBlur={leave}
                  className="relative flex h-12 cursor-pointer items-center gap-2 rounded-surface bg-quiet px-4.5 text-[16px] whitespace-nowrap transition-[scale] duration-150 outline-none select-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus active:scale-[.96] motion-reduce:transition-none"
                >
                  {face(a, !on)}
                  <span
                    aria-hidden="true"
                    className={`absolute inset-0.5 flex items-center gap-2 rounded-[22px] bg-surface px-4 text-ink transition-[clip-path] duration-400 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none ${on ? "[clip-path:circle(150%_at_26px_50%)]" : "[clip-path:circle(0%_at_26px_50%)]"}`}
                  >
                    {face(a, on)}
                  </span>
                </button>
              </span>
            </span>
          </span>
        )
      })}
      <Surface quiet view={open ? "pick" : "rest"} label="Pick an answer" onDismiss={() => setOpen(false)}>
        {open ? (
          <div className="w-72 max-w-full p-3">
            <div className="flex items-center justify-between pb-1 pl-3.5 text-[16px] leading-6 font-medium tracking-[-0.02em]">
              <span className="whitespace-nowrap transition-opacity delay-150 duration-200 motion-reduce:transition-none starting:opacity-0">Your answer</span>
              <Button look="plain" icon aria-label="Close" onClick={() => setOpen(false)}>
                <Shared id="plus">
                  <span className="block rotate-45 transition-[rotate] duration-400 ease-out motion-reduce:transition-none starting:rotate-0">
                    <Mark d="M12 5v14M5 12h14" />
                  </span>
                </Shared>
              </Button>
            </div>
            <div className="grid grid-cols-3 gap-1">
              {answers.map((a, i) => (
                <button
                  key={a.value}
                  type="button"
                  data-autofocus={i ? undefined : ""}
                  aria-pressed={picked.includes(a.value)}
                  onClick={(e) => {
                    if (!picked.includes(a.value)) flight.current = { value: a.value, from: e.currentTarget.firstElementChild!.getBoundingClientRect() }
                    turn(a.value)
                    setOpen(false)
                  }}
                  className="flex h-19 cursor-pointer flex-col items-center justify-center gap-2 rounded-inner text-[14px] leading-5 font-medium tracking-[-0.01em] whitespace-nowrap transition-[background-color,scale] duration-150 outline-none hover:bg-sunken focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus active:scale-[.96] aria-pressed:bg-sunken motion-reduce:transition-none"
                >
                  <span>{a.icon}</span>
                  {a.label}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <Trigger icon aria-label="Add an answer" aria-haspopup="dialog" onClick={() => setOpen(true)}>
            <Shared id="plus">
              <Mark d="M12 5v14M5 12h14" />
            </Shared>
          </Trigger>
        )}
      </Surface>
    </div>
  )
}
