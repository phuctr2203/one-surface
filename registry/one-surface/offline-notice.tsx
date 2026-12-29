"use client"

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react"
import { Button, Tick } from "./button"
import { Fold } from "./fold"
import { RollingNumber } from "./rolling-number"
import { tell, told } from "./told"

type Props = {
  /** What people can still do: "You can keep reading and writing." */
  works: string
  /** How many changes are kept on this device until the connection is back. Lower it as they are sent. */
  waiting?: number
  /** What one of them is, and several: ["change", "changes"]. */
  noun?: [string, string]
  /** Says it yourself, for example when your own server can't be reached. Otherwise the browser says it. */
  offline?: boolean
  /** Asks your server again. Set offline to false once it answers. Give the request a time limit, because the next try waits for this one. */
  onTry?: () => Promise<unknown>
}

const DOTS = 8
/** Seconds before each try. The last one stays. */
const WAITS = [3, 6, 12, 24, 48, 60]
const watch = (f: () => void) => {
  addEventListener("online", f)
  addEventListener("offline", f)
  return () => {
    removeEventListener("online", f)
    removeEventListener("offline", f)
  }
}

export const useOnline = () =>
  useSyncExternalStore(
    watch,
    () => navigator.onLine,
    () => true,
  )

/** Tries again by itself, and waits longer each time. Never two at once, and only while people see the tab and the device has a connection. */
function useTries(on: boolean, online: boolean, onTry?: () => Promise<unknown>) {
  const [misses, setMisses] = useState(0)
  const [trying, setTrying] = useState(false)
  const [left, setLeft] = useState(WAITS[0])
  const wait = WAITS[Math.min(misses, WAITS.length - 1)]
  const ask = useRef(onTry)
  ask.current = onTry
  const running = useRef(false)
  const pressed = useRef(false)
  const cut = useRef(false)
  const alive = useRef(true)

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])

  const tryNow = async (byHand = false) => {
    if (running.current) return
    running.current = true
    pressed.current = byHand
    setTrying(true)
    // A no that comes at once would only flicker.
    await Promise.allSettled([(async () => ask.current?.())(), new Promise((r) => setTimeout(r, 600))])
    running.current = false
    if (!alive.current) return
    setTrying(false)
    setMisses((n) => n + 1)
  }

  useEffect(() => {
    if (on && misses && pressed.current) tell("Still no answer. It tries again by itself.")
    pressed.current = false
  }, [misses])

  useLayoutEffect(() => setMisses(0), [on])

  useLayoutEffect(() => {
    if (!online) cut.current = true
    else if (!on) cut.current = false
    if (!on || !online || trying) return
    const at = Date.now() + (cut.current ? 0 : wait * 1000)
    cut.current = false
    const look = () => {
      const rest = Math.round((at - Date.now()) / 1000)
      if (rest > 0) setLeft(rest)
      else if (!document.hidden) tryNow()
    }
    look()
    const timer = setInterval(look, 1000)
    document.addEventListener("visibilitychange", look)
    return () => {
      clearInterval(timer)
      document.removeEventListener("visibilitychange", look)
    }
  }, [on, online, trying, wait])

  return { trying, left, filled: trying ? 1 : online ? (wait - left) / (wait - 1) : 0, fresh: left === wait, tryNow }
}

