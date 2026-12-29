import type { ReactNode } from "react"
import { Spinner } from "./button"

export type TimelineEvent = {
  id: string
  title: string
  /** When, as it should read: "14:20" or "Dec 22". */
  time: string
  detail?: string
  /** Busy is happening now. Alert needs someone. Next hasn't happened. */
  state?: "past" | "busy" | "alert" | "next"
  /** More about the event, such as a Person or a Button. */
  more?: ReactNode
}

type Props = {
  label: string
  events: TimelineEvent[]
}

/** What the dot and its color say, in words. */
const means = { past: "", busy: "Happening now: ", alert: "Needs someone: ", next: "Still to come: " }

/** What happened, in order. Use for activity, delivery steps, and history. */
export function Timeline({ label, events }: Props) {
  return (
    <ol aria-label={label} className="w-full">
      {events.map((e, i) => {
        const state = e.state ?? "past"
        return (
          <li key={e.id} className="relative grid grid-cols-[20px_minmax(0,1fr)_auto] gap-x-3 pb-7 transition-[opacity,translate] duration-400 ease-out last:pb-0 motion-reduce:transition-none starting:-translate-y-2 starting:opacity-0">
            {i < events.length - 1 && <span className={`absolute top-6 bottom-0 left-[9px] w-0.5 rounded-full ${events[i + 1].state === "next" || state === "next" ? "bg-on-ground/10" : "bg-on-ground/25"}`} />}
            <span className="grid h-6 place-items-center">
              {state === "busy" ? (
                <Spinner />
              ) : (
                <span className={`size-2.5 rounded-full ${{ past: "bg-on-ground-muted", alert: "bg-on-ground-alert", next: "shadow-[inset_0_0_0_2px_var(--on-ground-muted)]" }[state]}`} />
              )}
            </span>
            <div className="min-w-0">
              <p className={`text-[16px] leading-6 font-medium tracking-[-0.02em] wrap-anywhere ${{ past: "", busy: "", alert: "text-on-ground-alert", next: "text-on-ground-muted" }[state]}`}>
                {means[state] && <span className="sr-only">{means[state]}</span>}
                {e.title}
              </p>
              {e.detail && <p className="mt-0.5 text-[16px] leading-6 tracking-[-0.015em] text-on-ground-muted">{e.detail}</p>}
              {e.more && <div className="mt-3">{e.more}</div>}
            </div>
            <span className="text-[14px] leading-6 tracking-[-0.01em] whitespace-nowrap text-on-ground-muted tabular-nums">{e.time}</span>
          </li>
        )
      })}
    </ol>
  )
}
