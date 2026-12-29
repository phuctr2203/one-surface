"use client"

import { useId, useState, type ChangeEvent } from "react"
import { Field, FIELD, INPUT, noteId, type FieldProps } from "./field"
import { respace } from "./respace"
import { SearchList } from "./search-list"
import { Shared, Surface } from "./surface"

type Country = { value: string; label: string; dial: string; groups: number[]; zero?: boolean }

/** Name, code, how a mobile number is spaced, and whether people write a 0 first at home. */
const countries: Country[] = (
  [
    ["AU", "Australia", "61", [3, 3, 3], true],
    ["AT", "Austria", "43", [3, 3, 4], true],
    ["BE", "Belgium", "32", [3, 2, 2, 2], true],
    ["BR", "Brazil", "55", [2, 5, 4]],
    ["CA", "Canada", "1", [3, 3, 4]],
    ["CN", "China", "86", [3, 4, 4]],
    ["DK", "Denmark", "45", [2, 2, 2, 2]],
    ["FI", "Finland", "358", [2, 3, 4], true],
    ["FR", "France", "33", [1, 2, 2, 2, 2], true],
    ["DE", "Germany", "49", [3, 4, 4], true],
    ["IN", "India", "91", [5, 5]],
    ["IE", "Ireland", "353", [2, 3, 4], true],
    ["IT", "Italy", "39", [3, 3, 4]],
    ["JP", "Japan", "81", [2, 4, 4], true],
    ["MX", "Mexico", "52", [2, 4, 4]],
    ["NL", "Netherlands", "31", [1, 4, 4], true],
    ["NO", "Norway", "47", [3, 2, 3]],
    ["PL", "Poland", "48", [3, 3, 3]],
    ["PT", "Portugal", "351", [3, 3, 3]],
    ["SG", "Singapore", "65", [4, 4]],
    ["ES", "Spain", "34", [3, 2, 2, 2]],
    ["SE", "Sweden", "46", [2, 3, 2, 2], true],
    ["CH", "Switzerland", "41", [2, 3, 2, 2], true],
    ["AE", "United Arab Emirates", "971", [2, 3, 4], true],
    ["GB", "United Kingdom", "44", [4, 6], true],
    ["US", "United States", "1", [3, 3, 4]],
    ["VN", "Vietnam", "84", [2, 3, 2, 2], true],
  ] as [string, string, string, number[], boolean?][]
).map(([value, label, dial, groups, zero]) => ({ value, label, dial, groups, zero }))

const options = countries.map((c) => ({ value: c.value, label: c.label, detail: `+${c.dial}` }))

/** Without a country, the digits hold the whole number, code included. */
type Typed = { country?: string; digits: string }

const find = (code?: string) => countries.find((c) => c.value === code)

const space = (digits: string, { groups, zero }: Country) => {
  let from = 0
  const first = zero && digits[0] === "0" ? 1 : 0
  const parts = groups.map((n, i) => digits.slice(from, i === groups.length - 1 ? undefined : (from += n + (i ? 0 : first))))
  return parts.filter(Boolean).join(" ")
}

const whole = ({ country, digits }: Typed) => {
  const c = find(country)
  if (!digits) return ""
  return c ? `+${c.dial}${c.zero ? digits.replace(/^0/, "") : digits}` : `+${digits}`
}

/** Reads a number that starts with its country code. */
const read = (text: string, usual?: string): Typed => {
  const digits = text.replace(/\D/g, "").replace(/^00/, "").slice(0, 15)
  const fits = countries.filter((c) => digits.startsWith(c.dial))
  const c = fits.find((x) => x.value === usual) ?? fits.at(-1)
  return c ? { country: c.value, digits: digits.slice(c.dial.length).replace(c.zero ? /^0/ : /^$/, "") } : { digits }
}

type Props = FieldProps & {
  /** The full number as "+84901234567", or "" when empty. */
  value: string
  onChange: (value: string) => void
  /** Country to begin with, as two letters. */
  country?: string
  name?: string
  disabled?: boolean
}

