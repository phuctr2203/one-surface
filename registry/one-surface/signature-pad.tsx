"use client"

import { useEffect, useId, useMemo, useRef, useState, type FocusEvent, type KeyboardEvent, type PointerEvent } from "react"
import { Button } from "./button"
import { FieldNote, noteId, type FieldProps } from "./field"
import { isStill } from "./motion"

type Point = { x: number; y: number; r: number }
type Stroke = Point[]

export type Signature = {
  /** A drawing that stays sharp at any size. */
  svg: string
  /** The name, when it was typed. */
  typed?: string
  /** The same as a picture with a clear background. */
  png: (width?: number) => Promise<Blob>
}

type Props = FieldProps & {
  /** Shown under the line, such as who signs. */
  name: string
  /** Gets the signature when it is done, and nothing when it is taken away. */
  onChange: (signature?: Signature) => void
  disabled?: boolean
}

const LINE = 144
const fix = (n: number) => String(Math.round(n * 10) / 10)
const dot = ({ x, y, r }: Point) => `M${fix(x - r)} ${fix(y)}a${fix(r)} ${fix(r)} 0 1 1 ${fix(r * 2)} 0a${fix(r)} ${fix(r)} 0 1 1 ${fix(-r * 2)} 0z`

/** Rounds the corners of a stroke, then draws its outline, so one shape can be thin and thick. */
function outline(stroke: Stroke) {
  if (stroke.length < 3) return stroke.map((p) => dot({ ...p, r: 2.2 })).join("")
  const middle = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, r: (a.r + b.r) / 2 })
  const line: Point[] = [stroke[0]]
  for (let i = 1; i < stroke.length - 1; i++) {
    const [from, turn, to] = [middle(stroke[i - 1], stroke[i]), stroke[i], middle(stroke[i], stroke[i + 1])]
    const parts = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 2.5))
    for (let k = 1; k <= parts; k++) {
      const t = k / parts
      const at = (n: "x" | "y" | "r") => (1 - t) ** 2 * from[n] + 2 * t * (1 - t) * turn[n] + t ** 2 * to[n]
      line.push({ x: at("x"), y: at("y"), r: at("r") })
    }
  }
  line.push(stroke.at(-1)!)
  let left = ""
  const right: string[] = []
  let corners = ""
  let before = { x: 0, y: 0 }
  line.forEach((p, i) => {
    const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]]
    const long = Math.hypot(b.x - a.x, b.y - a.y) || 1
    const way = { x: (b.x - a.x) / long, y: (b.y - a.y) / long }
    if (i && way.x * before.x + way.y * before.y < 0.8) corners += dot(p)
    before = way
    left += `${i ? "L" : "M"}${fix(p.x + way.y * p.r)} ${fix(p.y - way.x * p.r)}`
    right.push(`${fix(p.x - way.y * p.r)} ${fix(p.y + way.x * p.r)}`)
  })
  return `${left}L${right.reverse().join("L")}z${dot(line[0])}${dot(line.at(-1)!)}${corners}`
}

const ink = (strokes: Stroke[], points = Infinity) =>
  strokes
    .map((s) => {
      const part = s.slice(0, Math.max(0, points))
      points -= s.length
      return outline(part)
    })
    .join("")

const TYPED = "400 44px Geist, ui-sans-serif, system-ui, sans-serif"

function finished(strokes: Stroke[], typed: string): Signature {
  const pen = document.createElement("canvas").getContext("2d")!
  pen.font = TYPED
  const all = strokes.flat()
  const edge = 6
  const [x, y] = typed ? [0, 0] : [Math.min(...all.map((p) => p.x)) - edge, Math.min(...all.map((p) => p.y)) - edge]
  const wide = Math.ceil(typed ? pen.measureText(typed).width + edge * 2 : Math.max(...all.map((p) => p.x)) + edge - x)
  const high = Math.ceil(typed ? 60 : Math.max(...all.map((p) => p.y)) + edge - y)
  const path = ink(strokes)
  const safe = typed.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!)
  const inside = typed ? `<text x="${edge}" y="44" font-family="Geist, sans-serif" font-size="44">${safe}</text>` : `<path d="${path}"/>`
  return {
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${wide}" height="${high}" viewBox="${fix(x)} ${fix(y)} ${wide} ${high}">${inside}</svg>`,
    typed: typed || undefined,
    png: (width = wide * 3) => {
      const canvas = document.createElement("canvas")
      const scale = width / wide
      canvas.width = Math.round(width)
      canvas.height = Math.round(high * scale)
      const to = canvas.getContext("2d")!
      to.scale(scale, scale)
      to.translate(-x, -y)
      to.font = TYPED
      if (typed) to.fillText(typed, edge, 44)
      else to.fill(new Path2D(path))
      return new Promise((done, no) => canvas.toBlob((b) => (b ? done(b) : no(new Error("The picture could not be made."))), "image/png"))
    },
  }
}

