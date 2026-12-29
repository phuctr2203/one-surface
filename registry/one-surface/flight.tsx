"use client"

import { Component, createRef, type ReactNode } from "react"
import { isStill, spring } from "./motion"

const DURATION = 520

/** One letter or word, and where it sits on the screen. */
export type Glyph = { text: string; left: number; top: number; width: number; height: number; color: string }

/** Finds every letter or word inside, as the browser placed it. */
export function measure(el: Element, by: "letter" | "word"): Glyph[] {
  const found: Glyph[] = []
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  const range = document.createRange()
  for (let node = walk.nextNode() as Text | null; node; node = walk.nextNode() as Text | null) {
    const { color } = getComputedStyle(node.parentElement!)
    for (const m of node.data.matchAll(by === "word" ? /\S+/g : /\S\p{M}*/gu)) {
      range.setStart(node, m.index)
      range.setEnd(node, m.index + m[0].length)
      const { left, top, width, height } = range.getBoundingClientRect()
      found.push({ text: m[0], left, top, width, height, color })
    }
  }
  return found
}

/** For each new letter, the old one it comes from. Whole pieces move together, and single letters never cross. */
function pairUp(from: Glyph[], to: Glyph[], loose: boolean) {
  const source: (number | undefined)[] = to.map(() => undefined)
  const used = new Set<number>()
  const inOrder = (i: number, j: number) => source.every((s, k) => s === undefined || s < i === k < j)
  for (;;) {
    let best = { size: 0, i: 0, j: 0 }
    for (let i = 0; i < from.length; i++)
      for (let j = 0; j < to.length; j++) {
        let size = 0
        while (from[i + size] && to[j + size] && from[i + size].text === to[j + size].text && !used.has(i + size) && source[j + size] === undefined) size++
        const better = size > best.size || (size === best.size && Math.abs(i - j) < Math.abs(best.i - best.j))
        if (size && better && (size > 1 || loose || inOrder(i, j))) best = { size, i, j }
      }
    if (!best.size) return source
    for (let n = 0; n < best.size; n++) {
      source[best.j + n] = best.i + n
      used.add(best.i + n)
    }
  }
}

type Props = {
  /** Letters or words fly when this changes. */
  when: unknown
  by: "letter" | "word"
  /** Keeps to one line and lets the width follow. Leave out for text that wraps. */
  fit?: boolean
  /** New words come up from below, and old ones leave upwards. */
  roll?: boolean
  className?: string
  children: ReactNode
}

type Before = { glyphs: Glyph[]; left: number; top: number; width: number } | null

/** Text whose letters or words travel from where they were to where they are now. The real text stays in the page the whole time. */
export class Flight extends Component<Props> {
  private root = createRef<HTMLSpanElement>()
  private real = createRef<HTMLSpanElement>()
  private layer?: HTMLElement
  private running: Animation[] = []

  componentWillUnmount() {
    this.land()
  }

  getSnapshotBeforeUpdate(prev: Props): Before {
    if (prev.when === this.props.when || isStill()) return null
    const { left, top, width } = this.root.current!.getBoundingClientRect()
    return { glyphs: this.layer ? this.midway() : measure(this.real.current!, this.props.by), left, top, width }
  }

  componentDidUpdate(_: Props, __: unknown, before: Before) {
    if (!before) return
    this.land()
    this.take(before)
  }

  private midway(): Glyph[] {
    return [...this.layer!.querySelectorAll<HTMLElement>("[data-stays]")].map((el) => {
      const { left, top, width, height } = el.getBoundingClientRect()
      return { text: el.textContent!, left, top, width, height, color: getComputedStyle(el).color }
    })
  }

  private land = () => {
    for (const a of this.running) a.cancel()
    this.running = []
    this.layer?.remove()
    this.layer = undefined
    if (this.real.current) this.real.current.style.opacity = ""
  }

  private take(before: NonNullable<Before>) {
    const { by, fit, roll } = this.props
    const root = this.root.current!
    const box = root.getBoundingClientRect()
    const now = measure(this.real.current!, by)
    if (!now.length && !before.glyphs.length) return
    const source = pairUp(before.glyphs, now, by === "word")
    const [fromX, fromY] = fit ? [box.left - before.left, box.top - before.top] : [0, 0]
    const timing = { duration: DURATION, easing: spring(), fill: "backwards" as const }

    const layer = document.createElement("span")
    layer.ariaHidden = "true"
    layer.style.cssText = "position:absolute;inset:0;pointer-events:none"
    const letter = (g: Glyph, x: number, y: number) => {
      const el = document.createElement("span")
      el.textContent = g.text
      el.style.cssText = `position:absolute;white-space:pre;transform-origin:0 0;left:${g.left + x - box.left}px;top:${g.top + y - box.top}px;line-height:${g.height}px;color:${g.color}`
      layer.append(el)
      return el
    }

    const height = (now[0] ?? before.glyphs[0]).height
    const step = height * (roll ? 0.8 : 0.35)
    before.glyphs.forEach((g, i) => {
      if (source.includes(i)) return
      const el = letter(g, fromX, fromY)
      const scale = `scale(${g.height / height})`
      this.running.push(el.animate([{ transform: `translateY(0px) ${scale}`, opacity: 1 }, { transform: `translateY(${-step}px) ${scale}`, opacity: 0 }], { duration: roll ? 180 : 150, easing: "ease-out", fill: "both" }))
    })
    let fresh = 0
    now.forEach((g, j) => {
      const el = letter(g, 0, 0)
      el.dataset.stays = ""
      const from = source[j] === undefined ? undefined : before.glyphs[source[j]]
      if (from) {
        const start = `translate(${from.left + fromX - g.left}px, ${from.top + fromY - g.top}px) scale(${from.height / g.height})`
        this.running.push(el.animate([{ transform: start, color: from.color }, { transform: "none", color: g.color }], timing))
      } else
        this.running.push(el.animate([{ transform: `translateY(${step}px)`, opacity: 0 }, { transform: "none", opacity: 1 }], { ...timing, duration: 380, delay: 130 + 22 * fresh++, easing: "cubic-bezier(.22,1,.36,1)" }))
    })
    root.append(layer)
    this.layer = layer
    this.real.current!.style.opacity = "0"

    const clock = root.animate(fit ? [{ width: `${before.width}px` }, { width: `${box.width}px` }] : [], { ...timing, duration: Math.max(DURATION, 510 + 22 * fresh) })
    clock.onfinish = this.land
    this.running.push(clock)
  }

  render() {
    const { fit, className = "", children } = this.props
    return (
      <span ref={this.root} className={`relative ${fit ? "inline-block whitespace-nowrap" : "block"} ${className}`}>
        <span ref={this.real}>{children}</span>
      </span>
    )
  }
}
