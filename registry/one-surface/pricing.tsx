"use client"

import { useId, useState } from "react"
import { Button } from "./button"
import { RollingNumber } from "./headline-number"
import { useSpotlight } from "./motion"
import { SegmentedControl } from "./segmented-control"

export type Plan = {
  value: string
  name: string
  /** Who it is for, in a few words. */
  detail: string
  /** The price for each way to pay. Leave out to talk about it. */
  price?: Record<string, number>
  features: string[]
  /** What the button says once picked: "Start with Team". */
  action: string
  /** Set while people can read about it but not buy it. The button turns off, so let action say why. */
  closed?: boolean
}

export type Period = {
  value: string
  label: string
  /** What follows the price: "a month". */
  per: string
}

type Props = {
  plans: Plan[]
  /** The one most people should take. */
  defaultValue: string
  onChoose: (plan: string, period: string) => void
  format?: (price: number) => string
  /** What paying by year is called: "Yearly, 20% off". */
  yearLabel?: string
  /** The ways to pay. Left out, they are month and year, both as a price per month. */
  periods?: Period[]
}

/** Two or three plans and one button. The surface slides to the plan you pick, and the button follows. */
export function Pricing({ plans, defaultValue, onChoose, format = (n) => `$${n.toLocaleString("en-US")}`, yearLabel = "Yearly", periods = [{ value: "month", label: "Monthly", per: "a month" }, { value: "year", label: yearLabel, per: "a month" }] }: Props) {
  const id = useId()
  const [picked, setPicked] = useState(defaultValue)
  const [period, setPeriod] = useState(periods[0].value)
  const { box, lit } = useSpotlight<HTMLDivElement, HTMLDivElement>(picked, 28)
  const plan = plans.find((p) => p.value === picked)!
  const { per } = periods.find((p) => p.value === period)!
  const columns = `grid ${plans.length === 2 ? "@3xl:grid-cols-2" : "@3xl:grid-cols-3"}`

  const face = (p: Plan, muted: string, named: boolean) => (
    <>
      <span id={named ? `${id}-${p.value}` : undefined} className="block text-[20px] leading-7 font-medium tracking-[-0.03em]">
        {p.name}
      </span>
      <span className={`block text-[16px] leading-6 tracking-[-0.015em] text-pretty ${muted}`}>{p.detail}</span>
      <span id={named ? `${id}-${p.value}-price` : undefined} className="mt-8 flex h-14 items-end gap-2">
        {p.price ? (
          <>
            <RollingNumber className="text-[56px]">{format(p.price[period])}</RollingNumber>
            <span className={`text-[16px] leading-6 tracking-[-0.015em] ${muted}`}>{p.price[period] ? per : "forever"}</span>
          </>
        ) : (
          <span className="text-[40px] leading-none font-medium tracking-[-0.055em]">Let's talk</span>
        )}
      </span>
      <span className="mt-8 flex flex-col gap-2.5">
        {p.features.map((f) => (
          <span key={f} className="flex gap-2.5 text-[16px] leading-6 tracking-[-0.015em]">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" className={`mt-0.75 shrink-0 ${muted}`} aria-hidden="true">
              <path d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
            {f}
          </span>
        ))}
      </span>
    </>
  )

  return (
    <div className="@container w-full">
      {plans.some((p) => p.price && new Set(periods.map((x) => p.price![x.value])).size > 1) && (
        <div className="mb-6">
          <SegmentedControl
            label="Pay"
            value={period}
            onChange={setPeriod}
            options={periods}
          />
        </div>
      )}
      <div ref={box} role="radiogroup" aria-label="Plan" className={`group relative rounded-surface bg-quiet ${columns}`}>
        {plans.map((p) => (
          <label key={p.value} data-value={p.value} className="cursor-pointer rounded-surface p-6 @3xl:p-8 transition-colors duration-150 hover:bg-on-ground/4">
            <input
              type="radio"
              name={id}
              value={p.value}
              checked={p.value === picked}
              aria-labelledby={`${id}-${p.value} ${id}-${p.value}-price`}
              onChange={() => setPicked(p.value)}
              className="absolute opacity-0"
            />
            {face(p, "text-on-ground-muted", true)}
          </label>
        ))}
        <div ref={lit} aria-hidden="true" className={`pointer-events-none absolute inset-0 bg-surface text-ink [clip-path:inset(50%)] ${columns}`}>
          {plans.map((p) => (
            <div key={p.value} className="rounded-surface p-6 @3xl:p-8 group-has-[:focus-visible]:outline-2 group-has-[:focus-visible]:-outline-offset-2 group-has-[:focus-visible]:outline-focus">
              {face(p, "text-ink-muted", false)}
            </div>
          ))}
        </div>
      </div>
      <Button look="bright" disabled={plan.closed} className="mt-2 h-14! w-full" onClick={() => onChoose(picked, period)}>
        {plan.action}
      </Button>
    </div>
  )
}
