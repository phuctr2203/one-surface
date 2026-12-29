"use client"

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { Tick } from "./button"
import { told } from "./told"

const FACE = "group relative cursor-pointer overflow-hidden bg-quiet text-on-ground select-none tracking-[-0.02em] outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-focus"

export function useCopy(text: string) {
  const [state, setState] = useState<"rest" | "done" | "failed">("rest")
  const [times, setTimes] = useState(0)
  const [failed, setFailed] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  async function copy() {
    let worked = true
    try {
      // On plain http there is no clipboard at all.
      await navigator.clipboard.writeText(text)
    } catch {
      worked = false
    }
    setTimes((n) => n + 1)
    setState(worked ? "done" : "failed")
    setFailed(!worked)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setState("rest"), 1800)
  }
  // Failed stays true while the message leaves, or a screen reader would hear that it worked after all.
  return { state, times, failed, copy }
}

/** The lit side of the control. It comes in from the left and leaves to the right. */
function Lit({ state, times, failed, className, children }: { state: string; times: number; failed: boolean; className: string; children: ReactNode }) {
  if (!times) return null
  return (
    <span
      key={times}
      ref={told}
      className={`absolute inset-0 flex items-center transition-[clip-path] duration-500 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none starting:[clip-path:inset(0_100%_0_0)] ${failed ? "bg-alert text-on-state" : "bg-surface text-ink"} ${state === "rest" ? "invisible [clip-path:inset(0_0_0_100%)] [transition-property:clip-path,visibility]" : "[clip-path:inset(0_0_0_0)]"} ${className}`}
    >
      {children}
    </span>
  )
}

type Props = {
  /** What lands on the clipboard. */
  text: string
  label?: string
  doneLabel?: string
  /** The full name for screen readers, when the label alone is too short: "Copy invite link". */
  name?: string
  /** An icon before the label. */
  icon?: ReactNode
  className?: string
}

/** Copies, then says so in its own place. It never changes size. */
export function CopyButton({ text, label = "Copy", doneLabel = "Copied", name, icon, className = "" }: Props) {
  const { state, times, failed, copy } = useCopy(text)
  return (
    <button type="button" aria-label={state === "rest" ? name : undefined} onClick={copy} className={`${FACE} inline-grid h-12 shrink-0 items-center justify-items-center rounded-surface px-5 text-[16px] font-medium whitespace-nowrap transition-[background-color,scale] duration-150 hover:bg-[color-mix(in_oklab,var(--quiet),var(--on-ground)_9%)] active:scale-[.97] motion-reduce:transition-none ${className}`}>
      <span className="flex items-center gap-2 [grid-area:1/1]">
        {icon}
        {label}
      </span>
      <span aria-hidden="true" className="invisible flex items-center gap-2 [grid-area:1/1]">
        <span className="w-4.5" />
        {doneLabel}
      </span>
      <Lit state={state} times={times} failed={failed} className="justify-center gap-2">
        {!failed && <Tick />}
        {failed ? "Failed" : doneLabel}
      </Lit>
    </button>
  )
}

type ValueProps = {
  label: string
  /** Shown and copied. The middle gives way when there is no room, so both ends stay readable. */
  value: string
  hint?: string
}

/** Leaves letters out before the last six, and never leaves a gap where it cut. */
function Shortened({ children: value }: { children: string }) {
  const box = useRef<HTMLSpanElement>(null)
  const cut = value.length > 14 ? value.length - 6 : value.length

  useLayoutEffect(() => {
    const [head, tail] = box.current!.children as unknown as HTMLElement[]
    const fit = () => {
      head.style.width = ""
      const text = head.firstChild
      if (!text || head.scrollWidth <= head.clientWidth) return
      const room = box.current!.clientWidth - tail.offsetWidth
      const style = getComputedStyle(head)
      const pen = document.createElement("canvas").getContext("2d")!
      pen.font = style.font
      const dots = pen.measureText("…").width + (parseFloat(style.letterSpacing) || 0) + 0.5
      const range = document.createRange()
      range.setStart(text, 0)
      let width = 0
      for (let n = cut - 1; n > 0; n--) {
        range.setEnd(text, n)
        width = range.getBoundingClientRect().width + dots
        if (width <= room && value[n - 1] !== ".") break
      }
      head.style.width = `${width}px`
    }
    const watch = new ResizeObserver(fit)
    watch.observe(box.current!)
    watch.observe(tail)
    return () => watch.disconnect()
  }, [value, cut])

  return (
    <span ref={box} className="flex min-w-0 flex-1 whitespace-pre">
      <span className="truncate">{value.slice(0, cut)}</span>
      <span className="shrink-0">{value.slice(cut)}</span>
    </span>
  )
}

/** A link, key, or number people only ever copy. The whole value is the button. */
export function CopyValue({ label, value, hint }: ValueProps) {
  const { state, times, failed, copy } = useCopy(value)
  return (
    <div className="w-full min-w-0">
      <p className="px-5 pb-2 text-[14px] leading-5 font-medium tracking-[-0.01em]">{label}</p>
      <button type="button" aria-label={state === "rest" ? `Copy ${label}` : undefined} onClick={copy} className={`${FACE} flex h-14 w-full items-center gap-4 rounded-surface px-5 text-left text-[16px] transition-colors duration-150 hover:bg-[color-mix(in_oklab,var(--quiet),var(--on-ground)_5%)]`}>
        <Shortened>{value}</Shortened>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinejoin="round" className="shrink-0 text-on-ground-muted transition-colors duration-150 group-hover:text-on-ground" aria-hidden="true">
          <rect x="9" y="9" width="12" height="12" rx="3.5" />
          <path d="M5.5 15A2.5 2.5 0 0 1 3 12.5v-6A3.5 3.5 0 0 1 6.5 3h6A2.5 2.5 0 0 1 15 5.5" strokeLinecap="round" />
        </svg>
        <Lit state={state} times={times} failed={failed} className="gap-4 px-5">
          <span aria-hidden="true" className="flex min-w-0 flex-1">
            <Shortened>{value}</Shortened>
          </span>
          <span className="flex shrink-0 items-center gap-2 font-medium">
            {!failed && <Tick />}
            {failed ? "Couldn't copy" : "Copied"}
          </span>
        </Lit>
      </button>
      {hint && <p className="px-5 pt-2 text-[14px] leading-5 tracking-[-0.01em] text-on-ground-muted">{hint}</p>}
    </div>
  )
}
