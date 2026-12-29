"use client"

import { useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react"
import { Trigger } from "./button"
import { FieldNote, noteId, type FieldProps } from "./field"
import { colorName, fromHex, readHex, textOn, toHex, within, type Lch } from "./oklch"
import { Shared, Surface } from "./surface"

type Props = FieldProps & {
  /** A hex code: a hash and six letters or numbers. */
  value?: string
  onChange: (value: string) => void
  placeholder?: string
  disabled?: boolean
}

/** Yellow only looks yellow when it is lighter than its neighbours. */
const YELLOW = 94
const HUES = [25, 55, YELLOW, 148, 192, 256, 296, 352]
const ROWS: { l: number; c: number; gray: number }[] = [
  { l: 0.92, c: 0.06, gray: 1 },
  { l: 0.82, c: 0.12, gray: 0.86 },
  { l: 0.7, c: 0.17, gray: 0.7 },
  { l: 0.58, c: 0.19, gray: 0.52 },
  { l: 0.46, c: 0.16, gray: 0.34 },
  { l: 0.33, c: 0.11, gray: 0 },
]
const WIDE = HUES.length + 1

type Cell = Lch & { hex: string }
const cells: Cell[] = ROWS.flatMap(({ l, c, gray }) => [...HUES.map((h) => within(h === YELLOW ? { l: l + (l > 0.6 ? 0.06 : 0), c: c * 1.2, h } : { l, c, h })), { l: gray, c: 0, h: 0 }].map((x) => ({ ...x, hex: toHex(x) })))

const nearest = (hex: string) => {
  const to = fromHex(hex)
  const far = (a: Lch) => Math.hypot(a.l - to.l, a.c * Math.cos((a.h * Math.PI) / 180) - to.c * Math.cos((to.h * Math.PI) / 180), a.c * Math.sin((a.h * Math.PI) / 180) - to.c * Math.sin((to.h * Math.PI) / 180))
  return cells.reduce((best, c, i) => (far(c) < far(cells[best]) ? i : best), 0)
}

/** The field takes on the color you point at, and its words turn light or dark to stay readable. */
export function ColorPicker({ label, hint, error, value, onChange, placeholder = "Choose a color", disabled }: Props) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const at = value && readHex(value)

  return (
    <div data-off={disabled || undefined} className="flex w-full flex-col">
      <span className="self-start px-5 pb-2 text-[14px] leading-5 font-medium tracking-[-0.01em]">{label}</span>
      <Surface block quiet view={open ? "open" : "rest"} label={label} onDismiss={() => setOpen(false)}>
        {open ? (
          <ColorGrid
            label={label}
            value={at}
            onClose={() => setOpen(false)}
            onPick={(hex) => {
              onChange(hex)
              setOpen(false)
            }}
          />
        ) : (
          <div style={at ? { backgroundColor: at, color: textOn(at) } : undefined} className={`rounded-surface ${disabled ? "opacity-50" : ""}`}>
            <Trigger
              spread
              disabled={disabled}
              aria-haspopup="dialog"
              aria-expanded={false}
              aria-label={`${label}: ${at ? `${colorName(at)}, ${at}` : placeholder}`}
              aria-describedby={noteId(id, { hint, error })}
              className={`font-normal! disabled:cursor-not-allowed ${at ? "focus-visible:-outline-offset-5! focus-visible:outline-current!" : ""} ${error ? "not-focus-visible:outline-2! not-focus-visible:-outline-offset-2! not-focus-visible:outline-solid! not-focus-visible:outline-on-ground-alert!" : ""}`}
              onClick={() => setOpen(true)}
            >
              {at ? (
                <>
                  <Shared id="name">{colorName(at)}</Shared>
                  <Shared id="hex" className="tabular-nums">
                    {at.toUpperCase()}
                  </Shared>
                </>
              ) : (
                <>
                  <span className="text-on-ground-muted">{placeholder}</span>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-on-ground-muted" aria-hidden="true">
                    <path d="M8 10l4-4 4 4M8 14l4 4 4-4" />
                  </svg>
                </>
              )}
            </Trigger>
          </div>
        )}
      </Surface>
      <FieldNote id={id} hint={hint} error={error} />
    </div>
  )
}

