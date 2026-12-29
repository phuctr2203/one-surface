"use client"

import { useEffect, useLayoutEffect, useRef } from "react"
import { Button } from "./button"
import { told } from "./told"

type Props = {
  /** What happened: "Removed Felix Tran". */
  label: string
  onUndo: () => void
  /** Called once, when the time is up or when somebody leaves the page first. It is not called when you take the line away yourself. */
  onDone: () => void
  seconds?: number
}

/** Runs once, when the piece that uses it is taken off the page. For work that still waits for its undo line. */
export function useAtLeave(run: () => void) {
  const latest = useRef(run)
  latest.current = run
  const here = useRef(false)
  useEffect(() => {
    here.current = true
    return () => {
      here.current = false
      // While developing, React takes everything out and puts it back at once.
      setTimeout(() => here.current || latest.current())
    }
  }, [])
}

/** Stands where the thing was, with a few seconds to bring it back. Waits while you point at it or reach it by keyboard. */
export function UndoLine({ label, onUndo, onDone, seconds = 6 }: Props) {
  const line = useRef<HTMLDivElement>(null)
  const over = useRef(false)
  const done = useRef(onDone)
  done.current = onDone
  const finish = () => {
    if (over.current) return
    over.current = true
    done.current()
  }

  useEffect(() => {
    const leave = () => finish()
    addEventListener("pagehide", leave)
    return () => removeEventListener("pagehide", leave)
  }, [])

  useLayoutEffect(() => {
    if (document.activeElement === document.body) line.current!.querySelector("button")!.focus({ preventScroll: true })
  }, [])

  // Pressed by keyboard, the focus goes on to what came back in this place.
  const undo = () => {
    const byKey = !!line.current!.querySelector("button:focus-visible")
    const row = line.current!.closest<HTMLElement>("li, tr, [role=row]") ?? line.current!
    const list = row.parentElement!
    const at = [...list.children].indexOf(row)
    over.current = true
    onUndo()
    if (!byKey) return
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (document.activeElement !== document.body) return
        for (let place: Element | null = list.children[at] ?? list; place && place !== document.body; place = place.parentElement) {
          const next = [...place.querySelectorAll<HTMLElement>("a[href], button:enabled, input:enabled, textarea:enabled, select:enabled, [tabindex='0']")].find((e) => e.tabIndex >= 0 && !e.closest("[inert]") && e.checkVisibility())
          if (next) return next.focus({ preventScroll: true })
        }
      }),
    )
  }

  return (
    <div ref={line} className="group relative flex w-full items-center justify-between gap-4 py-1.5 transition-opacity duration-300 motion-reduce:transition-none starting:opacity-0">
      <p ref={told} className="min-w-0 text-[16px] leading-6 tracking-[-0.015em] text-on-ground-muted wrap-anywhere">
        {label}
      </p>
      <Button look="quiet" onClick={undo}>
        Undo
      </Button>
      <span
        aria-hidden="true"
        onAnimationEnd={finish}
        style={{ animationDuration: `${seconds}s` }}
        className="absolute inset-x-0 bottom-0 h-0.5 origin-left animate-drain rounded-full bg-on-ground-muted group-hover:[animation-play-state:paused] group-has-[:focus-visible]:[animation-play-state:paused]"
      />
    </div>
  )
}