/** Tells people the connection is gone and what is safe. The line breaks, what is waiting lines up in front of the gap, and runs across once it closes. With onTry, the far side of the line fills up until it asks again. */
export function OfflineNotice({ works, waiting = 0, noun = ["change", "changes"], offline, onTry }: Props) {
  const online = useOnline()
  const away = offline ?? !online
  const now = useTries(away && !!onTry, online, onTry)
  // Once the connection is back, the words stay as they were while they fold away.
  const kept = useRef(now)
  if (away) kept.current = now
  const tries = kept.current
  const place = useRef<HTMLDivElement>(null)
  const [shown, setShown] = useState(away)
  const [most, setMost] = useState(waiting)
  const [since, setSince] = useState("")
  const last = useRef(away)
  if (away && !shown) {
    setShown(true)
    setMost(waiting)
  }
  if (away && waiting > most) setMost(waiting)

  const phase = away ? "away" : waiting ? "sending" : "sent"
  const things = (n: number) => `${n} ${noun[n === 1 ? 0 : 1]}`

  useEffect(() => {
    if (away) setSince(new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }))
  }, [away])

  useEffect(() => {
    if (!shown || phase !== "sent") return
    const timer = setTimeout(() => setShown(false), last.current ? 3600 : 0)
    return () => clearTimeout(timer)
  }, [shown, phase])

  // The button leaves with the connection back. Whoever was on it stays here.
  useLayoutEffect(() => {
    if (!away && place.current?.contains(document.activeElement)) place.current.focus({ preventScroll: true })
  }, [away])

  const title = { away: "You're offline", sending: "You're back online", sent: most ? "Everything was sent" : "You're back online" }[phase]
  const detail = {
    away: `${works} ${waiting ? `${things(waiting)} ${waiting === 1 ? "is" : "are"} kept on this device and will be sent by ${waiting === 1 ? "itself" : "themselves"}.` : "What you do is kept on this device."}`,
    sending: `Sending ${things(waiting)}.`,
    sent: most ? `${things(most)}, nothing was lost.` : "Nothing was waiting.",
  }[phase]
  const dots = Math.min(most, DOTS)
  const gone = Math.round(((most - waiting) / Math.max(1, most)) * dots)

  const notice = (
    <Fold open={shown}>
      <div className="w-full rounded-surface bg-quiet px-6.5 pt-5.5 pb-6 text-on-ground">
        <div ref={told}>
          <div className="flex items-baseline justify-between gap-4">
            <p key={title} className="text-[24px] leading-8 font-medium tracking-[-0.04em] transition-opacity duration-300 motion-reduce:transition-none starting:opacity-0">
              {title}
            </p>
            {away && since && <p className="shrink-0 text-[14px] leading-5 tracking-[-0.01em] text-on-ground-muted tabular-nums">Since {since}</p>}
            {phase === "sent" && (
              <span className="self-center text-on-ground-done">
                <Tick />
              </span>
            )}
          </div>
          <p className="min-h-6 pt-1 text-[16px] leading-6 tracking-[-0.015em] text-pretty text-on-ground-muted">{detail}</p>
        </div>
        <div aria-hidden="true" className="@container relative mt-5 flex h-3 items-center">
          <span className={`h-0.5 flex-1 rounded-full transition-colors duration-500 ${phase === "sent" ? "bg-on-ground-done" : "bg-on-ground"}`} />
          <span className={`shrink-0 transition-[width] duration-520 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none ${away ? "w-12" : "w-0"}`} />
          <span className={`relative h-0.5 flex-1 overflow-clip rounded-full transition-colors duration-500 ${phase === "sent" ? "bg-on-ground-done" : away ? "bg-on-ground/25" : "bg-on-ground"}`}>
            {away && onTry && (
              <span
                style={{ translate: `${(1 - tries.filled) * 100}%` }}
                className={`absolute inset-0 rounded-full bg-on-ground transition-[translate] motion-reduce:transition-none ${tries.trying ? "animate-pulse motion-reduce:animate-none" : ""} ${tries.trying || tries.fresh ? "duration-300 ease-out" : "duration-1000 ease-linear"}`}
              />
            )}
          </span>
          {Array.from({ length: dots }, (_, i) => (
            <span
              key={i}
              style={{ right: `calc(50% + ${24 + i * 16}px)`, translate: i < gone ? `calc(50cqw + ${24 + i * 16}px) 0` : "0 0" }}
              className={`absolute size-3 rounded-full bg-on-ground ring-4 ring-quiet transition-[translate,opacity] duration-900 ease-[cubic-bezier(.65,0,.35,1)] motion-reduce:transition-none starting:opacity-0 ${i < gone ? "opacity-0 [transition-delay:0s,.6s]" : ""}`}
            />
          ))}
        </div>
        {onTry && (
          <Fold open={away}>
            <div className="flex items-center justify-between gap-4 pt-4">
              <p className="min-w-0 text-[16px] leading-6 tracking-[-0.015em] text-pretty">
                {/* Seconds are for the eyes. A reader finds words that stay the same. */}
                <span className="sr-only">It tries again by itself, and waits a little longer each time.</span>
                <span aria-hidden="true">
                  {tries.trying ? (
                    "Trying again now"
                  ) : online ? (
                    <>
                      Trying again in <RollingNumber quick>{String(tries.left)}</RollingNumber> {tries.left === 1 ? "second" : "seconds"}
                    </>
                  ) : (
                    "It tries again as soon as this device has a connection"
                  )}
                </span>
              </p>
              <Button look="quiet" className="bg-on-ground/10! hover:bg-on-ground/16!" busy={tries.trying} onClick={() => tries.tryNow(true)}>
                Try now
              </Button>
            </div>
          </Fold>
        )}
      </div>
    </Fold>
  )

  return onTry ? (
    <div ref={place} tabIndex={-1} className="w-full outline-none">
      {notice}
    </div>
  ) : (
    notice
  )
}