/** The country is part of the field, and the blanks show how much of the number is still to come. */
export function PhoneField({ label, hint, error, value, onChange, country = "US", name, disabled }: Props) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [own, setOwn] = useState<Typed>(() => (value ? read(value, country) : { country, digits: "" }))
  const now = whole(own) === value ? own : value ? read(value, own.country) : { country: own.country ?? country, digits: "" }

  const c = find(now.country)
  const text = c ? space(now.digits, c) : `+${now.digits}`
  const short = c ? c.groups.reduce((a, b) => a + b, c.zero && now.digits[0] === "0" ? 1 : 0) - now.digits.length : 0
  const blanks = c && short > 0 && !disabled ? space(now.digits + "1".repeat(short), c).slice(text.length) : ""

  const set = (to: Typed) => {
    setOwn(to)
    if (whole(to) !== value) onChange(whole(to))
  }

  const onType = (e: ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.trim()
    if (/^(\+|00)/.test(raw)) return set(read(raw, now.country))
    if (!c) return set(raw ? { digits: raw.replace(/\D/g, "") } : { country, digits: "" })
    const most = 15 - c.dial.length
    set({ country: c.value, digits: respace(e, text, /\d/, (t) => space(t.slice(0, most), c)).slice(0, most) })
  }

  return (
    <Field id={id} label={label} hint={hint} error={error} off={disabled}>
      <Surface block quiet view={open ? "open" : "rest"} label={`${label}: country`} onDismiss={() => setOpen(false)}>
        {open ? (
          <div className="pt-3">
            <SearchList
              label="Country"
              searchLabel="Search countries"
              carry="detail"
              options={options}
              value={now.country}
              onPick={(to) => {
                set({ country: to, digits: c ? now.digits : "" })
                setOpen(false)
              }}
            />
          </div>
        ) : (
          <div className={`flex h-12 items-center rounded-surface p-0.5 ${FIELD}`}>
            <button
              type="button"
              disabled={disabled}
              aria-haspopup="listbox"
              aria-expanded={false}
              aria-label={c ? `Country: ${c.label}, +${c.dial}` : "Country: not in the list"}
              onClick={() => setOpen(true)}
              className="flex h-11 min-w-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-[22px] pr-3 pl-4.5 text-[16px] leading-6 tracking-[-0.015em] tabular-nums transition-colors duration-150 outline-none not-disabled:hover:bg-current/8 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus disabled:cursor-not-allowed motion-reduce:transition-none"
            >
              {c && (
                <span key={c.value} className="transition-[opacity,translate] duration-300 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none starting:-translate-y-2 starting:opacity-0">
                  <Shared id={c.value}>+{c.dial}</Shared>
                </span>
              )}
              {!disabled && (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-on-ground-muted group-focus-within/field:text-ink-muted" aria-hidden="true">
                  <path d="M8 10l4-4 4 4M8 14l4 4 4-4" />
                </svg>
              )}
            </button>
            <span className="relative flex h-full min-w-0 flex-1 items-center pr-4.5 pl-1">
              <input
                id={id}
                data-autofocus=""
                type="tel"
                name={name}
                autoComplete="tel"
                disabled={disabled}
                aria-invalid={!!error}
                aria-describedby={noteId(id, { hint, error })}
                value={now.digits || !c ? text : ""}
                onChange={onType}
                className={`h-full w-full tabular-nums ${INPUT}`}
              />
              <span aria-hidden="true" className="pointer-events-none absolute left-1 flex text-[16px] leading-6 tracking-[-0.015em] whitespace-pre text-on-ground-muted tabular-nums group-focus-within/field:text-ink-muted">
                <span className="invisible">{text}</span>
                {[...blanks].map((b, i) =>
                  b === " " ? (
                    <span key={i}> </span>
                  ) : (
                    <span key={i} className="relative">
                      <span className="invisible">0</span>
                      <span className="absolute inset-x-px bottom-1 h-0.5 rounded-full bg-current" />
                    </span>
                  ),
                )}
              </span>
            </span>
          </div>
        )}
      </Surface>
    </Field>
  )
}
