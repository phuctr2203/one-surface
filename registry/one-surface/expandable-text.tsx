"use client"

import { useLayoutEffect, useRef, useState } from "react"
import { isStill } from "./motion"

type Props = {
  /** The whole text. Line breaks are kept. */
  children: string
  /** How many lines to show at first. */
  lines?: number
  more?: string
  less?: string
  /** Text size and width, such as "text-[20px] leading-7". */
  className?: string
}

type Measured = { starts: number[]; cut: number; height: number }

/** A long text that opens in place. Its last lines step back one by one, and "more" sits right after the last word. */
export function ExpandableText({ children: text, lines = 4, more = "more", less = "less", className = "text-[16px] leading-6 tracking-[-0.015em]" }: Props) {
  const [found, setFound] = useState<Measured>()
  const [open, setOpen] = useState(false)
  const [closing, setClosing] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const probe = useRef<HTMLParagraphElement>(null)
  const height = useRef<number>(undefined)

  useLayoutEffect(() => {
    const el = probe.current!
    const measure = () => {
      const node = el.firstChild!
      const range = document.createRange()
      const area = el.getBoundingClientRect()
      const words = [...text.matchAll(/\S+/g)].map((m) => {
        range.setStart(node, m.index)
        range.setEnd(node, m.index + m[0].length)
        const r = range.getBoundingClientRect()
        return { start: m.index, end: m.index + m[0].length, top: r.top - area.top, right: r.right - area.left }
      })
      const firsts = words.filter((w, i) => !i || w.top > words[i - 1].top + 2)
      if (firsts.length <= lines + 1) return setFound(undefined)
      const room = area.width - (el.lastElementChild as HTMLElement).getBoundingClientRect().width
      const at = firsts[lines - 1].top
      const last = words.filter((w, i) => Math.abs(w.top - at) < 2 && (w.right <= room || words[i] === firsts[lines - 1])).at(-1)!
      setFound({ starts: firsts.map((w) => w.start), cut: last.end, height: (el.offsetHeight / Math.round(el.offsetHeight / parseFloat(getComputedStyle(el).lineHeight))) * Math.round(firsts[lines].top / parseFloat(getComputedStyle(el).lineHeight)) })
    }
    measure()
    let width = el.offsetWidth
    const watch = new ResizeObserver(() => {
      if (el.offsetWidth === width) return
      width = el.offsetWidth
      measure()
    })
    watch.observe(el)
    let here = true
    document.fonts.ready.then(() => here && measure())
    return () => {
      here = false
      watch.disconnect()
    }
  }, [text, lines, className])

  useLayoutEffect(() => {
    const from = height.current
    height.current = undefined
    if (from === undefined || isStill()) return
    const el = box.current!
    const move = el.animate([{ height: `${from}px`, overflow: "clip" }, { height: `${el.offsetHeight}px`, overflow: "clip" }], { duration: 480, easing: "cubic-bezier(.22,1,.36,1)" })
    return () => move.cancel()
  }, [open])

  const turn = () => {
    const el = box.current!
    if (!open) {
      height.current = el.offsetHeight
      return setOpen(true)
    }
    const end = () => {
      setClosing(false)
      setOpen(false)
    }
    if (isStill()) return end()
    setClosing(true)
    el.animate([{ height: `${el.offsetHeight}px` }, { height: `${found!.height}px` }], { duration: 380, easing: "cubic-bezier(.22,1,.36,1)" }).onfinish = end
  }

  const tones = ["text-current/65", "text-current/80"]
  const shown = !found ? [] : open ? found.starts : found.starts.slice(0, lines)
  const lit = open && !closing
  return (
    <div className={`relative w-full min-w-0 ${className}`}>
      <p ref={probe} aria-hidden="true" className="pointer-events-none invisible absolute inset-x-0 top-0 overflow-clip whitespace-pre-line wrap-anywhere">
        {text}
        <span className="absolute pl-[.5em] font-medium whitespace-nowrap">{more}</span>
      </p>
      <div ref={box} className={closing ? "overflow-clip" : ""}>
        <p className="whitespace-pre-line wrap-anywhere">
          {!found
            ? text
            : shown.map((start, i) => {
                const back = lines - 1 - i
                const last = i === shown.length - 1
                return (
                  <span
                    key={i}
                    className={`transition-[color,opacity] duration-400 motion-reduce:transition-none ${lit ? "starting:text-current/0" : back < 0 ? "opacity-0" : (tones[back] ?? "")}`}
                    style={{ transitionDelay: lit ? `${Math.max(0, i - lines + 2) * 45}ms` : undefined }}
                  >
                    {last ? text.slice(start, open ? undefined : found.cut).trimEnd() : text.slice(start, shown[i + 1])}
                  </span>
                )
              })}
          {found && (
            <>
              {" "}
              <button
                type="button"
                data-inline=""
                aria-expanded={open}
                onClick={turn}
                className="relative cursor-pointer rounded-sm font-medium whitespace-nowrap underline decoration-current/30 underline-offset-4 transition-colors duration-150 outline-none after:absolute after:-inset-x-2.5 after:-inset-y-3 hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus motion-reduce:transition-none"
              >
                {open ? less : more}
              </button>
            </>
          )}
        </p>
      </div>
    </div>
  )
}
