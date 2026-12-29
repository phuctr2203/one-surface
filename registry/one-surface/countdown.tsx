"use client"

import { Suspense, useEffect, useState, useSyncExternalStore, type ReactNode } from "react"
import { RollingNumber } from "./rolling-number"
import { told } from "./told"

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

type Props = {
  /** What is coming, such as "Board call". */
  label: string
  /** When it happens, as a date or as milliseconds. */
  to: Date | number
  /** The text size in the last seconds, in pixels. It starts at a third of that. */
  size?: number
  /** What to do when the time has come: a solid Button, or a short sentence. */
  children: ReactNode
}

const never = () => () => {}
const two = (n: number) => String(n).padStart(2, "0")

const words = (left: number) => {
  const s = Math.ceil(left / 1000)
  const [d, h, m] = [Math.floor(s / 86400), Math.floor(s / 3600), Math.floor((s % 3600) / 60)]
  if (left >= 2 * DAY) return `in ${Math.round(left / DAY)} days`
  if (d) return `in 1 day${h % 24 ? ` ${h % 24} h` : ""}`
  if (h) return `${h} h${m ? ` ${m} min` : ""}`
  return `${m}:${two(s % 60)}`
}

/** From a third at two days or more to full size at zero, faster as it gets closer. */
const near = (left: number) => {
  if (left >= 2 * DAY) return 0.33
  if (left >= HOUR) return 0.5 - 0.12 * (left / (2 * DAY))
  if (left >= MINUTE) return 0.75 - 0.15 * (left / HOUR)
  return 1 - 0.18 * (left / MINUTE)
}

/** Time until something, in words that fit how far away it is. The closer it gets, the bigger it grows, and at zero it becomes the thing itself. */
export function Countdown({ size = 88, ...props }: Props) {
  return (
    // It reads the clock, so a page that is drawn ahead of time, as in Next.js, leaves this part for the visit.
    <Suspense fallback={<div style={{ height: size + 40 }} />}>
      <Ticking size={size} {...props} />
    </Suspense>
  )
}

function Ticking({ label, to, size, children }: Props & { size: number }) {
  const end = +to
  const [now, setNow] = useState(() => Date.now())
  const [first] = useState(now)
  const left = Math.max(0, end - now)
  // A server has another clock, so the time waits for the browser.
  const ready = useSyncExternalStore(never, () => true, () => false)

  useEffect(() => {
    const wait = end - Date.now()
    if (wait <= 0) {
      if (now < end) setNow(Date.now())
      return
    }
    const step = wait > HOUR ? MINUTE : 1000
    const timer = setTimeout(() => setNow(Date.now()), wait % step || step)
    return () => clearTimeout(timer)
  }, [now, end])

  const text = words(left)
  return (
    <div className="@container w-full min-w-0">
      <div className="flex flex-col justify-end" style={{ height: size + 40 }}>
        {left > 0 || !ready ? (
          <div role="timer">
            <p className="pb-2 text-[16px] leading-6 font-medium tracking-[-0.02em]">{label}</p>
            <p suppressHydrationWarning className="flex min-h-[1em] leading-none transition-[font-size] duration-700 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none" style={{ fontSize: `min(${(size * near(left)).toFixed(1)}px, ${Math.floor(170 / text.length)}cqw)` }}>
              {ready && (
                <RollingNumber quick={left < HOUR} className="tracking-[-0.045em]! [word-spacing:.12em]">
                  {text}
                </RollingNumber>
              )}
            </p>
          </div>
        ) : (
          <div
            ref={told}
            className={`flex h-full items-end justify-between gap-4 rounded-surface bg-surface p-3 text-ink transition-[clip-path] duration-600 ease-[cubic-bezier(.22,1,.36,1)] [clip-path:inset(0_0_0_0_round_28px)] motion-reduce:transition-none ${first < end ? "starting:[clip-path:inset(60%_55%_0_0_round_28px)]" : ""}`}
          >
            <p className={`min-w-0 origin-bottom-left pb-1 pl-3.5 text-[clamp(20px,8cqw,32px)] leading-tight font-medium tracking-[-0.045em] transition-[scale] duration-600 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none ${first < end ? "starting:scale-50" : ""}`}>{label}</p>
            <div className="shrink-0">{children}</div>
          </div>
        )}
      </div>
    </div>
  )
}
