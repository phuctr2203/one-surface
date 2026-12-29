"use client"

import { useLayoutEffect, useRef, useState, type KeyboardEvent } from "react"
import { Button } from "./button"
import { ChartEmpty, ChartHead, ChartTable, SHADES, back, moved, useBox } from "./chart-parts"

export type TreePart = {
  name: string
  value: number
  /** What it is made of. Any part with these can be opened, as deep as you like. */
  parts?: TreePart[]
}

type Props = {
  label: string
  parts: TreePart[]
  /** The number at rest. Defaults to the total. */
  headline?: string
  note?: string
  tone?: "good" | "bad"
  format?: (value: number) => string
  height?: number
  empty?: string
}

type Box = { left: number; top: number; width: number; height: number }

const GAP = 4
const HEAD = 68
const EDGE = 10
const GLIDE = "520ms cubic-bezier(.22,1,.36,1)"

const total = (parts: { value: number }[]) => parts.reduce((sum, p) => sum + p.value, 0)

/** Cuts a box into pieces by size, each as close to a square as it can be. Give the biggest first. */
function cut(values: number[], width: number, height: number, gap: number): Box[] {
  const boxes: Box[] = []
  let [x, y, w, h] = [0, 0, width + gap, height + gap]
  let rest = values.reduce((a, b) => a + b, 0)
  for (let i = 0; i < values.length; ) {
    const short = Math.min(w, h)
    const unit = (w * h) / rest
    const row = (n: number) => values.slice(i, i + n).reduce((a, b) => a + b, 0)
    const worst = (n: number) => {
      const thick = (row(n) * unit) / short
      return Math.max(...values.slice(i, i + n).map((v) => Math.max((v * unit) / thick ** 2, thick ** 2 / (v * unit))))
    }
    let n = 1
    while (i + n < values.length && worst(n + 1) <= worst(n)) n++
    const thick = (row(n) * unit) / short
    let along = 0
    for (const v of values.slice(i, i + n)) {
      const long = (v / row(n)) * short
      const [l, t, r, b] = w >= h ? [x, y + along, x + thick, y + along + long] : [x + along, y, x + along + long, y + thick]
      boxes.push({ left: Math.round(l), top: Math.round(t), width: Math.round(r) - Math.round(l) - gap, height: Math.round(b) - Math.round(t) - gap })
      along += long
    }
    rest -= row(n)
    i += n
    if (w >= h) [x, w] = [x + thick, w - thick]
    else [y, h] = [y + thick, h - thick]
  }
  return boxes
}

/** Biggest first. Pieces too small to hold their name are put together, so every piece can be read and pressed. */
function gather(parts: TreePart[], width: number, height: number, wide: (words: string) => number): TreePart[] {
  const sorted = parts.filter((p) => p.value > 0).sort((a, b) => b.value - a.value)
  const need = (name: string) => Math.min(104, Math.max(28, ...name.split(" ").map((word) => wide(word))) + 28)
  const lost = (list: TreePart[]) => cut(list.map((p) => p.value), width, height, GAP).filter((b, i) => b.height < 44 || b.width < need(list[i].name)).length
  let best = { list: sorted, lost: lost(sorted) }
  for (let few = 2; best.lost && few < sorted.length; few++) {
    const small = sorted.slice(-few)
    const list = [...sorted.slice(0, -few), { name: `${few} others`, value: total(small), parts: small }].sort((a, b) => b.value - a.value)
    if (lost(list) < best.lost) best = { list, lost: lost(list) }
  }
  return best.list
}

