"use client"

import { useLayoutEffect, useRef, type PointerEvent } from "react"
import { isStill } from "./motion"

/** How high a letter can rise and how wide the lift is, both in letter heights. */
const LIFT = 0.3
const REACH = 0.62
/** Pull towards the pointer, pull between neighbours, and how soon it calms down. */
const PULL = 150
const TENSION = 520
const CALM = 7.5

type Letter = { el: HTMLElement; x: number; y: number; left?: number; right?: number }

/** A big heading that hangs together like cloth. Letters rise under the pointer, pull their neighbours along, and settle. */
export function WaveText({ children }: { children: string }) {
  const root = useRef<HTMLSpanElement>(null)
  const letters = useRef<Letter[]>([])
  const state = useRef({ size: 0, at: null as { x: number; y: number } | null, y: [] as number[], speed: [] as number[], frame: 0, last: 0 })

  /* Letters in boxes of their own lose their kerning, so it is measured once and given back. */
  useLayoutEffect(() => {
    let gone = false
    document.fonts.ready.then(() => {
      if (gone) return
      const { font } = getComputedStyle(root.current!)
      const pen = document.createElement("canvas").getContext("2d")!
      pen.font = font.replace(/[\d.]+px/, "100px")
      const wide = (s: string) => pen.measureText(s).width
      for (const word of root.current!.querySelectorAll("[data-word]")) {
        const [...all] = word.children as Iterable<HTMLElement> & HTMLCollectionOf<HTMLElement>
        all.forEach((el, i) => {
          if (i) el.style.marginLeft = `${((wide(all[i - 1].textContent! + el.textContent!) - wide(all[i - 1].textContent!) - wide(el.textContent!)) / 100).toFixed(4)}em`
        })
      }
    })
    return () => {
      gone = true
    }
  }, [children])

  useLayoutEffect(() => {
    const s = state.current
    return () => {
      cancelAnimationFrame(s.frame)
      s.frame = 0
    }
  }, [])

  const learn = () => {
    const s = state.current
    const box = root.current!.getBoundingClientRect()
    s.size = parseFloat(getComputedStyle(root.current!).fontSize)
    const found = [...root.current!.querySelectorAll<HTMLElement>("[data-letter]")].map((el) => ({ el, x: el.offsetLeft + el.offsetWidth / 2 + box.left, y: el.offsetTop + el.offsetHeight / 2 + box.top }))
    const rows = found.map((a) => a.y)
    letters.current = found.map((l, i) => ({ ...l, left: rows[i - 1] === l.y ? i - 1 : undefined, right: rows[i + 1] === l.y ? i + 1 : undefined }))
    if (s.y.length !== found.length) {
      s.y = found.map(() => 0)
      s.speed = found.map(() => 0)
    }
  }

  const step = (time: number) => {
    const s = state.current
    const all = letters.current
    const dt = Math.min(0.032, (time - s.last) / 1000) / 4
    s.last = time
    let busy = 0
    for (let n = 0; n < 4; n++) {
      const before = [...s.y]
      all.forEach((l, i) => {
        let want = 0
        if (s.at) {
          const dx = (l.x - s.at.x) / (s.size * REACH)
          const dy = (l.y - s.at.y) / (s.size * 0.75)
          want = -LIFT * Math.exp(-dx * dx) * Math.exp(-dy * dy * dy * dy)
        }
        const slack = before[l.left ?? i] + before[l.right ?? i] - 2 * before[i]
        s.speed[i] += (PULL * (want - before[i]) + TENSION * slack - CALM * s.speed[i]) * dt
        s.y[i] = before[i] + s.speed[i] * dt
      })
    }
    all.forEach((l, i) => {
      const slope = Math.atan2((s.y[l.right ?? i] - s.y[l.left ?? i]) * s.size, all[l.right ?? i].x - all[l.left ?? i].x || 1)
      l.el.style.transform = `translateY(${s.y[i].toFixed(4)}em) rotate(${(slope * 0.7).toFixed(4)}rad)`
      busy = Math.max(busy, Math.abs(s.y[i]), Math.abs(s.speed[i]))
    })
    if (s.at || busy > 0.002) s.frame = requestAnimationFrame(step)
    else {
      s.frame = 0
      for (const l of all) l.el.style.transform = ""
    }
  }

  const move = (e: PointerEvent) => {
    const s = state.current
    if (isStill()) return
    if (!s.at) learn()
    s.at = { x: e.clientX, y: e.clientY }
    if (s.frame) return
    s.last = performance.now()
    s.frame = requestAnimationFrame(step)
  }
  const leave = () => {
    state.current.at = null
  }

  return (
    <span ref={root} onPointerDown={move} onPointerMove={move} onPointerLeave={leave} onPointerCancel={leave} className="relative inline-block cursor-default">
      <span className="sr-only">{children}</span>
      <span aria-hidden="true">
        {children.split(" ").map((word, i) => (
          <span key={i}>
            {i > 0 && " "}
            <span data-word="" className="inline-block whitespace-nowrap">
              {[...word.normalize("NFC")].map((c, n) => (
                <span key={n} data-letter="" className="inline-block">
                  {c}
                </span>
              ))}
            </span>
          </span>
        ))}
      </span>
    </span>
  )
}
