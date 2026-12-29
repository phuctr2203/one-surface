"use client"

import { useEffect, useId, useRef, useState, type FormEvent } from "react"
import { Button } from "./button"
import { Flight } from "./flight"
import { Link } from "./link"

export type ContactMessage = { name: string; about: string; email: string }

export type ContactWay = {
  /** What it is good for: "Call us". */
  label: string
  /** The number, address, or email itself. */
  value: string
  href: string
}

export type OpenHours = {
  /** Where you are, as in "Europe/Zurich". */
  zone: string
  /** The same place in words: "Zurich". */
  place: string
  /** Seven days, Sunday first: [9, 17.5], or null when closed. */
  days: ([from: number, to: number] | null)[]
}

type Props = {
  /** Sends it. Throw when that fails. */
  onSend: (message: ContactMessage) => Promise<unknown>
  /** When people hear back: "before noon tomorrow". */
  reply: string
  /** Other ways to reach you. */
  ways?: ContactWay[]
  hours?: OpenHours
  /** The time to go by. Leave it out to use the real one. */
  now?: Date
}

const WEEK = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
const clock = (h: number) => `${Math.floor(h)}:${String(Math.round((h % 1) * 60)).padStart(2, "0")}`

/** What the clock shows where you are. */
function there(at: Date, zone: string) {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: zone, weekday: "long", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(at)
  const get = (type: string) => parts.find((p) => p.type === type)!.value
  return { day: WEEK.indexOf(get("weekday")), hour: Number(get("hour")) + Number(get("minute")) / 60 }
}

/** Says if anyone is there right now, with the day drawn as one line. */
function OpenNow({ hours, now }: { hours: OpenHours; now?: Date }) {
  const [ticking, setTicking] = useState<Date>()
  useEffect(() => {
    setTicking(new Date())
    const timer = setInterval(() => setTicking(new Date()), 30000)
    return () => clearInterval(timer)
  }, [])

  const at = now ?? ticking
  if (!at) return <div className="h-31" />
  const { day, hour } = there(at, hours.zone)
  const today = hours.days[day]
  const open = !!today && hour >= today[0] && hour < today[1]
  const ahead = [0, 1, 2, 3, 4, 5, 6, 7].find((n) => {
    const d = hours.days[(day + n) % 7]
    return d && (n > 0 || hour < d[0])
  })
  const next = ahead === undefined ? undefined : hours.days[(day + ahead) % 7]!
  const when = ahead === 0 ? "today" : ahead === 1 ? "tomorrow" : ahead !== undefined && WEEK[(day + ahead) % 7]
  const share = (h: number) => `${(h / 24) * 100}%`

  return (
    <div>
      <p className="text-[28px] leading-9 font-medium tracking-[-0.045em]">{open ? "We are open now" : "We are closed now"}</p>
      <p className="text-[16px] leading-6 tracking-[-0.015em] text-on-ground-muted">{open ? `Until ${clock(today[1])}, ${hours.place} time` : next ? `Open ${when} at ${clock(next[0])}, ${hours.place} time` : ""}</p>
      <div aria-hidden="true" className="relative mt-5 h-2 rounded-full bg-quiet">
        {today && <span className="absolute inset-y-0 rounded-full bg-on-ground-muted" style={{ left: share(today[0]), right: `calc(100% - ${share(today[1])})` }} />}
        <span className={`absolute top-1/2 size-4 -translate-1/2 rounded-full outline-4 outline-ground ${open ? "bg-on-ground" : "bg-on-ground-muted"}`} style={{ left: share(hour) }} />
      </div>
      <div aria-hidden="true" className="relative mt-3 h-5 text-[14px] leading-5 tracking-[-0.01em] text-on-ground-muted tabular-nums">
        {today ? (
          today.map((h) => (
            <span key={h} className="absolute -translate-x-1/2" style={{ left: share(h) }}>
              {clock(h)}
            </span>
          ))
        ) : (
          <span>Nobody is in on {WEEK[day]}</span>
        )}
      </div>
    </div>
  )
}

const blanks = [
  { key: "name", lead: "Hello, I'm", end: "", hint: "your name", label: "Your name", fix: "your name", auto: "name" },
  { key: "about", lead: " and I'd like to talk about", end: ".", hint: "what it is about", label: "What it is about", fix: "what it is about", auto: "off" },
  { key: "email", lead: " Please write to me at", end: ".", hint: "you@company.com", label: "Your email", fix: "your full email, like you@company.com", auto: "email" },
] as const

const list = new Intl.ListFormat("en")
const BLANK = "mx-[.08em] inline-block max-w-full rounded-inner px-[.35em] py-[.05em] align-baseline leading-[1.25]"

