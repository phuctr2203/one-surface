"use client"

import { useId, useState, type ChangeEvent } from "react"
import { Field, FIELD, noteId, type FieldProps } from "./field"
import { respace } from "./respace"
import { SearchList } from "./search-list"
import { Shared, Surface } from "./surface"

type Props = FieldProps & {
  /** Undefined when empty. */
  value?: number
  onChange: (value?: number) => void
  /** Three letters, such as "USD". */
  currency?: string
  /** Currencies people can switch to. */
  currencies?: string[]
  onCurrencyChange?: (currency: string) => void
  /** The field says so when the amount is outside these. It still passes the amount on. */
  min?: number
  max?: number
  locale?: string
  disabled?: boolean
}

/** From here on, zeros are hard to count, so the amount is also said in words. */
const LARGE = 100000

function reader(locale: string, currency: string) {
  const format = (options: Intl.NumberFormatOptions = {}) => new Intl.NumberFormat(locale, { style: "currency", currency, currencyDisplay: "narrowSymbol", ...options })
  const part = (n: number, type: string, options?: Intl.NumberFormatOptions) => format(options).formatToParts(n).find((p) => p.type === type)?.value
  const mark = part(1.5, "decimal", { minimumFractionDigits: 1 }) ?? "."
  return {
    mark,
    comma: part(1234567, "group") ?? ",",
    symbol: part(1, "currency")!,
    places: format().resolvedOptions().maximumFractionDigits ?? 2,
    name: (n: number) => part(n, "currency", { currencyDisplay: "name" })!,
    title: () => {
      const name = part(2, "currency", { currencyDisplay: "name" })!
      return name[0].toLocaleUpperCase(locale) + name.slice(1)
    },
    short: (n: number) => format({ minimumFractionDigits: 0 }).format(n),
    group: (digits: string) => new Intl.NumberFormat(locale).format(Number(digits)),
    words: (n: number) => {
      const unit = 10 ** (3 * Math.floor(Math.log10(n) / 3))
      const exact = Math.abs((Math.round((n / unit) * 100) / 100) * unit - n) < 0.001
      return `${exact ? "" : "About "}${new Intl.NumberFormat(locale, { notation: "compact", compactDisplay: "long", maximumFractionDigits: 2 }).format(n)}`
    },
  }
}

