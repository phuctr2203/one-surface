"use client"

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react"
import { Button, Spinner } from "./button"
import { CodeField } from "./code-field"
import { PasswordField } from "./password-field"
import { TextField } from "./text-field"
import { tell, told } from "./told"

/** Resolve with nothing when it worked, or with what went wrong and how to fix it. */
type Answer = Promise<string | void>

type Props = {
  product: string
  /** Sends a code to the email. Give this with onCode, or give onPassword instead. Without either, only the other ways are shown. */
  onSendCode?: (email: string) => Answer
  onCode?: (email: string, code: string) => Answer
  onPassword?: (email: string, password: string) => Answer
  /** Other ways in, such as Google. */
  others?: { label: string; icon?: ReactNode; onSelect: () => void }[]
  /** Under the form: a link to sign up or reset a password. */
  children?: ReactNode
}

/** Signs in with an emailed code or a password, one question at a time in the same place. */
export function SignIn({ product, onSendCode, onCode, onPassword, others = [], children }: Props) {
  const byEmail = !!(onSendCode || onPassword)
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [code, setCode] = useState("")
  const [asked, setAsked] = useState(false)
  const [busy, setBusy] = useState<"Checking" | "Sending">()
  const [problem, setProblem] = useState<{ at: "email" | "password" | "code"; text: string }>()
  /** No answer came back. That is nobody's typing mistake, so it stands by itself, with the way to do it again. */
  const [lost, setLost] = useState<() => void>()
  const [sent, setSent] = useState(false)
  const form = useRef<HTMLFormElement>(null)
  const was = useRef(asked)

  useEffect(() => {
    if (was.current !== asked) form.current?.querySelector("input")?.focus()
    was.current = asked
  }, [asked])
  useEffect(() => {
    if (problem) form.current?.querySelector<HTMLElement>(`input[aria-invalid=true]`)?.focus()
  }, [problem])
  // The links went away while it ran. People go on in the field.
  useEffect(() => {
    if (!busy && asked && document.activeElement === document.body) form.current?.querySelector<HTMLElement>("input:not(:disabled)")?.focus()
  }, [busy])

  const ask = async (at: "email" | "password" | "code", work: () => Answer | undefined, then?: () => void, doing: "Checking" | "Sending" = "Checking") => {
    setProblem(undefined)
    setLost(undefined)
    setBusy(doing)
    let text: string | void
    try {
      text = await work()
    } catch {
      setBusy(undefined)
      return setLost(() => () => ask(at, work, then, doing))
    }
    setBusy(undefined)
    if (!text) return then?.()
    if (at === "code") setCode("")
    setProblem({ at, text })
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    if (!/^\S+@\S+\.\S+$/.test(email)) return setProblem({ at: "email", text: "Type your full email, like you@company.com." })
    if (onPassword) {
      if (!password) return setProblem({ at: "password", text: "Type your password." })
      return ask("password", () => onPassword(email, password))
    }
    ask("email", () => onSendCode?.(email), () => setAsked(true))
  }

  const noAnswer = lost && (
    <p role="alert" className="text-[16px] leading-6 tracking-[-0.015em] text-pretty text-on-ground-alert">
      No answer came back. Check your connection and try again.
    </p>
  )
  const error = (at: string) => (problem?.at === at ? problem.text : undefined)
  const quietLink =
    "-mx-1 inline-flex h-11 cursor-pointer items-center rounded-lg px-1 text-[16px] leading-6 font-medium tracking-[-0.015em] outline-none hover:underline hover:underline-offset-4 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus"

  return (
    <div className="@container w-full max-w-96">
      <div key={String(asked)} className="transition-[opacity,translate] duration-400 ease-out motion-reduce:transition-none starting:translate-y-3 starting:opacity-0">
        <h1 className="text-[clamp(40px,13cqw,52px)] leading-none font-medium tracking-[-0.06em] text-balance">{asked ? "Check your email" : `Sign in to ${product}`}</h1>
        {asked ? (
          <form ref={form} onSubmit={(e) => e.preventDefault()} className="mt-8">
            <p className="mb-6 text-[16px] leading-6 tracking-[-0.015em] text-on-ground-muted">
              We sent a code to <span className="font-medium wrap-anywhere text-on-ground">{email}</span>. It works for ten minutes.
            </p>
            <CodeField
              label="Code"
              value={code}
              error={error("code")}
              onChange={(c) => {
                setCode(c)
                setProblem(undefined)
                setLost(undefined)
              }}
              onComplete={(c) => ask("code", () => onCode?.(email, c))}
              disabled={!!busy}
            />
            {noAnswer && <div className="mt-4">{noAnswer}</div>}
            <div className="mt-4 flex min-h-11 flex-wrap items-center gap-x-6">
              {busy ? (
                <span ref={told} className="flex items-center gap-2.5 text-[16px] leading-6 tracking-[-0.015em] text-on-ground-muted">
                  <Spinner /> {busy}
                </span>
              ) : (
                <>
                  {lost && (
                    <button type="button" className={quietLink} onClick={lost}>
                      Try again
                    </button>
                  )}
                  <button
                    type="button"
                    className={quietLink}
                    onClick={() =>
                      ask(
                        "code",
                        () => onSendCode?.(email),
                        () => {
                          setSent(true)
                          setCode("")
                          tell("We sent a new code.")
                        },
                        "Sending",
                      )
                    }
                  >
                    {sent ? "Sent. Send another" : "Send a new code"}
                  </button>
                  <button
                    type="button"
                    className={quietLink}
                    onClick={() => {
                      setAsked(false)
                      setCode("")
                      setSent(false)
                      setProblem(undefined)
                      setLost(undefined)
                    }}
                  >
                    Use another email
                  </button>
                </>
              )}
            </div>
          </form>
        ) : (
          <form ref={form} noValidate onSubmit={submit} className="mt-8 flex flex-col gap-5">
            {byEmail && (
              <TextField
                label="Email"
                type="email"
                name="email"
                autoComplete="username"
                value={email}
                error={error("email")}
                onChange={(e) => {
                  setEmail(e.target.value)
                  setProblem(undefined)
                  setLost(undefined)
                }}
              />
            )}
            {onPassword && (
              <PasswordField
                label="Password"
                name="password"
                value={password}
                error={error("password")}
                onChange={(p) => {
                  setPassword(p)
                  setProblem(undefined)
                }}
              />
            )}
            {noAnswer}
            {byEmail && (
              <Button look="bright" type="submit" busy={!!busy} className="mt-1 w-full">
                {onPassword ? "Sign in" : "Email me a code"}
              </Button>
            )}
            {others.length > 0 && (
              <div className={`flex flex-col gap-1.5 ${byEmail ? "border-t border-on-ground/12 pt-5" : ""}`}>
                {others.map((o) => (
                  <Button key={o.label} look="quiet" className="w-full" onClick={o.onSelect}>
                    {o.icon}
                    {o.label}
                  </Button>
                ))}
              </div>
            )}
          </form>
        )}
      </div>
      {children && <div className="mt-6 text-[16px] leading-6 tracking-[-0.015em] text-on-ground-muted">{children}</div>}
    </div>
  )
}
