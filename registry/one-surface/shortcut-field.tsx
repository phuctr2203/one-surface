"use client"

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react"
import { FieldNote, noteId, type FieldProps } from "./field"
import { isMac, useMac } from "./mac"
import { isStill } from "./motion"

type Props = FieldProps & {
  /** Such as "Mod+Shift+K". Mod is Ctrl, or Command on a Mac. */
  value?: string
  onChange: (value?: string) => void
  /** Shortcuts that are in use: { "Mod+K": "Search" }. */
  taken?: Record<string, string>
  disabled?: boolean
}

const HOLD = ["Mod", "Ctrl", "Alt", "Shift"]
const NAMES: Record<string, string> = { " ": "Space", ArrowUp: "Up", ArrowDown: "Down", ArrowLeft: "Left", ArrowRight: "Right", "+": "Plus" }

const cap = (key: string, mac = isMac()) => (mac ? { Mod: "Command", Alt: "Option", Ctrl: "Control" } : { Mod: "Ctrl" })[key as "Mod"] ?? key
/** "Ctrl Shift K", as a person would read it. While drawing, pass useMac(), because a server can't know which keyboard it is. */
export const shortcutName = (value: string, mac?: boolean) => value.split("+").map((k) => cap(k, mac)).join(" ")

function read(e: KeyboardEvent) {
  const mac = isMac()
  const held = [(mac ? e.metaKey : e.ctrlKey) && "Mod", mac && e.ctrlKey && "Ctrl", e.altKey && "Alt", e.shiftKey && "Shift"].filter((k) => k !== false)
  if (["Control", "Shift", "Alt", "Meta", "AltGraph", "CapsLock", "Dead"].includes(e.key)) return { held }
  const letter = /^Key([A-Z])$/.exec(e.code)?.[1]
  const digit = /^Digit(\d)$/.exec(e.code)?.[1]
  const key = /^[a-z]$/i.test(e.key) ? e.key.toUpperCase() : (letter ?? digit ?? NAMES[e.key] ?? (e.key.length === 1 ? e.key.toUpperCase() : e.key))
  return { held, key }
}

/** Press it, then press the keys. Each one appears as a key cap that stays down for as long as you hold it. */
export function ShortcutField({ label, hint, error, value, onChange, taken = {}, disabled }: Props) {
  const id = useId()
  const mac = useMac()
  const row = useRef<HTMLSpanElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const timer = useRef(0)
  const [on, setOn] = useState(false)
  const [down, setDown] = useState<string[]>([])
  const [problem, setProblem] = useState<string>()
  const [said, setSaid] = useState("")
  useEffect(() => () => clearTimeout(timer.current), [])

  const shown = down.length ? down : on ? [] : (value?.split("+") ?? [])
  const note = problem ?? (on ? undefined : error)

  const stop = () => {
    clearTimeout(timer.current)
    setOn(false)
    setDown([])
    setProblem(undefined)
  }
  const refuse = (why: string) => {
    setProblem(why)
    if (!isStill()) row.current?.animate([0, -5, 5, -3, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 300, easing: "ease-out" })
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (!on) {
      if ((e.key === "Backspace" || e.key === "Delete") && value) {
        e.preventDefault()
        onChange(undefined)
        setSaid("Cleared.")
      }
      return
    }
    if (e.key === "Tab") return
    e.preventDefault()
    e.stopPropagation()
    if (e.repeat) return
    const { held, key } = read(e)
    if (!held.length && e.key === "Escape") return stop()
    if (!held.length && (e.key === "Backspace" || e.key === "Delete")) {
      onChange(undefined)
      setSaid("Cleared.")
      return stop()
    }
    clearTimeout(timer.current)
    setProblem(undefined)
    setDown(key ? [...held, key] : held)
    if (!key) return
    /** Some systems never say that a key came up while Command is down. */
    timer.current = window.setTimeout(() => setDown([]), 1600)
    const name = [...held, key].join("+")
    if (!held.some((k) => k !== "Shift") && !/^F\d+$/.test(key)) return refuse(`Hold ${cap("Mod")} or ${cap("Alt")} and press ${NAMES[key] ?? key} again.`)
    if (taken[name] && name !== value) return refuse(`${shortcutName(name)} is used by ${taken[name]}. Try other keys.`)
    if (name !== value) onChange(name)
    setSaid(`Set to ${shortcutName(name)}.`)
    timer.current = window.setTimeout(stop, 420)
  }

  const onKeyUp = (e: KeyboardEvent) => {
    if (!on) return
    e.preventDefault()
    const { held } = read(e)
    if (!held.length && (problem || !down.some((k) => !HOLD.includes(k)))) {
      clearTimeout(timer.current)
      setDown([])
    }
  }

  return (
    <div data-off={disabled || undefined} className="flex w-full flex-col">
      <span className="self-start px-5 pb-2 text-[14px] leading-5 font-medium tracking-[-0.01em]">{label}</span>
      <div
        className={`relative flex h-14 items-center rounded-surface outline-2 -outline-offset-2 transition-colors duration-200 motion-reduce:transition-none ${on ? "bg-surface text-ink" : disabled ? "bg-quiet/50 text-on-ground-muted" : "bg-quiet text-on-ground"} ${note && !on ? "outline-on-ground-alert" : "outline-transparent"}`}
      >
        <button
          ref={button}
          type="button"
          disabled={disabled}
          aria-label={on ? `${label}. Press the keys now, or Escape to stop.` : `${label}: ${value ? shortcutName(value, mac) : "none"}`}
          aria-describedby={noteId(id, { hint, error: note })}
          onClick={() => (on ? stop() : setOn(true))}
          onKeyDown={onKeyDown}
          onKeyUp={onKeyUp}
          onBlur={() => on && stop()}
          className={`absolute inset-0 cursor-pointer rounded-surface transition-colors duration-150 outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-focus disabled:cursor-not-allowed motion-reduce:transition-none ${on ? "focus-visible:outline-transparent" : "not-disabled:hover:bg-on-ground/6 focus-visible:-outline-offset-2"}`}
        />
        <span ref={row} aria-hidden="true" className="pointer-events-none relative flex min-w-0 flex-1 items-center gap-1 overflow-hidden px-2">
          {shown.map((k) => (
            <span
              key={k}
              className={`relative flex h-10 min-w-10 shrink-0 items-center justify-center overflow-hidden rounded-inner px-3 text-[15px] leading-6 font-medium tracking-[-0.02em] transition-[scale,opacity,translate] duration-250 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none starting:-translate-y-1.5 starting:scale-90 starting:opacity-0 ${on ? "translate-y-px scale-[.96] bg-ink text-surface" : disabled ? "bg-on-ground/6" : "bg-on-ground/12"}`}
            >
              {cap(k, mac)}
            </span>
          ))}
          {!shown.length && (
            <span className={`px-3 text-[16px] leading-6 tracking-[-0.015em] ${on ? "text-ink-muted" : "text-on-ground-muted"} truncate`}>{on ? "Press the keys" : "None"}</span>
          )}
        </span>
        {value && !on && !disabled && (
          <button
            type="button"
            aria-label={`Clear ${label}`}
            onClick={() => {
              onChange(undefined)
              setSaid("Cleared.")
              button.current?.focus()
            }}
            className="relative mr-1.5 grid size-11 shrink-0 cursor-pointer place-items-center rounded-full text-on-ground-muted transition-colors duration-150 outline-none hover:bg-on-ground/9 hover:text-on-ground focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        )}
      </div>
      <FieldNote id={id} hint={hint} error={note} />
      <span role="status" className="sr-only">
        {said}
      </span>
    </div>
  )
}