/** A message written as one sentence. Fill in the blanks and send it, and your own words move into the answer. */
export function ContactSection({ onSend, reply, ways = [], hours, now }: Props) {
  const id = useId()
  const [message, setMessage] = useState<ContactMessage>({ name: "", about: "", email: "" })
  const [step, setStep] = useState<"write" | "busy" | "sent" | "failed">("write")
  const [missing, setMissing] = useState<(keyof ContactMessage)[]>([])
  const [height, setHeight] = useState<number>()
  const form = useRef<HTMLFormElement>(null)
  const after = useRef<HTMLParagraphElement>(null)
  const from = useRef("")
  const fixed = step === "busy" || step === "sent"

  // The blank people pressed Enter in went away while it was sent.
  useEffect(() => {
    if (step === "failed" && document.activeElement === document.body) form.current!.querySelector<HTMLElement>(`[name="${from.current}"]`)?.focus()
  }, [step])

  const send = async (e: FormEvent) => {
    e.preventDefault()
    if (step === "busy") return
    from.current = document.activeElement?.getAttribute("name") ?? ""
    const wrong = blanks.map((b) => b.key).filter((k) => (k === "email" ? !/^\S+@\S+\.\S+$/.test(message.email.trim()) : !message[k].trim()))
    setMissing(wrong)
    if (wrong.length) return form.current!.querySelector<HTMLElement>(`[name=${wrong[0]}]`)!.focus()
    setHeight(form.current!.offsetHeight)
    setStep("busy")
    try {
      await onSend(message)
      setStep("sent")
      after.current?.focus({ preventScroll: true })
    } catch {
      setStep("failed")
    }
  }

  const said = (key: keyof ContactMessage) => (
    <span className="font-medium wrap-anywhere text-on-ground">{message[key].trim()}</span>
  )

  return (
    <div className="@container w-full">
      <div className="grid gap-x-16 gap-y-16 @4xl:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]">
        <form ref={form} noValidate onSubmit={send} style={{ minHeight: fixed ? height : undefined }} className="flex flex-col items-start">
          <div ref={after} tabIndex={-1} role={step === "sent" ? "status" : undefined} className="w-full text-[clamp(28px,5.6cqw,48px)] leading-[1.55] font-medium tracking-[-0.045em] text-on-ground-muted outline-none">
            <Flight by="word" when={step === "sent"}>
              {step === "sent" ? (
                <span className="block leading-[1.15]">
                  <span className="text-on-ground">Thank you, {said("name")}.</span> We have your words about {said("about")} and write to {said("email")} {reply}.
                </span>
              ) : (
                blanks.map((b) => (
                  <span key={b.key}>
                    {b.lead}{" "}
                    <span className="whitespace-nowrap *:whitespace-normal">
                      {fixed ? (
                        <span className={`${BLANK} text-on-ground`}>{message[b.key].trim()}</span>
                      ) : (
                        <input
                          name={b.key}
                          type={b.key === "email" ? "email" : "text"}
                          aria-label={b.label}
                          aria-invalid={missing.includes(b.key)}
                          aria-describedby={missing.length ? `${id}-note` : undefined}
                          autoComplete={b.auto}
                          placeholder={b.hint}
                          size={Math.max(b.hint.length, message[b.key].length)}
                          value={message[b.key]}
                          onChange={(e) => {
                            setMessage({ ...message, [b.key]: e.target.value })
                            setMissing(missing.filter((m) => m !== b.key))
                          }}
                          className={`${BLANK} field-sizing-content bg-quiet text-on-ground transition-[background-color,color] duration-200 outline-2 -outline-offset-2 outline-transparent placeholder:text-on-ground-muted focus:bg-surface focus:text-ink focus:placeholder:text-ink-muted aria-invalid:not-focus:outline-on-ground-alert autofill:[-webkit-text-fill-color:currentColor] autofill:[transition:background-color_99999s] motion-reduce:transition-none`}
                        />
                      )}
                      {b.end}
                    </span>
                  </span>
                ))
              )}
            </Flight>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
            {step === "sent" ? (
              <Button
                look="quiet"
                onClick={() => {
                  setMessage({ ...message, about: "" })
                  setStep("write")
                }}
              >
                Write another
              </Button>
            ) : (
              <Button look="bright" type="submit" busy={step === "busy"}>
                {step === "failed" ? "Send again" : "Send"}
              </Button>
            )}
            <p id={`${id}-note`} role={missing.length || step === "failed" ? "alert" : undefined} className={`max-w-96 text-[16px] leading-6 tracking-[-0.015em] text-pretty ${missing.length || step === "failed" ? "text-on-ground-alert" : "text-on-ground-muted"}`}>
              {missing.length
                ? `Still missing: ${list.format(blanks.filter((b) => missing.includes(b.key)).map((b) => b.fix))}.`
                : step === "failed"
                  ? "That didn't go through. Your words are still here."
                  : step === "sent"
                    ? ""
                    : `We answer ${reply}.`}
            </p>
          </div>
        </form>
        {(ways.length > 0 || hours) && (
          <div className="grid content-start gap-10 @2xl:grid-cols-2 @4xl:grid-cols-1">
            {hours && <OpenNow hours={hours} now={now} />}
            {ways.length > 0 && (
              <ul>
                {ways.map((w) => (
                  <li key={w.href} className="border-t border-on-ground/12 last:border-b">
                    <Link href={w.href} className="group flex min-h-16 items-center justify-between gap-6 rounded-lg py-3 text-[16px] leading-6 tracking-[-0.015em] outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-focus">
                      <span className="text-on-ground-muted">{w.label}</span>
                      <span className="text-right font-medium wrap-anywhere group-hover:underline group-hover:underline-offset-4">{w.value}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
