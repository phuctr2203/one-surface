"use client"

import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react"
import { ChartEmpty, ChartHead, ChartTable, SHADES, back, moved, useBox } from "./chart-parts"

export type UsagePart = {
  name: string
  value: number
  /** What it is made of. The part splits into these when it opens. */
  parts?: { name: string; value: number }[]
  /** A sentence shown when it opens, such as what can be cleared. */
  detail?: string
}

type Props = {
  label: string
  /** What the plan allows. */
  limit: number
  parts: UsagePart[]
  format?: (value: number) => string
  /** When it runs out, in words: "Full around February 12 at this pace". Shown after what is left. */
  note?: string
  tone?: "good" | "bad"
  empty?: string
}

const GLIDE = "duration-520 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none"
const LINE = "flex h-12 w-full items-center justify-between gap-6 border-t border-on-ground/12 text-left text-[16px] leading-6 tracking-[-0.02em] transition-colors duration-150"

/** How much of a plan is used, as one bar. Press a part and it grows to fill the bar, then splits into what it is made of. */
export function UsageMeter({ label, limit, parts, format = (n) => n.toLocaleString("en-US"), note, tone, empty = "Nothing used yet." }: Props) {
  const { ref, width, wide } = useBox<HTMLDivElement>()
  const [picked, setOpen] = useState<string>()
  const [lit, setLit] = useState<string>()
  const list = useRef<HTMLDivElement>(null)
  const last = useRef<string>(undefined)

  const open = parts.find((p) => p.name === picked)
  useLayoutEffect(() => {
    if (last.current === picked) return
    const target = picked === undefined ? last.current : "back"
    last.current = picked
    list.current?.querySelector<HTMLElement>(`[data-row="${CSS.escape(target ?? "")}"]`)?.focus({ preventScroll: true })
  }, [picked])

  const used = parts.reduce((sum, p) => sum + p.value, 0)
  if (!used) return <ChartEmpty label={label}>{empty}</ChartEmpty>

  const left = limit - used
  const whole = Math.max(limit, used)
  const starts = parts.map((_, i) => parts.slice(0, i).reduce((sum, p) => sum + p.value, 0))
  const from = open ? starts[parts.indexOf(open)] : 0
  const seen = open ? open.value : whole
  const place = (start: number, value: number) => ({ left: `${((start - from) / seen) * 100}%`, width: `${(value / seen) * 100}%` })
  const shade = (i: number) => SHADES[Math.min(i, SHADES.length - 1)]

  const inside = open?.parts ?? []
  const point = open ? (inside.find((p) => p.name === lit) ?? open) : parts.find((p) => p.name === lit)
  const share = (value: number, of: number) => {
    const part = (value / of) * 100
    return part > 0 && part < 1 ? "less than 1%" : `${Math.round(part)}%`
  }
  const rest = `${left < 0 ? `${format(-left)} over your ${format(limit)}` : `${format(left)} left of ${format(limit)}`}${note ? `. ${note}` : ""}`
  const lines = Math.max(parts.length, ...parts.map((p) => 1 + (p.parts?.length ?? 0) + (p.detail ? 1.5 : 0)))

  const toggle = (name?: string) => {
    setOpen(name)
    setLit(undefined)
  }
  const over = (name: string) => ({ onPointerMove: (e: PointerEvent) => moved(e) && setLit(name), onPointerLeave: () => setLit(undefined) })
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== "Escape" || !open) return
    e.stopPropagation()
    toggle()
  }

  return (
    <figure className="@container w-full min-w-0" onKeyDown={onKeyDown}>
      <ChartHead label={label} headline={format(point?.value ?? used)} reading={!!point} note={!point ? rest : point === open || !open ? `${point.name}, ${share(point.value, used)} of what you use` : `${point.name}, ${share(point.value, open.value)} of ${open.name.toLowerCase()}`} tone={tone} />
      <div ref={ref} aria-hidden="true" className="relative mt-6 h-24 overflow-clip rounded-surface text-[14px] leading-5 font-medium tracking-[-0.01em]">
        {left > 0 && (
          <div className={`absolute inset-y-0 bg-quiet transition-[left,width] ${GLIDE}`} style={place(used, left)}>
            <span className={`absolute bottom-3.5 left-4 whitespace-nowrap text-on-ground-muted transition-opacity duration-150 ${!open && wide(`${format(left)} left`, 14) + 32 < (left / whole) * width ? "" : "opacity-0"}`}>{format(left)} left</span>
          </div>
        )}
        {parts.map((p, i) => {
          const own = !open && lit ? (lit === p.name ? SHADES[0] : back(i)) : shade(i)
          const isOpen = p === open
          let start = 0
          return (
            <div
              key={p.name}
              {...(open ? {} : over(p.name))}
              onClick={() => toggle(isOpen ? undefined : p.name)}
              className={`absolute inset-y-0 min-w-1 cursor-pointer transition-[left,width] ${GLIDE}`}
              style={place(starts[i], p.value)}
            >
              <div className={`absolute inset-y-0 left-0 origin-left transition-[right,scale,background-color] ${GLIDE} starting:scale-x-0 ${isOpen ? "right-0" : "right-[3px]"}`} style={{ backgroundColor: own.fill, color: own.text, transitionDelay: open || lit ? undefined : `0ms, ${i * 60}ms, 0ms` }}>
                <span className={`absolute bottom-3.5 left-4 whitespace-nowrap transition-opacity duration-150 ${!open && wide(p.name, 14) + 32 < (p.value / whole) * width ? "delay-150" : "opacity-0"}`}>{p.name}</span>
                {(p.parts ?? []).map((s, n) => {
                  const tint = isOpen && inside.some((q) => q.name === lit) ? (lit === s.name ? SHADES[0] : back(n)) : shade(n)
                  const style = { left: `${(start / p.value) * 100}%`, width: `${(s.value / p.value) * 100}%`, backgroundColor: isOpen ? tint.fill : own.fill, color: tint.text }
                  start += s.value
                  const fits = Math.max(wide(s.name, 14), wide(format(s.value), 14)) + 32 < (s.value / p.value) * width
                  return (
                    <span key={s.name} {...(isOpen ? over(s.name) : {})} style={style} className={`absolute inset-y-0 transition-[background-color,opacity] duration-200 motion-reduce:transition-none ${isOpen ? "" : "opacity-0"}`}>
                      {n > 0 && <span className={`absolute inset-y-0 -left-[3px] w-[3px] origin-top bg-ground transition-[scale] ${GLIDE} ${isOpen ? "delay-150" : "scale-y-0"}`} />}
                      {isOpen && fits && (
                        <span className="absolute bottom-3.5 left-4 whitespace-nowrap transition-opacity delay-200 duration-200 starting:opacity-0">
                          {s.name}
                          <span className="block font-normal tabular-nums">{format(s.value)}</span>
                        </span>
                      )}
                    </span>
                  )
                })}
              </div>
            </div>
          )
        })}
        {left < 0 && <div className={`pointer-events-none absolute inset-y-0 min-w-1 border-l-3 border-ground bg-on-ground-alert transition-[left,width,opacity] ${GLIDE} ${open ? "opacity-0" : ""}`} style={place(limit, -left)} />}
      </div>
      <div ref={list} className="mt-5" style={{ minHeight: lines * 48 }}>
        <div key={open?.name ?? ""} className="transition-opacity duration-300 motion-reduce:transition-none starting:opacity-0">
          {open ? (
            <>
              <button type="button" data-row="back" onClick={() => toggle()} className={`${LINE} cursor-pointer justify-start! gap-2.5! font-medium outline-none focus-visible:rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-solid focus-visible:outline-focus`}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden="true">
                  <path d="M19 12H5M11 6l-6 6 6 6" />
                </svg>
                Back to all
              </button>
              {inside.map((s) => (
                <p key={s.name} {...over(s.name)} className={`${LINE} ${lit === s.name ? "" : "text-on-ground-muted"}`}>
                  <span className="min-w-0 truncate">{s.name}</span>
                  <span className="tabular-nums">{format(s.value)}</span>
                </p>
              ))}
              {open.detail && <p className="border-t border-on-ground/12 pt-3 text-[16px] leading-6 tracking-[-0.015em] text-pretty text-on-ground-muted">{open.detail}</p>}
            </>
          ) : (
            parts.map((p) => (
              <button
                key={p.name}
                type="button"
                data-row={p.name}
                {...over(p.name)}
                onFocus={(e) => e.currentTarget.matches(":focus-visible") && setLit(p.name)}
                onBlur={() => setLit(undefined)}
                onClick={() => toggle(p.name)}
                className={`${LINE} cursor-pointer outline-none hover:text-on-ground focus-visible:rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-solid focus-visible:outline-focus ${lit === p.name ? "" : "text-on-ground-muted"}`}
              >
                <span className="min-w-0 truncate">{p.name}</span>
                <span className="tabular-nums">{format(p.value)}</span>
              </button>
            ))
          )}
        </div>
      </div>
      <ChartTable label={label} head={["Part", "Used"]} rows={[...parts.flatMap((p) => [[p.name, format(p.value)], ...(p.parts ?? []).map((s) => [`${p.name}: ${s.name}`, format(s.value)])]), ["Left", format(left)]]} />
    </figure>
  )
}
