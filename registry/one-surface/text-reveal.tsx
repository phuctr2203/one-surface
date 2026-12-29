"use client"

import { useLayoutEffect, useRef } from "react"
import { measure, type Glyph } from "./flight"
import { isStill } from "./motion"

const EACH = 110

type Props = {
  children: string
  as?: "h1" | "h2" | "h3" | "p"
  className?: string
}

/** Text that appears once, when it comes into view. A thin line is drawn under each row of words, and the words rise from behind it. */
export function TextReveal({ children, as: Tag = "p", className = "" }: Props) {
  const real = useRef<HTMLSpanElement>(null)

  useLayoutEffect(() => {
    const text = real.current!
    if (isStill()) return
    const root = text.parentElement!
    let layer: HTMLElement | undefined
    text.style.opacity = "0"

    const land = () => {
      layer?.remove()
      text.style.opacity = ""
      resize.disconnect()
    }

    const play = () => {
      const rows: Glyph[][] = []
      for (const word of measure(text, "word")) {
        const row = rows.at(-1)
        if (row && Math.abs(row[0].top - word.top) < word.height / 2) row.push(word)
        else rows.push([word])
      }
      if (!rows.length) return land()
      const box = root.getBoundingClientRect()
      const { font, fontSize } = getComputedStyle(text)
      const pen = document.createElement("canvas").getContext("2d")!
      pen.font = font
      const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = pen.measureText("x")
      const height = rows[0][0].height
      const base = Math.round((height * up) / (up + down) + parseFloat(fontSize) * 0.02)

      layer = document.createElement("span")
      layer.ariaHidden = "true"
      layer.style.cssText = "position:absolute;inset:0;pointer-events:none"
      rows.forEach((row, i) => {
        const end = row.at(-1)!
        const width = end.left + end.width - row[0].left
        const line = document.createElement("span")
        line.style.cssText = `position:absolute;white-space:pre;left:${row[0].left - box.left}px;top:${row[0].top - box.top}px;width:${width}px;height:${height}px;line-height:${height}px`
        const words = document.createElement("span")
        words.style.cssText = "position:absolute;left:0;top:0"
        words.textContent = row.map((w) => w.text).join(" ")
        const door = document.createElement("span")
        door.style.cssText = "position:absolute;inset:0"
        door.append(words)
        const rule = document.createElement("span")
        rule.style.cssText = `position:absolute;left:0;right:0;top:${base}px;height:max(1px,.018em);border-radius:9px;background:currentColor;opacity:.45`
        line.append(door, rule)
        layer!.append(line)

        const delay = i * EACH
        const slow = "cubic-bezier(.22,1,.36,1)"
        const shut = `inset(-10% -10% ${height - base}px -10%)`
        words.animate([{ transform: `translateY(${base}px)` }, { transform: "none" }], { duration: 760, delay: delay + 160, easing: slow, fill: "backwards" })
        door.animate([{ clipPath: shut }, { clipPath: shut, offset: 0.55 }, { clipPath: "inset(-10%)" }], { duration: 760, delay: delay + 160, fill: "backwards" })
        const drawn = rule.animate([{ transform: "scaleX(0)", transformOrigin: "0 0", easing: slow }, { transform: "scaleX(1)", transformOrigin: "0 0", offset: 0.5 }, { transform: "scaleX(1)", transformOrigin: "100% 0", offset: 0.501, easing: "cubic-bezier(.6,0,.2,1)" }, { transform: "scaleX(0)", transformOrigin: "100% 0" }], { duration: 1100, delay, fill: "both" })
        if (i === rows.length - 1) drawn.onfinish = land
      })
      root.append(layer)
      const { width } = box
      resize.observe(root)
      watch.disconnect()
      startWidth = width
    }

    let startWidth = 0
    const resize = new ResizeObserver(() => {
      if (Math.abs(root.getBoundingClientRect().width - startWidth) > 1) land()
    })
    const watch = new IntersectionObserver(([e]) => e.isIntersecting && (e.intersectionRatio > 0.35 || e.intersectionRect.height > innerHeight * 0.3) && document.fonts.ready.then(() => !layer && text.isConnected && play()), {
      threshold: [0.1, 0.36, 0.7],
    })
    watch.observe(root)
    return () => {
      watch.disconnect()
      land()
    }
  }, [children])

  return (
    <Tag className={`relative ${className}`}>
      <span ref={real}>{children}</span>
    </Tag>
  )
}
