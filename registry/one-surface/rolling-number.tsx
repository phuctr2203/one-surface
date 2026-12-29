"use client"

import { useState } from "react"

const DIGITS = [..."0123456789"]

type Part = { key: string; at: number; char: string; digit?: boolean }

/** Gives every letter a place of its own. Digits count outwards from the decimal point, so the ones stay the ones. */
function read(text: string): Part[] {
  return text.split(/(\d+(?:[.,'’\u00a0\u202f]\d+)*)/).flatMap((run, n): Part[] => {
    const base = n * 1000
    if (n % 2 === 0) return [...run].map((char, i) => ({ key: `${n}:${i}${char}`, at: base + i, char }))
    const tail = /([.,])(\d+)$/.exec(run)
    const before = run.slice(0, tail?.index)
    const point = tail && (tail[2].length !== 3 || before === "0" || (/\D/.test(before) && !before.includes(tail[1])))
    const whole = point ? before : run
    let place = whole.replace(/\D/g, "").length
    const parts = [...whole].map((char): Part => {
      if (/\d/.test(char)) return { key: `${n}:${--place}`, at: base + 500 - 2 * place, char, digit: true }
      return { key: `${n}:${place}${char}`, at: base + 501 - 2 * place, char }
    })
    if (point) [...tail[0]].forEach((char, i) => parts.push({ key: `${n}:.${i}`, at: base + 501 + i, char, digit: i > 0 }))
    return parts
  })
}

type Props = {
  /** The number as it should read: "$1,080", "38.5K", "4 of 12", "0:59". */
  children: string
  /** Moves faster. Use it while someone is dragging or pointing. */
  quick?: boolean
  className?: string
}

/** Rolls each digit to its new value. A new digit opens on the left and pushes the rest along. Size it with a text class. */
export function RollingNumber({ children, quick, className = "" }: Props) {
  const now = read(children)
  const [held, setHeld] = useState({ text: children, parts: now, moved: false })
  const here = new Set(now.map((p) => p.key))

  if (held.text !== children) {
    const before = new Set(read(held.text).map((p) => p.key))
    const leaving = held.parts.filter((p) => !here.has(p.key) && (p.digit || before.has(p.key)))
    setHeld({ text: children, parts: [...now, ...leaving].sort((a, b) => a.at - b.at), moved: true })
  }

  const digits = held.parts.filter((p) => p.digit)
  return (
    <span role="img" aria-label={children} className={`inline-flex h-[1em] shrink-0 overflow-clip pr-[.08em] leading-none font-medium tracking-[-0.06em] whitespace-pre tabular-nums ${className}`}>
      {held.parts.map((p) => (
        <span
          key={p.key}
          aria-hidden="true"
          className={`grid h-[1em] shrink-0 transition-[grid-template-columns,opacity] ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none ${quick ? "duration-200" : "duration-500"} ${here.has(p.key) ? "grid-cols-[1fr]" : "grid-cols-[0fr] opacity-0"} ${held.moved ? "starting:grid-cols-[0fr] starting:opacity-0" : ""}`}
        >
          <span className="block h-[1em] min-w-0 [clip-path:inset(0_-.1em)]">
            {p.digit ? (
              <span
                className={`block transition-transform ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none ${quick ? "duration-200" : "duration-900"}`}
                style={{ transform: `translateY(${-10 * Number(p.char)}%)`, transitionDelay: quick ? undefined : `${(digits.length - digits.indexOf(p)) * 30}ms` }}
              >
                {DIGITS.map((d) => (
                  <span key={d} className="block h-[1em]">
                    {d}
                  </span>
                ))}
              </span>
            ) : (
              p.char
            )}
          </span>
        </span>
      ))}
    </span>
  )
}
