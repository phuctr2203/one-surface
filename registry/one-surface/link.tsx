"use client"

import { createContext, useContext, useEffect, useRef, type AnchorHTMLAttributes } from "react"

/** Give your router's function once, near the top of the app: <Navigate value={router.push}>. Without it, links load pages as usual. */
export const Navigate = createContext<((href: string) => void) | undefined>(undefined)

/** Give your router's other function next to it: <Prepare value={router.prefetch}>. A link then fetches its page as soon as someone is about to go there. Without it, nothing is fetched early. */
export const Prepare = createContext<((href: string) => void) | undefined>(undefined)

/** One of your own pages, opened in this tab. */
const isOurs = (href: string, target?: string) => !target && !/^([a-z]+:|\/\/)/i.test(href)

const savesData = () => (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData

/** A plain link that uses your router. New tabs and other sites still work. */
export function Link({ href, onClick, onPointerEnter, onPointerLeave, onPointerDown, onFocus, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  const go = useContext(Navigate)
  const prepare = useContext(Prepare)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const fetched = useRef<string[]>([])
  useEffect(() => () => clearTimeout(timer.current), [href])

  const early = () => {
    clearTimeout(timer.current)
    if (!prepare || fetched.current.includes(href) || !isOurs(href, props.target) || href.startsWith("#") || (props.download ?? false) !== false || savesData()) return
    fetched.current.push(href)
    prepare(href)
  }

  return (
    <a
      href={href}
      onClick={(e) => {
        onClick?.(e)
        if (!go || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !isOurs(href, props.target)) return
        e.preventDefault()
        go(href)
      }}
      onPointerEnter={(e) => {
        onPointerEnter?.(e)
        if (!prepare || e.pointerType === "touch") return
        clearTimeout(timer.current)
        timer.current = setTimeout(early, 60)
      }}
      onPointerLeave={(e) => {
        onPointerLeave?.(e)
        clearTimeout(timer.current)
      }}
      onPointerDown={(e) => {
        onPointerDown?.(e)
        if (e.pointerType === "touch") early()
      }}
      onFocus={(e) => {
        onFocus?.(e)
        if (e.currentTarget.matches(":focus-visible")) early()
      }}
      {...props}
    />
  )
}
