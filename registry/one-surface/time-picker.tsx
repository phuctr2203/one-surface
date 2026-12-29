"use client"

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react"
import { Trigger } from "./button"
import { FieldNote, noteId, type FieldProps } from "./field"
import { Shared, Surface } from "./surface"

type Props = FieldProps & {
  /** A time as "09:30", from "00:00" to "23:59". */
  value?: string
  onChange: (value: string) => void
  /** Minutes between times, such as 15. Without it, any minute can be typed. */
  step?: number
  /** First and last time that can be picked, as "08:00". */
  min?: string
  max?: string
  /** Shows 1 to 12 with AM and PM. The value stays "13:30". */
  hour12?: boolean
  placeholder?: string
  disabled?: boolean
}

const two = (n: number) => String(n).padStart(2, "0")
const write = (minutes: number) => `${two(Math.floor(minutes / 60))}:${two(minutes % 60)}`
const count = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))
const half = (h: number) => (h < 12 ? "AM" : "PM")
const hourText = (h: number, hour12?: boolean) => (hour12 ? String(h % 12 || 12) : two(h))
const say = (minutes: number, hour12?: boolean) => {
  const h = Math.floor(minutes / 60)
  return `${hourText(h, hour12)}:${two(minutes % 60)}${hour12 ? ` ${half(h)}` : ""}`
}

/** Reads "9", "930", "9:30", "21.30", and "9:30 pm" as minutes since midnight. */
export function readTime(text: string) {
  const found = /^(\d{1,2}?)(?:[:. ]?(\d{2}))? ?(?:([ap])m?)?$/i.exec(text.trim())
  if (!found) return
  const part = found[3]?.toLowerCase()
  const m = Number(found[2] ?? 0)
  let h = Number(found[1])
  if (part) {
    if (h < 1 || h > 12) return
    h = (h % 12) + (part === "p" ? 12 : 0)
  }
  if (h < 24 && m < 60) return { minutes: h * 60 + m, sure: !!part || h > 12 || h === 0 }
}

/** "930" becomes "9:30" while it is typed, and "9:300" becomes "93:00". */
const tidy = (text: string) => {
  const digits = text.replace(/:/g, "")
  if (/^\d{1,2}:\d{0,2}$/.test(text) || !/^\d{3,4}$/.test(digits)) return text
  return `${digits.slice(0, -2)}:${digits.slice(-2)}`
}

const CELL =
  "flex h-11 cursor-pointer items-center justify-center rounded-inner text-[16px] leading-6 tracking-[-0.015em] tabular-nums transition-colors duration-150 outline-none focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus aria-[current=time]:bg-ink aria-[current=time]:font-medium aria-[current=time]:text-surface aria-[current=time]:focus-visible:outline-offset-1 not-aria-[current=time]:hover:bg-sunken motion-reduce:transition-none"
const BIG = "text-[52px] leading-19.5 tracking-[-0.05em] tabular-nums"

