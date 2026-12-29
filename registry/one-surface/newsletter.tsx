"use client"

import { useEffect, useId, useRef, useState, type FormEvent } from "react"
import { Button, Tick } from "./button"
import { INPUT } from "./field"
import { Flight } from "./flight"
import { told } from "./told"

type Props = {
  /** Why people would want it, in up to eight words. */
  title: string
  /** How often it comes: "One mail on the first Tuesday of the month". */
  often: string
  /** The last one you sent, as proof. */
  last: { subject: string; date: string }
  /** The day the next one goes out: "Jan 5". */
  next: string
  /** Throw when it fails. */
  onJoin: (email: string) => Promise<unknown>
}

const ROW = "flex w-full items-center gap-4 pr-3 pl-6.5 text-[16px] leading-6 tracking-[-0.015em]"

/** One line and one field, on top of the last mail you sent. The field becomes the next mail in that list. */
export function Newsletter({ title, often, last, next, onJoin }: Props) {
  const id = useId()
  const [email, setEmail] = useState("")
  const [step, setStep] = useState<"rest" | "busy" | "done">("rest")
  const [problem, setProblem] = useState<string>()
  const field = useRef<HTMLInputElement>(null)
  const box = useRef<HTMLDivElement>(null)

  // The field went away while it was sent. After a failure, people who pressed Enter in it go on there.
  useEffect(() => {
    if (step === "rest" && problem && document.activeElement === document.body) field.current!.focus()
  }, [step, problem])

  const join = async (e: FormEvent) => {
    e.preventDefault()
    if (step === "busy") return
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setProblem("Type your full email, like you@company.com.")
      return field.current!.focus()
    }
    setProblem(undefined)
    setStep("busy")
    try {
      await onJoin(email.trim())
      box.current?.focus({ preventScroll: true })
      setStep("done")
    } catch {
      setStep("rest")
      setProblem("We couldn't add you just now. Your email is still here, so try again.")
    }
  }

  return (
    <div className="@container w-full">
      <h2 className="max-w-[14em] text-[clamp(36px,6cqw,64px)] leading-none font-medium tracking-[-0.055em] text-balance wrap-anywhere">{title}</h2>
      <form noValidate onSubmit={join} className="mt-12 max-w-200">
        <div
          ref={box}
          tabIndex={-1}
          className={`${ROW} h-17 rounded-surface transition-colors duration-300 outline-2 -outline-offset-2 outline-transparent motion-reduce:transition-none ${step === "rest" ? "group/field bg-quiet text-on-ground focus-within:bg-surface focus-within:text-ink" : "bg-surface text-ink"} ${problem ? "not-focus-within:outline-on-ground-alert" : ""}`}
        >
          {step === "rest" ? (
            <input
              ref={field}
              type="email"
              name="email"
              autoComplete="email"
              aria-label="Your email"
              aria-invalid={!!problem}
              aria-describedby={`${id}-note`}
              placeholder="you@company.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                setProblem(undefined)
              }}
              className={`h-full ${INPUT}`}
            />
          ) : (
            <div ref={step === "done" ? told : undefined} className="min-w-0 flex-1">
              <Flight by="word" when={step}>
                {step === "done" ? (
                  <span className="flex min-w-0 items-center gap-2.5">
                    <Tick />
                    <span className="min-w-0 truncate">
                      Next one goes to <span className="font-medium @max-md:block @max-md:truncate">{email.trim()}</span>
                    </span>
                  </span>
                ) : (
                  <span className="block truncate">{email.trim()}</span>
                )}
              </Flight>
            </div>
          )}
          {step === "done" ? (
            <span className="shrink-0 pr-3.5 text-ink-muted transition-opacity delay-300 duration-300 motion-reduce:transition-none starting:opacity-0">{next}</span>
          ) : (
            <Button type="submit" busy={step === "busy"} className="bg-surface! text-ink! group-focus-within/field:bg-ink! group-focus-within/field:text-surface! aria-busy:bg-ink! aria-busy:text-surface!">
              Join
            </Button>
          )}
        </div>
        <div className={`${ROW} items-baseline! border-b border-on-ground/12 py-5 pr-6.5!`}>
          <p className="min-w-0 flex-1">
            <span className="text-on-ground-muted">The last one: </span>
            <span className="font-medium">{last.subject}</span>
          </p>
          <span className="shrink-0 text-on-ground-muted">{last.date}</span>
        </div>
        <p id={`${id}-note`} role={problem ? "alert" : undefined} className={`px-6.5 pt-4 text-[14px] leading-5 tracking-[-0.01em] text-pretty ${problem ? "text-on-ground-alert" : "text-on-ground-muted"}`}>
          {problem ?? `${often}. Every mail has a way out.`}
        </p>
      </form>
    </div>
  )
}