/** What the field becomes. Goes inside a surface. */
export function ColorGrid({ label, value, point, onPick, onClose }: { label: string; value?: string; point?: string; onPick: (hex: string) => void; onClose?: () => void }) {
  const id = useId()
  const grid = useRef<HTMLDivElement>(null)
  const [pointed, setPointed] = useState(point)
  const [typed, setTyped] = useState<string>()
  const [wrong, setWrong] = useState(false)
  const [cursor, setCursor] = useState(() => (value ? nearest(value) : 3 * WIDE + 5))

  const read = typed === undefined ? undefined : readHex(typed)
  const shown = read ?? pointed ?? value

  const aim = (hex?: string) => {
    setPointed(hex)
    if (hex) setTyped(undefined)
    setWrong(false)
  }

  const under = (e: PointerEvent) => {
    const box = grid.current!.getBoundingClientRect()
    const x = Math.floor(((e.clientX - box.left) / box.width) * WIDE)
    const y = Math.floor(((e.clientY - box.top) / box.height) * ROWS.length)
    return x < 0 || y < 0 || x >= WIDE || y >= ROWS.length ? undefined : cells[y * WIDE + x].hex
  }

  const onKeyDown = (e: KeyboardEvent) => {
    const x = cursor % WIDE
    const y = Math.floor(cursor / WIDE)
    const to = {
      ArrowLeft: [Math.max(0, x - 1), y],
      ArrowRight: [Math.min(WIDE - 1, x + 1), y],
      ArrowUp: [x, Math.max(0, y - 1)],
      ArrowDown: [x, Math.min(ROWS.length - 1, y + 1)],
      Home: [0, y],
      End: [WIDE - 1, y],
    }[e.key]
    if (to) {
      e.preventDefault()
      const next = to[1] * WIDE + to[0]
      setCursor(next)
      aim(cells[next].hex)
      grid.current!.querySelectorAll<HTMLElement>("[role=gridcell]")[next].focus()
    }
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault()
      onPick(cells[cursor].hex)
    }
  }

  return (
    <div className="w-83 max-w-full min-w-full">
      <div style={shown ? { backgroundColor: shown, color: textOn(shown) } : undefined} className="transition-colors duration-150 ease-out motion-reduce:transition-none">
        <div className="flex h-15 items-center justify-between gap-2 pt-3 pr-3 pl-6.5">
          <span id={`${id}-note`} aria-live="polite" className="min-w-0 text-[16px] leading-6 tracking-[-0.015em]">
            {wrong ? "Type six letters or numbers, such as 2F6FED." : <Shared id="name">{shown ? colorName(shown) : "Point at a color"}</Shared>}
          </span>
          {onClose && (
            <button type="button" aria-label="Close" onClick={onClose} className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full transition-colors duration-150 outline-none hover:bg-current/10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-current motion-reduce:transition-none">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          )}
        </div>
        <Shared id="hex" className="block! pb-3 pl-6.5 text-[44px] leading-16.5 tracking-[-0.05em] tabular-nums">
          <input
            aria-label={`${label} as a hex code`}
            aria-invalid={wrong}
            aria-describedby={`${id}-note`}
            autoComplete="off"
            spellCheck={false}
            maxLength={7}
            placeholder="#"
            value={typed ?? shown?.toUpperCase() ?? ""}
            onFocus={(e) => e.target.select()}
            onChange={(e) => {
              setTyped(e.target.value.toUpperCase())
              setWrong(false)
            }}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return
              e.preventDefault()
              const hex = readHex(e.currentTarget.value)
              if (hex) onPick(hex)
              else setWrong(true)
            }}
            className="block h-16.5 w-full bg-transparent outline-none selection:bg-current/20 placeholder:text-current"
          />
        </Shared>
      </div>
      <div
        ref={grid}
        role="grid"
        aria-label={label}
        className="cursor-pointer touch-none select-none"
        onKeyDown={onKeyDown}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          aim(under(e))
        }}
        onPointerMove={(e) => {
          const hex = under(e)
          if (hex && hex !== shown) aim(hex)
        }}
        onPointerUp={(e) => {
          const hex = under(e)
          if (hex && !e.button) onPick(hex)
        }}
        onPointerLeave={() => aim(undefined)}
      >
        {ROWS.map((_, y) => (
          <div key={y} role="row" className="flex">
            {cells.slice(y * WIDE, (y + 1) * WIDE).map((c, x) => {
              const i = y * WIDE + x
              const picked = c.hex === value
              return (
                <div
                  key={x}
                  role="gridcell"
                  tabIndex={i === cursor ? 0 : -1}
                  data-autofocus={i === cursor ? "" : undefined}
                  aria-label={`${colorName(c.hex)}, ${c.hex}`}
                  aria-selected={picked}
                  style={{ backgroundColor: `oklch(${c.l} ${c.c.toFixed(3)} ${c.h})`, color: textOn(c.hex) }}
                  className="grid h-11 flex-1 place-items-center outline-none focus-visible:outline-2 focus-visible:-outline-offset-6 focus-visible:outline-solid focus-visible:outline-current"
                >
                  {picked && <span className="size-2 rounded-full bg-current" />}
                </div>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}
