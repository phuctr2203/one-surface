"use client"

import { useId, useState } from "react"
import { Button } from "./button"
import { useSpotlight } from "./motion"
import { SegmentedControl } from "./segmented-control"
import { TextMorph } from "./text-morph"

export type ComparedPlan = {
  value: string
  name: string
  /** As it should read: "$24 a month". */
  price: string
  /** What the button says: "Start with Team". */
  action: string
}

export type PlanGroup = {
  label: string
  /** The answers in words, in the order of the plans. */
  rows: { label: string; values: string[] }[]
}

type Props = {
  /** Two or three, from small to large. */
  plans: ComparedPlan[]
  groups: PlanGroup[]
  /** The plan picked now. Leave it out and it keeps its own. */
  value?: string
  defaultValue?: string
  onChange?: (plan: string) => void
  onChoose: (plan: string) => void
  /** Distance to the top of the window, when a bar already sits there. */
  top?: number
}

/** Every plan in full. The one you pick is one bright column, and what gets better than in the plan before stands out in it. */
export function PlanComparison({ plans, groups, value, defaultValue = plans[1].value, onChange, onChoose, top = 0 }: Props) {
  const id = useId()
  const [own, setOwn] = useState(defaultValue)
  const picked = value ?? own
  const { box, lit } = useSpotlight<HTMLDivElement, HTMLDivElement>(picked, 28)
  const at = plans.findIndex((p) => p.value === picked)
  const plan = plans[at]
  const adds = groups.flatMap((g) => g.rows).filter((r) => at > 0 && r.values[at] !== r.values[at - 1]).length

  const grid = `grid grid-cols-2 ${plans.length === 2 ? "@3xl:grid-cols-[minmax(0,1.3fr)_repeat(2,minmax(0,1fr))]" : "@3xl:grid-cols-[minmax(0,1.3fr)_repeat(3,minmax(0,1fr))]"}`
  const cell = (p: ComparedPlan) => `px-5 @3xl:px-6 ${p.value === picked ? "" : "@max-3xl:hidden"}`
  const pick = (plan: string) => {
    setOwn(plan)
    onChange?.(plan)
  }

  const name = (p: ComparedPlan, bright: boolean) => (
    <span className={`block w-fit ${bright ? "rounded-lg group-has-[:focus-visible]:outline-2 group-has-[:focus-visible]:outline-offset-4 group-has-[:focus-visible]:outline-focus" : ""}`}>
      <span className="block text-[20px] leading-7 font-medium tracking-[-0.03em]">{p.name}</span>
      <span className={`block text-[14px] leading-5 tracking-[-0.01em] text-pretty ${bright ? "text-ink-muted" : "text-on-ground-muted"}`}>{p.price}</span>
    </span>
  )

  const face = (bright: boolean) => (
    <>
      <div role={bright ? undefined : "row"} style={{ top }} className={`z-20 border-b @3xl:sticky ${grid} ${bright ? "border-ink/12 bg-surface" : "border-on-ground/12 bg-ground"}`}>
        <span role={bright ? undefined : "columnheader"}>
          <span className="sr-only">What you get</span>
        </span>
        {plans.map((p) =>
          bright ? (
            <span key={p.value} className={`py-5 ${cell(p)}`}>
              {name(p, true)}
            </span>
          ) : (
            <span key={p.value} role="columnheader" className={p.value === picked ? "flex" : "flex @max-3xl:hidden"}>
              <label className={`block w-full cursor-pointer py-5 transition-colors duration-150 hover:bg-on-ground/4 motion-reduce:transition-none ${cell(p)}`}>
                <input
                  type="radio"
                  name={id}
                  aria-label={`${p.name}, ${p.price}`}
                  checked={p.value === picked}
                  onChange={() => pick(p.value)}
                  className="absolute opacity-0"
                />
                {name(p, false)}
              </label>
            </span>
          ),
        )}
      </div>
      {groups.map((g) => (
        <div key={g.label} role={bright ? undefined : "rowgroup"} aria-label={bright ? undefined : g.label}>
          <p className={`pt-12 pb-4 text-[20px] leading-7 font-medium tracking-[-0.03em] ${bright ? "invisible" : ""}`}>{g.label}</p>
          {g.rows.map((r) => (
            <div key={r.label} role={bright ? undefined : "row"} className={`border-t text-[16px] leading-6 tracking-[-0.015em] ${grid} ${bright ? "border-ink/12" : "border-on-ground/12"}`}>
              <span role={bright ? undefined : "rowheader"} className={`py-4 pr-5 text-pretty text-on-ground-muted @3xl:pr-6`}>
                {r.label}
              </span>
              {plans.map((p, i) => (
                <span key={p.value} role={bright ? undefined : "cell"} className={`text-pretty wrap-anywhere py-4 ${cell(p)} ${bright ? (i > 0 && r.values[i] === r.values[i - 1] ? "text-ink-muted" : "font-medium") : "text-on-ground-muted"}`}>
                  {r.values[i]}
                </span>
              ))}
            </div>
          ))}
        </div>
      ))}
    </>
  )

  return (
    <div className="@container w-full">
      <div className="flex flex-col gap-x-8 gap-y-5 @2xl:flex-row @2xl:items-center @2xl:justify-between">
        <p role="status" className="text-[28px] leading-9 font-medium tracking-[-0.045em] text-balance">
          {at ? `${adds} ${adds === 1 ? "thing gets" : "things get"} better with ${plan.name}` : `${plan.name} has what you need to start`}
        </p>
        <Button look="bright" className="self-start" onClick={() => onChoose(picked)}>
          <TextMorph>{plan.action}</TextMorph>
        </Button>
      </div>
      <div style={{ top }} className="sticky z-40 mt-6 bg-ground py-2 @3xl:hidden">
        <SegmentedControl block label="Plan" value={picked} onChange={pick} options={plans.map((p) => ({ value: p.value, label: p.name }))} />
      </div>
      <div ref={box} role="table" aria-label="What each plan gives you" className="group relative isolate mt-4 @3xl:mt-8">
        <div aria-hidden="true" className={`pointer-events-none absolute inset-0 ${grid}`}>
          <span />
          {plans.map((p) => (
            <span key={p.value} data-value={p.value} className={p.value === picked ? "" : "@max-3xl:hidden"} />
          ))}
        </div>
        {face(false)}
        <div ref={lit} aria-hidden="true" className="pointer-events-none absolute inset-0 z-30 bg-surface text-ink [clip-path:inset(50%)]">
          {face(true)}
        </div>
      </div>
    </div>
  )
}
