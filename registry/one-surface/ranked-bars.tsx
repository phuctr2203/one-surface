type Props = {
  label: string
  rows: { name: string; value: number }[]
  format?: (value: number) => string
  /** The one the page is about. Defaults to the biggest. */
  highlight?: string
  /** Rows to show before the rest are added together. */
  max?: number
  empty?: string
}

/** Compares named things, biggest first. Use instead of a pie. */
export function RankedBars({ label, rows, format = (n) => n.toLocaleString("en-US"), highlight, max = 6, empty = "Nothing to show yet." }: Props) {
  const sorted = [...rows].sort((a, b) => b.value - a.value)
  const rest = sorted.length > max ? sorted.slice(max - 1) : []
  const shown = rest.length ? sorted.slice(0, max - 1) : sorted
  const other = rest.reduce((sum, r) => sum + r.value, 0)
  const top = Math.max(...shown.map((r) => r.value), other, Number.MIN_VALUE)
  const lit = highlight ?? sorted[0]?.name

  return (
    <div className="w-full min-w-0">
      <p className="text-[16px] leading-6 font-medium tracking-[-0.02em]">{label}</p>
      {!rows.length && <p className="mt-2 text-[16px] leading-6 tracking-[-0.015em] text-on-ground-muted">{empty}</p>}
      <ul aria-label={label} className="mt-5 flex flex-col gap-4">
        {[...shown, ...(rest.length ? [{ name: `${rest.length} others`, value: other }] : [])].map((r) => {
          const on = r.name === lit
          return (
            <li key={r.name}>
              <div className={`flex justify-between gap-6 text-[16px] leading-6 tracking-[-0.02em] ${on ? "font-medium" : "text-on-ground-muted"}`}>
                <span className="min-w-0 wrap-anywhere">{r.name}</span>
                <span className="tabular-nums">{format(r.value)}</span>
              </div>
              <span
                className={`mt-2 block h-2 origin-left rounded-r transition-[width,scale] duration-700 ease-out motion-reduce:transition-none starting:scale-x-0 ${on ? "bg-on-ground" : "bg-on-ground-muted/55"}`}
                style={{ width: r.value > 0 ? `max(2px, ${(r.value / top) * 100}%)` : 0 }}
              />
            </li>
          )
        })}
      </ul>
    </div>
  )
}
