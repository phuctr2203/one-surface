import type { ReactNode } from "react"
import { RollingNumber } from "./headline-number"

/** Clean steps that hold every value, lowest first. */
export function niceSteps(values: number[], fromZero = true) {
  let low = Math.min(...values, fromZero ? 0 : Infinity)
  let high = Math.max(...values, fromZero ? 0 : -Infinity)
  if (!Number.isFinite(low) || !Number.isFinite(high)) return [0, 1]
  if (low === high) {
    if (low) low -= Math.abs(low) / 2
    high += Math.abs(high) / 2 || 1
  }
  const rough = (high - low) / 3
  const power = 10 ** Math.floor(Math.log10(rough))
  const step = [1, 2, 2.5, 5, 10].find((n) => n * power >= rough * 0.999)! * power
  const first = Math.floor(low / step + 1e-9)
  const last = Math.ceil(high / step - 1e-9)
  return Array.from({ length: last - first + 1 }, (_, i) => Number(((first + i) * step).toPrecision(12)))
}

/** Up to four places along the bottom, always with both ends. */
const places = (count: number) => {
  const wanted = Math.min(count, 4)
  return [...new Set(Array.from({ length: wanted }, (_, i) => (wanted === 1 ? 0 : Math.round((i * (count - 1)) / (wanted - 1)))))]
}

type Props = {
  label: string
  /** The number on show: the total at rest, or the reading while pointing. */
  headline: string
  reading: boolean
  /** The line under the headline. */
  note?: string
  tone?: "good" | "bad"
  legend?: { name: string; className: string }[]
  steps: number[]
  tick: (value: number) => string
  bottom: string[]
  /** Where each place along the bottom sits, from 0 to 100. */
  x: (index: number) => number
  empty: string
  /** The same numbers as a table, for screen readers. */
  head: string[]
  rows: string[][]
  children: ReactNode
}

/** What every chart shares. The headline turns into the reading, so nothing opens on top. */
export function ChartFrame({ label, headline, reading, note, tone, legend, steps, tick, bottom, x, empty, head, rows, children }: Props) {
  const low = steps[0]
  const reach = steps.at(-1)! - low
  const ticks = steps.map(tick)
  return (
    <figure className="@container w-full min-w-0">
      <figcaption className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
        <span className="text-[16px] leading-6 font-medium tracking-[-0.02em]">{label}</span>
        {legend && (
          <span className="flex gap-4 text-[14px] leading-5 tracking-[-0.01em] text-on-ground-muted">
            {legend.map((l) => (
              <span key={l.name} className="flex items-center gap-2">
                <span className={`h-0.5 w-4 rounded-full ${l.className}`} />
                {l.name}
              </span>
            ))}
          </span>
        )}
      </figcaption>
      {rows.length ? (
        <>
          <p className="mt-2 flex text-[clamp(40px,14cqw,72px)]">
            <RollingNumber quick={reading}>{headline}</RollingNumber>
          </p>
          <p className={`mt-2 min-h-6 text-[16px] leading-6 tracking-[-0.015em] tabular-nums ${reading || !tone ? "text-on-ground-muted" : tone === "good" ? "text-on-ground-done" : "text-on-ground-alert"}`}>{note}</p>
          <div className="mt-6 grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 text-[14px] leading-5 tracking-[-0.01em] text-on-ground-muted tabular-nums">
            <div className="relative h-52">
              {steps.map((s) => (
                <span key={s} className={`absolute inset-x-0 h-px ${s === 0 ? "bg-on-ground/25" : "bg-on-ground/10"}`} style={{ bottom: `${((s - low) / reach) * 100}%` }} />
              ))}
              {children}
            </div>
            <div aria-hidden="true" className="relative">
              {ticks.map((t, i) => (
                <span key={steps[i]} className="absolute right-0 translate-y-1/2 whitespace-nowrap" style={{ bottom: `${((steps[i] - low) / reach) * 100}%` }}>
                  {t}
                </span>
              ))}
              {ticks.map((t, i) => (
                <span key={steps[i]} className="invisible block h-0 whitespace-nowrap">
                  {t}
                </span>
              ))}
            </div>
            <div aria-hidden="true" className="relative mt-4 h-5">
              {places(bottom.length).map((i) => {
                const at = x(i)
                return (
                  <span key={i} className="absolute whitespace-nowrap" style={{ left: `${at}%`, translate: at < 8 ? "0" : at > 92 ? "-100%" : "-50%" }}>
                    {bottom[i]}
                  </span>
                )
              })}
            </div>
          </div>
          <div className="sr-only">
            <table>
              <caption>{label}</caption>
              <thead>
                <tr>
                  {head.map((h) => (
                    <th key={h} scope="col">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map(([name, ...cells], i) => (
                  <tr key={i}>
                    <th scope="row">{name}</th>
                    {cells.map((c, n) => (
                      <td key={n}>{c}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <p className="mt-2 text-[16px] leading-6 tracking-[-0.015em] text-on-ground-muted">{empty}</p>
      )}
    </figure>
  )
}