/** Pick an hour and it becomes the big time, then the same place offers the minutes. Typing works too. */
export function TimePicker({ label, hint, error, value, onChange, step, min = "00:00", max = "23:59", hour12, placeholder = "Choose a time", disabled }: Props) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [hour, setHour] = useState<number>()
  const [typed, setTyped] = useState("")
  const [wrong, setWrong] = useState<string>()
  const input = useRef<HTMLInputElement>(null)

  const now = value ? count(value) : undefined
  const nowHour = now === undefined ? undefined : Math.floor(now / 60)
  const nowMinute = now === undefined ? undefined : now % 60
  const [first, last] = [count(min), count(max)]
  const fits = (t: number) => t >= first && t <= last

  const hours = Array.from({ length: 24 }, (_, h) => h).filter((h) => h * 60 + 59 >= first && h * 60 <= last)
  const every = step && step >= 5 ? step : 5
  const minutesOf = (h: number) => Array.from({ length: Math.ceil(60 / every) }, (_, i) => i * every).filter((m) => fits(h * 60 + m))

  const read = () => {
    if (hour !== undefined) return /^\d{1,2}$/.test(typed) && Number(typed) < 60 ? hour * 60 + Number(typed) : undefined
    const time = readTime(typed)
    if (!time) return
    const later = time.minutes + 720
    return hour12 && !time.sure && !fits(time.minutes) && later < 1440 && fits(later) ? later : time.minutes
  }
  const meant = typed ? read() : undefined
  const lit = hour ?? (meant === undefined ? nowHour : Math.floor(meant / 60))

  const clear = () => {
    setTyped("")
    setWrong(undefined)
  }
  const go = (to?: number) => {
    clear()
    setHour(to)
  }
  const close = () => {
    setOpen(false)
    go(undefined)
  }
  const commit = (t?: number) => {
    if (t === undefined) return setWrong(hour === undefined ? "Type a time such as 9:30." : "Minutes go from 00 to 59.")
    if (!fits(t)) return setWrong(`Pick a time from ${say(first, hour12)} to ${say(last, hour12)}.`)
    if (step && t % step) return setWrong(`Times go in steps of ${step} minutes.`)
    onChange(write(t))
    close()
  }
  const pickHour = (h: number) => {
    const left = minutesOf(h)
    if (left.length === 1) commit(h * 60 + left[0])
    else go(h)
  }

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    const inText = e.target === input.current
    if (/^\d$/.test(e.key) && !inText) input.current!.focus()
    if (e.key === "Enter" && inText) {
      e.preventDefault()
      commit(meant)
    }
    if (e.key === "Backspace" && !typed && hour !== undefined) {
      e.preventDefault()
      go(undefined)
    }
    const cells = [...e.currentTarget.querySelectorAll<HTMLElement>("[data-cell]")]
    const at = cells.indexOf(document.activeElement as HTMLElement)
    const wide = getComputedStyle(cells[0].parentElement!).gridTemplateColumns.split(" ").length
    const to = { ArrowRight: at + 1, ArrowLeft: at - 1, ArrowDown: at < 0 ? 0 : at + wide, ArrowUp: at - wide, Home: 0, End: cells.length - 1 }[e.key]
    if (to === undefined || (inText && e.key !== "ArrowDown")) return
    e.preventDefault()
    cells[to]?.focus()
  }

  const face = (big?: boolean) =>
    now !== undefined && (
      <>
        <Shared id={`h${nowHour}`}>{hourText(nowHour!, hour12)}</Shared>
        <span>:</span>
        <Shared id={`m${nowMinute}`}>{two(nowMinute!)}</Shared>
        {hour12 && <span className={big ? "pl-2 text-[20px] tracking-[-0.03em]" : "pl-1"}>{half(nowHour!)}</span>}
      </>
    )

  const cell = (n: number, kind: "h" | "m", text: string, name: string, onPick: () => void, focus: boolean) => {
    const on = kind === "h" ? n === lit : n === nowMinute && hour === nowHour
    return (
      <button key={n} type="button" data-cell="" tabIndex={focus ? 0 : -1} data-autofocus={focus ? "" : undefined} aria-label={name} aria-current={on ? "time" : undefined} onClick={onPick} className={CELL}>
        {on ? text : <Shared id={`${kind}${n}`}>{text}</Shared>}
      </button>
    )
  }
  const hourGrid = (list: number[]) => (
    <div role="group" aria-label="Hour" className="grid grid-cols-6">
      {list.map((h) => cell(h, "h", hourText(h, hour12), hour12 ? `${hourText(h, true)} ${half(h)}` : two(h), () => pickHour(h), h === (hours.includes(nowHour!) ? nowHour : (hours.find((x) => x >= 9) ?? hours[0]))))}
    </div>
  )
  const caption = (text: string) => <p className="px-3.5 pt-2 pb-1 text-[14px] leading-5 tracking-[-0.01em] text-ink-muted">{text}</p>
  const parts = hour12 ? [hours.filter((h) => h < 12), hours.filter((h) => h > 11)].filter((l) => l.length) : [hours]

  const typing = (name: string, className: string) => (
    <input
      ref={input}
      aria-label={name}
      aria-invalid={!!wrong}
      aria-describedby={wrong && `${id}-wrong`}
      inputMode={hour12 && hour === undefined ? "text" : "numeric"}
      autoComplete="off"
      maxLength={hour === undefined ? 8 : 2}
      value={typed}
      onChange={(e) => {
        setTyped(hour === undefined ? tidy(e.target.value) : e.target.value.replace(/\D/g, ""))
        setWrong(undefined)
      }}
      className={`absolute inset-y-0 left-0 bg-transparent outline-none ${BIG} ${className}`}
    />
  )

  const minutes = hour === undefined ? [] : minutesOf(hour)
  const firstMinute = hour === nowHour && minutes.includes(nowMinute!) ? nowMinute : minutes[0]

  let content: ReactNode
  if (!open)
    content = (
      <Trigger
        spread
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={false}
        aria-label={`${label}: ${now === undefined ? placeholder : say(now, hour12)}`}
        aria-describedby={noteId(id, { hint, error })}
        className={`font-normal! disabled:cursor-not-allowed disabled:bg-ground/50 disabled:text-on-ground-muted ${error ? "not-focus-visible:outline-2! not-focus-visible:-outline-offset-2! not-focus-visible:outline-solid! not-focus-visible:outline-on-ground-alert!" : ""}`}
        onClick={() => setOpen(true)}
      >
        {now === undefined ? <span className="text-on-ground-muted">{placeholder}</span> : <span className="tabular-nums">{face()}</span>}
        {!disabled && (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-on-ground-muted" aria-hidden="true">
            <path d="M12 7.5V12l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z" />
          </svg>
        )}
      </Trigger>
    )
  else
    content = (
      <div className="w-83 max-w-full min-w-full p-3" onKeyDown={onKeyDown}>
        <div className="flex items-start justify-between pb-2 pl-3.5">
          {hour === undefined ? (
            <div className={`group relative min-w-0 flex-1 ${BIG}`}>
              {typing("Type a time, such as 9:30", "w-full")}
              <span aria-hidden="true" className={`pointer-events-none whitespace-nowrap transition-colors duration-150 ${typed ? "invisible" : now === undefined ? "text-ink-muted" : "group-focus-within:text-ink-muted"}`}>
                {face(true) || (hour12 ? "9:00" : "09:00")}
              </span>
            </div>
          ) : (
            <div className={`flex min-w-0 flex-1 items-start ${BIG}`}>
              <button type="button" aria-label={`Change the hour, ${hourText(hour, hour12)}${hour12 ? ` ${half(hour)}` : ""}`} onClick={() => go(undefined)} className="-mx-2 h-19.5 min-w-11 cursor-pointer rounded-inner px-2 transition-colors duration-150 outline-none hover:bg-sunken focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus motion-reduce:transition-none">
                <Shared id={`h${hour}`}>{hourText(hour, hour12)}</Shared>
              </button>
              <span>:</span>
              <span className="relative">
                {typing("Type the minutes", "w-[2.2ch]")}
                <span aria-hidden="true" className={`pointer-events-none text-ink-muted ${typed ? "invisible" : ""}`}>
                  {two(firstMinute ?? 0)}
                </span>
              </span>
              {hour12 && <span className="pl-2 text-[20px] tracking-[-0.03em]">{half(hour)}</span>}
            </div>
          )}
          <button
            type="button"
            aria-label={meant === undefined ? "Close" : `Use ${say(meant, hour12)}`}
            onClick={() => (meant === undefined ? close() : commit(meant))}
            className={`grid size-11 shrink-0 cursor-pointer place-items-center rounded-inner transition-colors duration-150 outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus motion-reduce:transition-none ${meant === undefined ? "hover:bg-sunken" : "bg-ink text-surface"}`}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d={meant === undefined ? "M6 6l12 12M18 6L6 18" : "M5 12.5l4.5 4.5L19 7.5"} />
            </svg>
          </button>
        </div>
        {wrong && (
          <p id={`${id}-wrong`} role="alert" className="px-3.5 pb-3 text-[14px] leading-5 tracking-[-0.01em] text-pretty text-ink-danger">
            {wrong}
          </p>
        )}
        {hour === undefined ? (
          parts.map((list) => (
            <div key={list[0]}>
              {hour12 && caption(half(list[0]))}
              {hourGrid(list)}
            </div>
          ))
        ) : (
          <div role="group" aria-label="Minutes" className="grid" style={{ gridTemplateColumns: `repeat(${Math.min(6, minutes.length)}, minmax(0, 1fr))` }}>
            {minutes.map((m) => cell(m, "m", two(m), `${say(hour * 60 + m, hour12)}`, () => commit(hour * 60 + m), m === firstMinute))}
          </div>
        )}
      </div>
    )

  return (
    <div data-off={disabled || undefined} className="flex w-full flex-col">
      <span className="self-start px-5 pb-2 text-[14px] leading-5 font-medium tracking-[-0.01em]">{label}</span>
      <Surface block quiet view={!open ? "rest" : hour === undefined ? "hour" : "minute"} label={label} onDismiss={close}>
        {content}
      </Surface>
      <FieldNote id={id} hint={hint} error={error} />
    </div>
  )
}
