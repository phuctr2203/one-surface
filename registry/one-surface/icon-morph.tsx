"use client"

import { useLayoutEffect, useRef } from "react"
import { isStill, SPRING } from "./motion"

const DURATION = 460
const POINTS = 25

const BODY = "M4 9.5h3.5L12 5.5v13l-4.5-4H4z"
const icons = {
  menu: ["M4 7h16", "M4 17h16", "M4 12h16"],
  close: ["M6 6l12 12", "M6 18L18 6"],
  search: ["M4 10.5a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0-13 0", "M15.3 15.3L20 20"],
  plus: ["M12 19V5", "M5 12h14"],
  minus: ["M5 12h14"],
  check: ["M5 12.5l4.5 4.5L19 7.5"],
  arrow: ["M13 18l6-6-6-6", "M5 12h14"],
  play: ["M8 5v14", "M8 5l11 7-11 7"],
  pause: ["M8 5v14", "M16 5v14"],
  sound: [BODY, "M15.5 9.3a4 4 0 0 1 0 5.4", "M18.2 6.8a7.6 7.6 0 0 1 0 10.4"],
  muted: [BODY, "M16 9.5l5 5", "M16 14.5l5-5"],
}

type Point = [number, number]
/** A stroke as its middle, the way it faces, and its shape seen from there. */
type Pose = { x: number; y: number; turn: number; shape: Point[] }

const curve = SPRING.slice(7, -1).split(",").map(Number)
const eased = (t: number) => {
  const at = t * (curve.length - 1)
  const i = Math.min(Math.floor(at), curve.length - 2)
  return curve[i] + (curve[i + 1] - curve[i]) * (at - i)
}

function trace(d: string): Point[] {
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path")
  path.setAttribute("d", d)
  const length = path.getTotalLength()
  return Array.from({ length: POINTS }, (_, i) => {
    const { x, y } = path.getPointAtLength((length * i) / (POINTS - 1))
    return [x, y]
  })
}

function pose(points: Point[]): Pose {
  const x = points.reduce((n, p) => n + p[0], 0) / POINTS
  const y = points.reduce((n, p) => n + p[1], 0) / POINTS
  const [a, b] = [points[0], points[POINTS - 1]]
  const turn = Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.01 ? 0 : Math.atan2(b[1] - a[1], b[0] - a[0])
  return { x, y, turn, shape: spin(points.map(([px, py]) => [px - x, py - y]), -turn) }
}

const spin = (points: Point[], by: number) => points.map(([x, y]): Point => [x * Math.cos(by) - y * Math.sin(by), x * Math.sin(by) + y * Math.cos(by)])

function between(a: Pose, b: Pose, t: number): Point[] {
  const mix = (m: number, n: number) => m + (n - m) * t
  const turn = Math.atan2(Math.sin(b.turn - a.turn), Math.cos(b.turn - a.turn))
  const shape = a.shape.map((p, i): Point => [mix(p[0], b.shape[i][0]), mix(p[1], b.shape[i][1])])
  return spin(shape, a.turn + turn * t).map(([x, y]) => [x + mix(a.x, b.x), y + mix(a.y, b.y)])
}

type Props = {
  /** A name from the list, or your own drawing on a 24 by 24 grid, one path for each stroke. */
  icon: keyof typeof icons | string[]
  size?: number
  className?: string
}

/** One line icon that turns into another. Every stroke moves and turns to its place in the next one. */
export function IconMorph({ icon, size = 20, className = "" }: Props) {
  const strokes = typeof icon === "string" ? icons[icon] : icon
  const shape = strokes.join("|")
  const svg = useRef<SVGSVGElement>(null)
  const now = useRef<Point[][]>(undefined)

  useLayoutEffect(() => {
    const paths = [...svg.current!.querySelectorAll("path")]
    const drawn = shape.split("|")
    const rest = () => paths.forEach((p, i) => p.setAttribute("d", drawn[i] ?? ""))
    const to = paths.map((_, i) => trace(drawn[i] ?? drawn[drawn.length - 1]))
    const from = now.current
    now.current = to
    if (!from || isStill()) return rest()

    const moves = paths.map((_, i) => [pose(from[i] ?? from[from.length - 1]), pose(to[i])])
    const start = performance.now()
    let frame = 0
    const step = (time: number) => {
      const t = Math.min(1, Math.max(0, time - start) / DURATION)
      if (t === 1) {
        now.current = to
        return rest()
      }
      now.current = moves.map(([a, b]) => between(a, b, eased(t)))
      now.current.forEach((points, i) => paths[i].setAttribute("d", `M${points.map((p) => p.map((n) => n.toFixed(2)).join(" ")).join("L")}`))
      frame = requestAnimationFrame(step)
    }
    step(start)
    return () => cancelAnimationFrame(frame)
  }, [shape])

  return (
    <svg ref={svg} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" className={`block shrink-0 ${className}`} aria-hidden="true">
      {Array.from({ length: Math.max(4, strokes.length) }, (_, i) => (
        <path key={i} d={strokes[i] ?? ""} />
      ))}
    </svg>
  )
}