/** Sizes as pieces of one surface. Press a piece and it grows to fill the whole, and what it is made of comes apart inside it. */
export function Treemap({ label, parts, headline, note, tone, format = (n) => n.toLocaleString("en-US"), height = 440, empty = "Nothing to show yet." }: Props) {
  const { ref, width, wide } = useBox<HTMLDivElement>()
  const [path, setPath] = useState<string[]>([])
  const [lit, setLit] = useState<string>()
  const map = useRef<HTMLDivElement>(null)
  const goTo = useRef<string>(undefined)

  useLayoutEffect(() => {
    if (goTo.current === undefined) return
    map.current?.querySelector<HTMLElement>(`[data-piece="${CSS.escape(goTo.current)}"]`)?.focus({ preventScroll: true })
    goTo.current = undefined
  }, [path])

  const whole = total(parts)
  if (whole <= 0) return <ChartEmpty label={label}>{empty}</ChartEmpty>

  const [w, h] = [width - EDGE * 2, height - HEAD - EDGE]
  const top = width ? gather(parts, width, height, wide) : parts
  const trail: TreePart[] = []
  let level = top
  for (const name of path) {
    const next = level.find((p) => p.name === name)
    if (!next?.parts) break
    trail.push(next)
    level = gather(next.parts, w, h, wide)
  }
  const inside = trail.at(-1)
  const point = level.find((p) => p.name === lit)
  const share = (value: number, of: number) => {
    const part = (value / of) * 100
    return part < 1 ? "under 1%" : `${Math.round(part)}%`
  }
  const of = inside ? inside.name : "everything"

  const go = (next: string[], focus: string) => {
    goTo.current = focus
    setLit(undefined)
    setPath(next)
  }
  const goBack = () => go(path.slice(0, trail.length - 1), [...path.slice(0, trail.length - 1), inside!.name].join("/"))
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== "Escape" || !inside) return
    e.stopPropagation()
    goBack()
  }

  /** Draws the pieces of one level. Pieces of a closed one are only traces. */
  const draw = (list: TreePart[], box: { width: number; height: number }, above: string[], awake: boolean) => {
    const depth = above.length
    const open = awake ? trail[depth] : undefined
    const [fullW, fullH] = depth ? [w, h] : [width, height]
    const [byX, byY] = [box.width / fullW, box.height / fullH]
    /** A closed level is the open one made smaller, so its pieces never cross on the way. */
    const boxes = cut(list.map((p) => p.value), fullW, fullH, GAP).map((b) => (awake ? b : { left: b.left * byX, top: b.top * byY, width: b.width * byX, height: b.height * byY }))
    return list.map((p, i) => {
      const key = [...above, p.name].join("/")
      const on = p === open || (!!open && p.name === open.name)
      const spot = on ? (depth ? { left: -EDGE, top: -HEAD, width, height } : { left: 0, top: 0, width, height }) : boxes[i]
      const current = awake && !open
      const reading = current && point ? (point.name === p.name ? SHADES[0] : back(i)) : SHADES[Math.min(i, SHADES.length - 1)]
      const fill = !awake ? "transparent" : on ? (depth ? "var(--ground)" : "var(--surface)") : reading.fill
      const inner = p.parts && awake ? gather(p.parts, w, h, wide) : undefined
      const large = spot.width > 200 && spot.height > 130
      const scale = on ? 1.75 : large ? 1.375 : 1
      return (
        <div
          key={p.name}
          inert={awake && !!open && !on}
          className={`absolute overflow-clip motion-reduce:transition-none! starting:opacity-0 ${awake ? "outline-4 outline-ground" : `outline-1 ${box.width < 90 || box.height < 120 ? "outline-transparent" : "outline-current/14"}`} ${on ? "rounded-surface" : awake ? "rounded-inner" : "rounded-[5px]"}`}
          style={{
            ...spot,
            zIndex: on ? 10 : 0,
            backgroundColor: fill,
            color: awake ? (on ? (depth ? "var(--on-ground)" : "var(--ink)") : reading.text) : undefined,
            transition: `left ${GLIDE}, top ${GLIDE}, width ${GLIDE}, height ${GLIDE}, border-radius ${GLIDE}, background-color 260ms, outline-color 260ms, color 200ms, opacity 400ms ${depth ? 0 : i * 45}ms, z-index 0s ${on ? 0 : 520}ms`,
          }}
        >
          {on && trail.length === depth + 1 && (
            <span data-flip="" className="absolute top-2.5 right-2.5 transition-opacity delay-150 duration-300 motion-reduce:transition-none starting:opacity-0">
              <Button look="quiet" icon data-piece="back" aria-label={`Back to ${trail.at(-2)?.name ?? "everything"}`} onClick={goBack}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M19 12H5M11 6l-6 6 6 6" />
                </svg>
              </Button>
            </span>
          )}
          {inner && (
            <div data-flip={on ? "" : undefined} inert={!on} className="absolute" style={{ left: on ? EDGE : 0, top: on ? HEAD : 0, transition: `left ${GLIDE}, top ${GLIDE}` }}>
              {draw(inner, on ? { width: w, height: h } : spot, [...above, p.name], on)}
            </div>
          )}
          {awake && (on || boxes[i].width >= 56) && (
            <span aria-hidden="true" className="pointer-events-none absolute top-3 left-3.5 origin-top-left text-[16px] leading-5 font-medium tracking-[-0.02em] motion-reduce:transition-none!" style={{ width: (spot.width - (on ? 92 : 28)) / scale, transform: on ? `translate(8px, 5px) scale(${scale})` : `scale(${scale})`, transition: `transform ${GLIDE}` }}>
              <span className={on ? "block truncate" : "line-clamp-2 wrap-anywhere"}>{p.name}</span>
            </span>
          )}
          {awake && (
            <span aria-hidden="true" className={`pointer-events-none absolute bottom-3 left-3.5 text-[14px] leading-5 tracking-[-0.01em] whitespace-nowrap tabular-nums transition-opacity duration-150 ${on || boxes[i].height < 72 || boxes[i].width < 56 || (wide(p.name) + 28 > boxes[i].width && boxes[i].height < 92) ? "opacity-0" : ""}`}>
              {boxes[i].height < 72 ? "" : format(p.value)}
            </span>
          )}
          {current && (
            <button
              type="button"
              data-piece={key}
              aria-label={`${p.name}, ${format(p.value)}, ${share(p.value, inside?.value ?? whole)} of ${of}${p.parts ? ". Open it." : ""}`}
              onPointerMove={(e) => moved(e) && setLit(p.name)}
              onPointerLeave={(e) => e.pointerType === "mouse" && setLit(undefined)}
              onFocus={(e) => e.currentTarget.matches(":focus-visible") && setLit(p.name)}
              onBlur={() => setLit(undefined)}
              onClick={() => (p.parts ? go([...above, p.name], "back") : setLit(p.name))}
              className={`absolute inset-0 rounded-inner outline-none focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-solid focus-visible:outline-focus ${p.parts ? "cursor-pointer" : "cursor-default"}`}
            />
          )}
        </div>
      )
    })
  }

  const shown = point ?? inside
  const opens = level.some((p) => p.parts)
  const lines = (list: TreePart[], before = ""): string[][] => [...list].sort((a, b) => b.value - a.value).flatMap((p) => [[before + p.name, format(p.value), share(p.value, whole)], ...lines(p.parts ?? [], `${before}${p.name}: `)])

  return (
    <figure className="@container w-full min-w-0" onKeyDown={onKeyDown}>
      <ChartHead
        label={label}
        headline={shown ? format(shown.value) : (headline ?? format(whole))}
        reading={!!shown}
        note={point ? `${point.name}, ${share(point.value, inside?.value ?? whole)} of ${of}` : inside ? `${inside.name}, ${share(inside.value, trail.at(-2)?.value ?? whole)} of ${trail.at(-2)?.name ?? "everything"}` : (note ?? (opens ? "Press a piece to look inside." : undefined))}
        tone={tone}
      />
      <div ref={ref} className="mt-6">
        <div ref={map} className="relative overflow-clip rounded-surface" style={{ height }}>
          {width > 0 && draw(top, { width, height }, [], true)}
        </div>
      </div>
      <ChartTable label={label} head={["Part", "Size", "Share"]} rows={lines(parts)} />
    </figure>
  )
}
