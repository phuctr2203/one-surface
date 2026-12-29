"use client"

import { useId, useSyncExternalStore } from "react"
import { flushSync } from "react-dom"
import { HintButton } from "./hint"
import { isStill } from "./motion"

/* Put this in the head of index.html, so the page never starts in the wrong theme:
   <script>document.documentElement.dataset.theme = localStorage.getItem("theme") === "light" ? "light" : "dark"</script> */

export type Theme = "dark" | "light"

const now = (): Theme => (document.documentElement.dataset.theme === "light" ? "light" : "dark")
const watch = (f: () => void) => {
  addEventListener("theme", f)
  return () => removeEventListener("theme", f)
}

export const useTheme = () => useSyncExternalStore<Theme>(watch, now, () => "dark")

/** Changes the theme and remembers it. The new one grows out of the element you give it. */
export async function switchTheme(from?: Element) {
  const to = now() === "dark" ? "light" : "dark"
  const change = () => {
    document.documentElement.dataset.theme = to
    localStorage.setItem("theme", to)
    flushSync(() => dispatchEvent(new Event("theme")))
  }
  if (isStill() || !document.startViewTransition) return change()

  const box = from?.getBoundingClientRect() ?? new DOMRect(innerWidth, 0)
  const x = box.left + box.width / 2
  const y = box.top + box.height / 2
  const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
  await document.startViewTransition(change).ready
  const root = document.documentElement
  const still = { opacity: 1, mixBlendMode: "normal" }
  root.animate([still, still], { duration: 650, pseudoElement: "::view-transition-old(root)" })
  root.animate(
    [
      { ...still, clipPath: `circle(${box.width / 2}px at ${x}px ${y}px)` },
      { ...still, clipPath: `circle(${far}px at ${x}px ${y}px)` },
    ],
    { duration: 650, easing: "cubic-bezier(.65,0,.35,1)", pseudoElement: "::view-transition-new(root)" },
  )
}

/** One button for dark and light. It grows until it is the page. */
export function ThemeSwitch({ align }: { align?: "start" | "end" }) {
  const theme = useTheme()
  const id = useId()
  const sun = theme === "dark"
  const move = "transition-all duration-500 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none"
  return (
    <HintButton align={align} label={sun ? "Light" : "Dark"} onClick={(e) => switchTheme(e.currentTarget)}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" aria-hidden="true">
        <mask id={id}>
          <rect width="24" height="24" fill="white" />
          <circle cx="17" cy="7.5" r="7" fill="black" className={move} style={{ transform: sun ? "translate(12px,-10px)" : "none" }} />
        </mask>
        <circle cx="12" cy="12" r="9.5" fill="currentColor" stroke="none" mask={`url(#${id})`} className={`origin-center ${move}`} style={{ scale: sun ? 0.52 : 1 }} />
        <path d="M12 1.5v2M12 20.5v2M1.5 12h2M20.5 12h2M4.6 4.6L6 6M18 18l1.4 1.4M4.6 19.4L6 18M18 6l1.4-1.4" className={`origin-center ${move} ${sun ? "" : "scale-50 -rotate-45 opacity-0"}`} />
      </svg>
    </HintButton>
  )
}