/** The amount is the subject. Its digits glide apart as commas appear, and large ones are said in words. */
export function MoneyField({ label, hint, error, value, onChange, currency = "USD", currencies = [], onCurrencyChange, min, max, locale = "en-US", disabled }: Props) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState("")
  const [left, setLeft] = useState(true)
  const read = reader(locale, currency)
  const number = (typed: string) => (/\d/.test(typed) ? Number(typed) : undefined)

  const kept = number(draft) === value ? draft : value === undefined ? "" : Number.isInteger(value) ? String(value) : value.toFixed(read.places)
  const [whole, cents] = kept.split(".")

  /** Digits with at most one dot, whatever was typed. */
  const clean = (typed: string) => {
    const [a, ...rest] = typed.replaceAll(read.mark, ".").split(".")
    const digits = a.replace(/^0+(?=\d)/, "").slice(0, 12)
    return rest.length && read.places ? `${digits || "0"}.${rest.join("").slice(0, read.places)}` : digits
  }
  const show = (typed: string) => {
    const [a, b] = typed.split(".")
    return `${a && read.group(a)}${b === undefined ? "" : read.mark + b}`
  }
  const text = show(kept)
  const parted: boolean[] = []
  for (const c of read.group(whole)) {
    if (/\d/.test(c)) parted.push(false)
    else parted[parted.length - 1] = true
  }

  const onType = (e: ChangeEvent<HTMLInputElement>) => {
    const typed = clean(respace(e, text, read.mark === "." ? /[\d.]/ : /[\d,]/, (t) => show(clean(t))))
    setDraft(typed)
    setLeft(false)
    if (number(typed) !== value) onChange(number(typed))
  }

  const over = value !== undefined && max !== undefined && value > max
  const under = value !== undefined && min !== undefined && value < min && left
  const problem = error ?? (over ? `The most is ${read.short(max)}.` : under ? `The least is ${read.short(min)}.` : undefined)

  const size = { fontSize: `clamp(24px, ${(172 / (text.length + read.symbol.length || 1)).toFixed(1)}cqi, 44px)` }
  const line = "flex h-14 items-center font-medium tracking-[-0.045em] tabular-nums transition-[font-size] duration-200 ease-out [font-kerning:none] motion-reduce:transition-none"
  const words = value !== undefined && value >= LARGE && read.words(value)
  const said = (
    <>
      {words && <span className="shrink-0 transition-opacity duration-300 motion-reduce:transition-none starting:opacity-0">{words}</span>}
      <Shared id={currency} className="overflow-hidden text-ellipsis">
        {words ? read.name(value) : read.title()}
      </Shared>
    </>
  )

  return (
    <Field id={id} label={label} hint={hint} error={problem} off={disabled}>
      <Surface block quiet view={open ? "open" : "rest"} label={`${label}: currency`} onDismiss={() => setOpen(false)}>
        {open ? (
          <div className="pt-3">
            <div className="@container px-6.5 pb-2">
              <div className={line} style={size}>
                <Shared id="amount" className="leading-14">
                  <span className="pr-[.12em] text-ink-muted">{read.symbol}</span>
                  {text || <span className="text-ink-muted">0</span>}
                </Shared>
              </div>
            </div>
            <SearchList
              label="Currency"
              searchLabel="Search currencies"
              options={currencies.map((c) => ({ value: c, label: reader(locale, c).title(), detail: c }))}
              value={currency}
              onPick={(to) => {
                onCurrencyChange?.(to)
                if (value !== undefined && !reader(locale, to).places) onChange(Math.round(value))
                setOpen(false)
              }}
            />
          </div>
        ) : (
          <div
            className={`cursor-text rounded-surface px-6.5 pt-3 pb-1.5 ${FIELD}`}
            onMouseDown={(e) => {
              if (e.target instanceof HTMLInputElement || (e.target as Element).closest("button")) return
              e.preventDefault()
              document.getElementById(id)?.focus()
            }}
          >
            <div className="@container">
              <div className={line} style={size}>
                <Shared id="amount" className="flex! w-full items-center leading-14">
                  <span className="pr-[.12em] text-on-ground-muted transition-colors duration-200 group-focus-within/field:text-ink-muted">{read.symbol}</span>
                  <span className="relative min-w-0 flex-1">
                    <span aria-hidden="true" className="flex">
                      {!text && <span className="text-on-ground-muted group-focus-within/field:text-ink-muted">0</span>}
                      {[...whole].map((d, i) => (
                        <span key={i} className="flex">
                          {d}
                          {i < whole.length - 1 && <Comma on={parted[i]}>{read.comma}</Comma>}
                        </span>
                      ))}
                      {cents !== undefined && read.mark + cents}
                    </span>
                    <input
                      id={id}
                      inputMode={read.places ? "decimal" : "numeric"}
                      autoComplete="off"
                      disabled={disabled}
                      aria-invalid={!!problem}
                      aria-describedby={noteId(id, { hint, error: problem })}
                      value={text}
                      onChange={onType}
                      onBlur={() => {
                        setLeft(true)
                        setDraft("")
                      }}
                      className="absolute inset-0 w-full bg-transparent outline-none [-webkit-text-fill-color:transparent] selection:bg-focus/35 disabled:cursor-not-allowed"
                    />
                  </span>
                </Shared>
              </div>
            </div>
            {currencies.length > 1 && !disabled ? (
              <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={false}
                aria-label={`Change the currency, ${read.title()}`}
                onClick={() => setOpen(true)}
                className="-ml-3.5 flex h-11 max-w-[calc(100%+28px)] cursor-pointer items-center gap-1 rounded-[22px] pr-2.5 pl-3.5 text-[16px] leading-6 tracking-[-0.015em] text-on-ground-muted transition-colors duration-150 outline-none group-focus-within/field:text-ink-muted hover:bg-current/8 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus motion-reduce:transition-none"
              >
                {said}
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden="true">
                  <path d="M8 10l4-4 4 4M8 14l4 4 4-4" />
                </svg>
              </button>
            ) : (
              <span className="flex h-11 items-center gap-1 text-[16px] leading-6 tracking-[-0.015em] text-on-ground-muted transition-colors duration-200 group-focus-within/field:text-ink-muted">{said}</span>
            )}
          </div>
        )}
      </Surface>
    </Field>
  )
}

/** Opens from nothing, so the digits after it slide instead of jumping. */
function Comma({ on, children }: { on: boolean; children: string }) {
  return (
    <span className={`inline-grid transition-[grid-template-columns,opacity] duration-220 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none ${on ? "grid-cols-[1fr]" : "grid-cols-[0fr] opacity-0"}`}>
      <span className="min-w-0 overflow-clip">{children}</span>
    </span>
  )
}