/** A quiet field that lights up from the spot where the pen lands. When you are done, the light leaves and the ink stays on its line. */
export function SignaturePad({ label, hint, error, name, onChange, disabled }: Props) {
  const id = useId()
  const [mode, setMode] = useState<"rest" | "draw" | "type">("rest")
  const [strokes, setStrokes] = useState<Stroke[]>([])
  const [typed, setTyped] = useState("")
  const [saved, setSaved] = useState<{ strokes: Stroke[]; typed: string }>({ strokes: [], typed: "" })
  const [points, setPoints] = useState<number>()
  const [spot, setSpot] = useState({ x: 0, y: 0 })
  const [width, setWidth] = useState(0)

  const box = useRef<HTMLDivElement>(null)
  const drawing = useRef<SVGSVGElement>(null)
  const live = useRef<{ stroke: Stroke; time: number; first: boolean }>(undefined)
  const pull = useRef({ frame: 0, finish: () => {} })
  const back = useRef(false)

  const lit = mode !== "rest"
  const signed = !!(saved.strokes.length || saved.typed)
  const empty = !strokes.length && !typed.trim()
  const path = useMemo(() => ink(strokes, points), [strokes, points])

  const rest = (keep: boolean) => {
    pull.current.finish()
    live.current = undefined
    setMode("rest")
    if (!keep) {
      setStrokes(saved.strokes)
      return setTyped(saved.typed)
    }
    const next = { strokes, typed: strokes.length ? "" : typed.trim() }
    setTyped(next.typed)
    if (next.strokes === saved.strokes && next.typed === saved.typed) return
    setSaved(next)
    onChange(empty ? undefined : finished(next.strokes, next.typed))
  }

  const leave = useRef(rest)
  useEffect(() => {
    leave.current = rest
  })
  useEffect(() => {
    if (!lit) return
    const outside = (e: globalThis.PointerEvent) => {
      if (!box.current!.contains(e.target as Node)) leave.current(true)
    }
    document.addEventListener("pointerdown", outside)
    return () => document.removeEventListener("pointerdown", outside)
  }, [lit])
  useEffect(() => () => cancelAnimationFrame(pull.current.frame), [])

  const press = (e: { clientX: number; clientY: number; currentTarget: Element; detail?: number }) => {
    const r = box.current!.getBoundingClientRect()
    const from = e.detail === 0 ? e.currentTarget.getBoundingClientRect() : undefined
    setSpot({ x: (from ? from.left + from.width / 2 : e.clientX) - r.left, y: (from ? from.top + from.height / 2 : e.clientY) - r.top })
  }

  /** The drawing may be smaller than it was made, so the pen asks the drawing where it is. */
  const where = (e: { clientX: number; clientY: number }) => {
    const { x, y } = new DOMPoint(e.clientX, e.clientY).matrixTransform(drawing.current!.getScreenCTM()!.inverse())
    return { x, y }
  }

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (disabled || e.button) return
    e.preventDefault()
    if (!lit) press(e)
    box.current!.focus({ preventScroll: true })
    if (!lit && saved.typed) return setMode("type")
    setMode("draw")
    if (!lit && signed) return
    pull.current.finish()
    e.currentTarget.setPointerCapture(e.pointerId)
    const wide = strokes.length ? width : box.current!.clientWidth
    if (!strokes.length) setWidth(wide)
    const at = strokes.length ? where(e) : { x: e.clientX - box.current!.getBoundingClientRect().left, y: e.clientY - box.current!.getBoundingClientRect().top }
    live.current = { stroke: [{ ...at, r: 1.3 }], time: e.timeStamp, first: !lit }
    setStrokes((s) => [...s, live.current!.stroke])
  }

  const onPointerMove = (e: PointerEvent) => {
    const l = live.current
    if (!l) return
    const next = [...l.stroke]
    const seen = e.nativeEvent.getCoalescedEvents?.() ?? []
    for (const p of seen.length ? seen : [e.nativeEvent]) {
      const to = where(p)
      const last = next.at(-1)!
      const far = Math.hypot(to.x - last.x, to.y - last.y)
      if (far < 1.5) continue
      const speed = far / Math.max(1, p.timeStamp - l.time)
      const want = p.pointerType === "pen" && p.pressure ? 0.8 + p.pressure * 2.4 : Math.max(0.9, 2.7 - speed * 1.3)
      next.push({ x: last.x + (to.x - last.x) * 0.65, y: last.y + (to.y - last.y) * 0.65, r: last.r + (want - last.r) * 0.3 })
      l.time = p.timeStamp
    }
    l.stroke = next
    setStrokes((s) => [...s.slice(0, -1), next])
  }

  const onPointerUp = (e: PointerEvent) => {
    const l = live.current
    if (!l) return
    live.current = undefined
    const end = where(e)
    const done = [...l.stroke]
    if (done.length > 2) done.push({ ...end, r: Math.max(0.7, done.at(-1)!.r * 0.6) })
    setStrokes((s) => [...s.slice(0, -1), done])
  }

  /** The page was scrolled, not signed. */
  const onPointerCancel = () => {
    const l = live.current
    if (!l) return
    live.current = undefined
    setStrokes((s) => s.slice(0, -1))
    if (l.first) setMode("rest")
  }

  /** Pulls the ink back into the pen until this many strokes are left. */
  const rewind = (keep: number) => {
    pull.current.finish()
    const count = (s: Stroke[]) => s.reduce((n, p) => n + p.length, 0)
    const left = strokes.slice(0, keep)
    const [from, to] = [count(strokes), count(left)]
    const finish = () => {
      cancelAnimationFrame(pull.current.frame)
      pull.current.finish = () => {}
      setPoints(undefined)
      setStrokes(left)
    }
    if (isStill()) return finish()
    const start = performance.now()
    const time = Math.min(420, 160 + (from - to) * 2)
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, now - start) / time)
      if (t === 1) return finish()
      setPoints(Math.round(from + (to - from) * (1 - (1 - t) ** 3)))
      pull.current.frame = requestAnimationFrame(tick)
    }
    pull.current = { frame: requestAnimationFrame(tick), finish }
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (!lit) return
    if (e.key === "Escape") {
      e.stopPropagation()
      back.current = true
      rest(false)
    }
    if (mode === "draw" && e.key.toLowerCase() === "z" && (e.ctrlKey || e.metaKey) && strokes.length) {
      e.preventDefault()
      rewind(strokes.length - 1)
    }
  }
  const onBlur = (e: FocusEvent) => {
    if (lit && e.relatedTarget && !box.current!.contains(e.relatedTarget)) rest(true)
  }

  const face = (main: boolean) => (
    <>
      <span aria-hidden="true" style={{ top: LINE }} className={`absolute inset-x-6.5 h-px ${main ? "bg-on-ground/25" : "bg-ink/25"}`} />
      {empty && mode !== "type" && (
        <span aria-hidden="true" className={`absolute left-6.5 text-[16px] leading-6 tracking-[-0.015em] ${main ? "text-on-ground-muted" : "text-ink-muted"}`} style={{ top: LINE - 34 }}>
          Sign here
        </span>
      )}
      <svg ref={main ? drawing : undefined} viewBox={width ? `0 0 ${width} ${LINE * 2}` : undefined} style={{ height: LINE * 2 }} className="pointer-events-none absolute inset-x-0 top-0 w-full overflow-visible" fill="currentColor" aria-hidden="true">
        <path d={path} />
      </svg>
    </>
  )
  const size = { top: LINE - 58, fontSize: `clamp(14px, ${(170 / Math.max(4, typed.length)).toFixed(1)}cqw, 44px)` }
  const written = "absolute inset-x-6.5 h-16 leading-16 tracking-[-0.05em]"
  const plain = "h-11 shrink-0 cursor-pointer rounded-inner px-3.5 text-[15px] font-medium tracking-[-0.02em] whitespace-nowrap transition-colors duration-150 outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none"

  return (
    <div data-off={disabled || undefined} className="@container flex w-full flex-col">
      <span className="self-start px-5 pb-2 text-[14px] leading-5 font-medium tracking-[-0.01em]">{label}</span>
      <div
        ref={box}
        role="group"
        aria-label={label}
        aria-describedby={noteId(id, { hint, error })}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        onBlur={onBlur}
        className={`relative h-52 overflow-clip rounded-surface outline-2 -outline-offset-2 select-none ${disabled ? "bg-quiet/50 text-on-ground-muted" : "bg-quiet text-on-ground"} ${error && !lit ? "outline-on-ground-alert" : "outline-transparent"}`}
      >
        <div inert={lit} className="absolute inset-0">
          {face(true)}
          {!strokes.length && typed && (
            <span style={size} className={`${written} overflow-hidden whitespace-nowrap`}>
              {typed}
            </span>
          )}
          <span className={`absolute bottom-3 left-6.5 truncate text-[14px] leading-11 tracking-[-0.01em] text-on-ground-muted ${signed ? "right-25" : "right-35"}`}>{name}</span>
          {!disabled && (
            <button
              type="button"
              aria-label={signed ? `Change the signature, ${label}` : `Type it instead, ${label}`}
              ref={(el) => {
                if (el && back.current && !lit) el.focus({ preventScroll: true })
                if (!lit) back.current = false
              }}
              onClick={(e) => {
                press(e)
                setMode(signed && saved.strokes.length ? "draw" : "type")
              }}
              className={`${plain} absolute right-3 bottom-3 hover:bg-on-ground/9`}
            >
              {signed ? "Change" : "Type it instead"}
            </button>
          )}
        </div>
        <div
          inert={!lit}
          style={{ clipPath: `circle(${lit ? 150 : 0}% at ${spot.x}px ${spot.y}px)` }}
          className="absolute inset-0 bg-surface text-ink transition-[clip-path] duration-520 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none"
        >
          {face(false)}
          {mode === "type" ? (
            <input
              autoFocus
              aria-label={`Type your name, ${label}`}
              autoComplete="name"
              spellCheck={false}
              placeholder="Your name"
              maxLength={40}
              value={typed}
              style={size}
              onChange={(e) => setTyped(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== "Enter") return
                e.preventDefault()
                back.current = true
                rest(true)
              }}
              className={`${written} bg-transparent outline-none select-text placeholder:text-ink-muted`}
            />
          ) : (
            !strokes.length &&
            typed && (
              <span aria-hidden="true" style={size} className={`${written} overflow-hidden whitespace-nowrap`}>
                {typed}
              </span>
            )
          )}
          <div className="absolute inset-x-3 bottom-3 flex h-11 items-center">
            {mode === "draw" && strokes.length > 0 ? (
              <>
                <button type="button" aria-label="Undo the last stroke" onClick={() => rewind(strokes.length - 1)} className={`${plain} hover:bg-sunken`}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M8 5L3.5 9.5 8 14M3.5 9.5H15a5.5 5.5 0 0 1 0 11h-4" />
                  </svg>
                </button>
                <button type="button" onClick={() => rewind(0)} className={`${plain} hover:bg-sunken`}>
                  Clear
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setTyped("")
                  setMode(mode === "type" ? "draw" : "type")
                }}
                className={`${plain} hover:bg-sunken`}
              >
                {mode === "type" ? "Draw it instead" : "Type it instead"}
              </button>
            )}
            <Button
              className="ml-auto"
              onClick={(e) => {
                press(e)
                back.current = true
                rest(true)
              }}
            >
              {empty && signed ? "Remove" : "Done"}
            </Button>
          </div>
        </div>
        {mode !== "type" && (
          <div
            role="img"
            aria-label={signed ? (saved.typed ? `Signed as ${saved.typed}` : "Signed") : "Not signed yet"}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerCancel}
            className={`absolute inset-x-0 top-0 bottom-16 ${disabled ? "cursor-not-allowed" : lit || !signed ? "cursor-crosshair" : "cursor-pointer"} ${lit ? "touch-none" : "touch-pan-y"}`}
          />
        )}
      </div>
      <FieldNote id={id} hint={hint} error={error} />
    </div>
  )
}
