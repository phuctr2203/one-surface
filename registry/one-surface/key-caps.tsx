"use client"

import { useSyncExternalStore, type ReactNode } from "react"
import { useMac } from "./mac"

type Props = {
  /** The keys in the order people press them: "mod+K", "shift+Enter", "?". Use mod for Command on a Mac and Ctrl everywhere else. */
  keys: string
  /** Small sits in a line of text. Large is for a help page. */
  size?: "small" | "large"
  /** Which key names to show. It finds out by itself. */
  mac?: boolean
}

const arrow = "M12 19V5M6 11l6-6 6 6"
const drawings: Record<string, { d: string; turn?: number }> = {
  command: { d: "M9 9V6.25A2.75 2.75 0 1 0 6.25 9zM15 9V6.25A2.75 2.75 0 1 1 17.75 9zM9 15v2.75A2.75 2.75 0 1 1 6.25 15zM15 15v2.75A2.75 2.75 0 1 0 17.75 15zM9 9h6v6H9z" },
  option: { d: "M4 6h4.5l7 12H20M14.5 6H20" },
  control: { d: "M6 14l6-6 6 6" },
  shift: { d: "M12 4l8 8.5h-4V19H8v-6.5H4z" },
  enter: { d: "M19 5v6.5a2.5 2.5 0 0 1-2.5 2.5H5M9.5 9.5L5 14l4.5 4.5" },
  backspace: { d: "M9 5.5h10.5v13H9L3 12zM12 9.5l5 5M17 9.5l-5 5" },
  arrowup: { d: arrow },
  arrowdown: { d: arrow, turn: 180 },
  arrowleft: { d: arrow, turn: -90 },
  arrowright: { d: arrow, turn: 90 },
}
const other: Record<string, string> = { esc: "escape", return: "enter", up: "arrowup", down: "arrowdown", left: "arrowleft", right: "arrowright", ctrl: "control", alt: "option", cmd: "command", meta: "command", " ": "space", plus: "+" }

const idOf = (key: string, mac: boolean) => {
  const k = key.toLowerCase()
  return k === "mod" ? (mac ? "command" : "control") : (other[k] ?? k)
}

const names: Record<string, string> = { escape: "Esc", tab: "Tab", space: "Space", enter: "Enter", backspace: "Backspace", arrowup: "Up", arrowdown: "Down", arrowleft: "Left", arrowright: "Right", shift: "Shift", command: "Command" }
const nameOf = (id: string, mac: boolean) => names[id] ?? (id === "control" ? (mac ? "Control" : "Ctrl") : id === "option" ? (mac ? "Option" : "Alt") : id.length === 1 ? id.toUpperCase() : id[0].toUpperCase() + id.slice(1))
const isDrawn = (id: string, mac: boolean) => (id === "control" || id === "option" ? mac : id in drawings)

const none: ReadonlySet<string> = new Set()
let down = none
const held = new Map<string, string>()
const ears = new Set<() => void>()

/** Works out which keys are down. Shift, Ctrl, Alt, and Command are read from the event, so none of them can get stuck. */
const tell = (e?: KeyboardEvent) => {
  const next = new Set(held.values())
  if (e?.shiftKey) next.add("shift")
  if (e?.ctrlKey) next.add("control")
  if (e?.altKey) next.add("option")
  if (e?.metaKey) next.add("command")
  if (next.size === down.size && [...next].every((k) => down.has(k))) return
  down = next
  ears.forEach((f) => f())
}
const isHeld = (e: KeyboardEvent) => ["Shift", "Control", "Alt", "Meta"].includes(e.key)
const press = (e: KeyboardEvent) => {
  if (!isHeld(e) && e.key) held.set(e.code, e.altKey && /^Key[A-Z]$/.test(e.code) ? e.code.at(-1)!.toLowerCase() : idOf(e.key, false))
  tell(e)
}
const lift = (e: KeyboardEvent) => {
  held.delete(e.code)
  // A Mac never says that a letter was let go while Command is down.
  if (e.key === "Meta") held.clear()
  tell(e)
}
const clear = () => {
  held.clear()
  tell()
}
const listen = (f: () => void) => {
  if (!ears.size) {
    addEventListener("keydown", press, true)
    addEventListener("keyup", lift, true)
    addEventListener("blur", clear)
  }
  ears.add(f)
  return () => {
    ears.delete(f)
    if (ears.size) return
    removeEventListener("keydown", press, true)
    removeEventListener("keyup", lift, true)
    removeEventListener("blur", clear)
    held.clear()
    down = none
  }
}

const sizes = {
  small: { cap: "h-7 min-w-7 px-2 text-[14px]", gap: 4, side: 2, round: 8, icon: 14 },
  large: { cap: "h-14 min-w-14 px-4 text-[20px]", gap: 6, side: 4, round: 14, icon: 22 },
}

/** Keys that go down when you press them for real. Press the whole combination, and they melt into one. */
export function KeyCaps({ keys, size = "small", mac }: Props) {
  const found = useMac()
  const pressed = useSyncExternalStore(listen, () => down, () => none)
  const onMac = mac ?? found
  const { cap, gap, side, round, icon } = sizes[size]
  const list = (keys === "+" ? ["+"] : keys.split("+")).map((k) => idOf(k, onMac))
  const all = list.every((k) => pressed.has(k))

  const face = (id: string): ReactNode =>
    isDrawn(id, onMac) ? (
      <svg width={icon} height={icon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" style={{ rotate: `${drawings[id].turn ?? 0}deg` }}>
        <path d={drawings[id].d} />
      </svg>
    ) : (
      nameOf(id, onMac)
    )

  return (
    <kbd className="relative inline-flex font-sans align-middle" style={{ gap, paddingBottom: side }}>
      <span className="sr-only">{list.map((k) => nameOf(k, onMac)).join(" ")}</span>
      {list.map((k, i) => {
        const on = pressed.has(k)
        const left = all && i > 0
        const right = all && i < list.length - 1
        const shape = on ? `inset(0px ${right ? 0 : gap / 2}px 0px ${left ? 0 : gap / 2}px round ${left ? 0 : round}px ${right ? 0 : round}px ${right ? 0 : round}px ${left ? 0 : round}px)` : `inset(100% ${gap / 2}px 0px ${gap / 2}px round ${round}px ${round}px ${round}px ${round}px)`
        return (
          <span key={i} aria-hidden="true" className="relative">
            <span className="absolute inset-x-0 bg-on-ground/24" style={{ top: side + round / 2, bottom: -side, borderRadius: round }} />
            <span
              className={`relative flex items-center justify-center bg-quiet leading-none font-medium tracking-[-0.02em] text-on-ground transition-[translate] ease-out motion-reduce:transition-none ${on ? "duration-75" : "duration-250"} ${cap}`}
              style={{ borderRadius: round, translate: on ? `0 ${side}px` : undefined }}
            >
              {face(k)}
              <span className="absolute inset-y-0 flex items-center justify-center bg-surface text-ink transition-[clip-path] duration-200 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none" style={{ clipPath: shape, left: -gap / 2, right: -gap / 2 }}>
                {face(k)}
              </span>
            </span>
          </span>
        )
      })}
    </kbd>
  )
}
