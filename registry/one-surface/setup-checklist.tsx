"use client"

import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { Button, Tick } from "./button"
import { Fold } from "./fold"
import { isStill, spring } from "./motion"
import { RollingNumber } from "./rolling-number"
import { told } from "./told"

export type SetupTask = {
  value: string
  /** Say it as something to do: "Add your logo". */
  label: string
  /** Why it matters or how long it takes. */
  detail: string
  /** What the button says. */
  action: string
}

type Props = {
  /** What they are setting up: "Set up Northwind". */
  title: string
  /** Three to six. */
  tasks: SetupTask[]
  /** The values that are finished. Keep this where you keep the account. */
  done: string[]
  /** Starts a task. Add its value to done when it is finished. */
  onDo: (value: string) => void | Promise<unknown>
  /** The last thing it says before it leaves: "Northwind is ready". */
  doneLabel: string
  /** Called once it has left. */
  onGone?: () => void
}

type Place = { top: number; line: number }

/** What is left to do before something is ready. The next task is large and bright, and shrinks to a line once it is finished. */
export function SetupChecklist({ title, tasks, done, onDo, doneLabel, onGone }: Props) {
  const [picked, setPicked] = useState<string>()
  const [state, setState] = useState<"rest" | "busy" | "failed">("rest")
  const [gone, setGone] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLOListElement>(null)
  const light = useRef<HTMLSpanElement>(null)
  const before = useRef<{ places: Map<string, Place>; height: number }>(undefined)
  const inside = useRef(false)
  const left = tasks.filter((t) => !done.includes(t.value))
  const now = left.find((t) => t.value === picked) ?? left[0]
  const finished = !now
  const failed = state === "failed"
  const tell = useRef(onGone)
  tell.current = onGone

  useLayoutEffect(() => {
    const zero = box.current!.getBoundingClientRect().top
    const places = new Map<string, Place>()
    const titles = [...box.current!.querySelectorAll<HTMLElement>("[data-title]")]
    for (const el of titles) places.set(el.dataset.title!, { top: el.getBoundingClientRect().top - zero, line: parseFloat(getComputedStyle(el).lineHeight) })
    const height = list.current?.offsetHeight ?? 0
    const was = before.current
    before.current = { places, height }

    const row = list.current?.querySelector<HTMLElement>("[data-now]")
    const { style } = light.current!
    const moving = !!was && !isStill()
    style.transition = moving ? `translate 520ms ${spring()}, height 520ms ${spring()}` : "none"
    if (row) {
      style.translate = `0 ${row.offsetTop}px`
      style.height = `${row.offsetHeight}px`
    }
    if (inside.current && document.activeElement === document.body) row?.querySelector<HTMLElement>("[data-do]")?.focus({ preventScroll: true })
    let first = true
    const watch = new ResizeObserver(() => {
      if (first) return void (first = false)
      style.transition = "none"
      style.translate = `0 ${row!.offsetTop}px`
      style.height = `${row!.offsetHeight}px`
    })
    if (row) watch.observe(row)
    if (!moving) return () => watch.disconnect()

    const timing = { duration: 520, easing: spring() }
    const running = titles.flatMap((el) => {
      const from = was.places.get(el.dataset.title!)
      const to = places.get(el.dataset.title!)!
      if (!from || (Math.abs(from.top - to.top) < 0.5 && from.line === to.line)) return []
      return el.animate([{ transform: `translateY(${from.top - to.top}px) scale(${from.line / to.line})`, transformOrigin: "0 0" }, { transform: "none", transformOrigin: "0 0" }], timing)
    })
    if (!finished && was.height !== height) running.push(list.current!.animate([{ height: `${was.height}px` }, { height: `${height}px` }], timing))
    return () => {
      watch.disconnect()
      running.forEach((a) => a.cancel())
    }
  }, [now?.value, finished, failed])

  useEffect(() => {
    if (!finished) return
    const timer = setTimeout(() => setGone(true), 2800)
    const end = setTimeout(() => tell.current?.(), 3300)
    return () => {
      clearTimeout(timer)
      clearTimeout(end)
    }
  }, [finished])

  const start = async () => {
    setState("busy")
    try {
      await onDo(now.value)
      setPicked(undefined)
      setState("rest")
    } catch {
      setState("failed")
    }
  }

  const LINE = "flex min-h-12 w-full items-center justify-between gap-6 rounded-inner px-6.5 py-2 text-left"
  const label = (t: SetupTask) => (
    <span data-title={t.value} className="block min-w-0 text-[16px] leading-6 tracking-[-0.02em]">
      {t.label}
    </span>
  )

  return (
    <Fold open={!gone}>
      <div ref={box} onFocus={() => (inside.current = true)} className="relative w-full">
        <div className="flex min-h-12 items-center justify-between gap-6 px-6.5">
          <p ref={finished ? told : undefined} className={finished ? "text-[32px] leading-10 font-medium tracking-[-0.05em]" : "text-[16px] leading-6 font-medium tracking-[-0.02em]"}>
            <span key={String(finished)} data-title="title" className="block">
              {finished ? doneLabel : title}
            </span>
          </p>
          {finished ? (
            <span className="text-on-ground-done">
              <Tick />
            </span>
          ) : (
            <span className="flex shrink-0 items-center text-[16px] leading-6 text-on-ground-muted">
              <RollingNumber className="font-normal! tracking-[-0.015em]!">{`${done.length} of ${tasks.length}`}</RollingNumber>
            </span>
          )}
        </div>
        <Fold open={!finished}>
          <ol ref={list} className="relative">
            <span ref={light} aria-hidden="true" role="presentation" className="absolute inset-x-0 top-0 rounded-surface bg-surface" />
            {tasks.map((t) => {
              const ready = done.includes(t.value)
              if (t === now)
                return (
                  <li key={t.value} data-now="" aria-current="step" className="relative p-3 text-ink">
                    <div className="px-3.5 pt-3.5 pb-5">
                      <p data-title={t.value} className="text-[32px] leading-9 font-medium tracking-[-0.045em] text-balance">
                        {t.label}
                      </p>
                      <p key={String(failed)} role={failed ? "alert" : undefined} className="pt-2 text-[16px] leading-6 tracking-[-0.015em] text-pretty text-ink-muted transition-opacity delay-250 duration-300 motion-reduce:transition-none starting:opacity-0">
                        {failed ? "That didn't work, and nothing was changed. Try it once more." : t.detail}
                      </p>
                    </div>
                    <span className="flex transition-opacity delay-300 duration-300 motion-reduce:transition-none starting:opacity-0">
                      <Button data-do="" busy={state === "busy"} onClick={start}>
                        {failed ? "Try again" : t.action}
                      </Button>
                    </span>
                  </li>
                )
              return (
                <li key={t.value} className="relative text-on-ground-muted">
                  {ready || state === "busy" ? (
                    <div className={LINE}>
                      {label(t)}
                      {ready && (
                        <span role="img" aria-label="Finished" className="text-on-ground-done">
                          <Tick />
                        </span>
                      )}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setState("rest")
                        setPicked(t.value)
                      }}
                      className={`${LINE} cursor-pointer transition-colors duration-150 outline-none hover:text-on-ground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus`}
                    >
                      {label(t)}
                    </button>
                  )}
                </li>
              )
            })}
          </ol>
        </Fold>
      </div>
    </Fold>
  )
}
