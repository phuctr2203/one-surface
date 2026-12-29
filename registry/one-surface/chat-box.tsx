"use client"

import { useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { Button } from "./button"
import { FIELD, INPUT } from "./field"
import { isStill } from "./motion"

export type ChatMessage = {
  id: string
  /** "me" is the person typing. */
  from: "me" | "them"
  text: string
  /** Shown above the message when several people talk. */
  name?: string
  /** Writing is still arriving. Failed was not sent. */
  state?: "writing" | "failed"
}

type Props = {
  messages: ChatMessage[]
  onSend: (text: string) => void
  /** Set while an answer is being written. The send button becomes stop. */
  busy?: boolean
  onStop?: () => void
  onRetry?: (message: ChatMessage) => void
  /** What to type: "Ask about your invoices". */
  placeholder?: string
  /** Questions to start with, shown while empty. */
  starters?: string[]
  /** Shown above the starters while empty. */
  title?: string
  /** Draws the text of a message, such as Markdown. */
  draw?: (message: ChatMessage) => ReactNode
  className?: string
}

/** A conversation with a person or an AI. Fills its container, so give that a height. */
export function ChatBox({ messages, onSend, busy, onStop, onRetry, placeholder = "Write a message", starters = [], title = "Ask anything", draw = (m) => m.text, className = "" }: Props) {
  const [text, setText] = useState("")
  const [away, setAway] = useState(false)
  const log = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const stuck = useRef(true)
  const top = useRef(0)
  const last = messages.at(-1)

  const toEnd = (smooth: boolean) => log.current!.scrollTo({ top: log.current!.scrollHeight, behavior: smooth && !isStill() ? "smooth" : "instant" })

  useLayoutEffect(() => {
    if (log.current!.scrollTop < top.current - 1) stuck.current = false
    if (last?.from === "me") stuck.current = true
    if (stuck.current) toEnd(false)
    else setAway(true)
    top.current = log.current!.scrollTop
  }, [messages.length, last?.text, last?.state])

  const send = (words: string) => {
    if (!words.trim() || busy) return
    onSend(words.trim())
    setText("")
    input.current?.focus()
  }

  const round = "grid size-11 shrink-0 cursor-pointer place-items-center rounded-full bg-on-ground text-ground transition-[background-color,color,opacity,scale] duration-200 outline-none group-focus-within/field:bg-ink group-focus-within/field:text-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus active:scale-95 aria-disabled:cursor-not-allowed aria-disabled:opacity-35 aria-disabled:active:scale-100 motion-reduce:transition-none"

  return (
    <div className={`@container flex h-full min-h-0 w-full flex-col ${className}`}>
      <div className="relative min-h-0 flex-1">
        <div
          ref={log}
          role="log"
          aria-label="Conversation"
          tabIndex={0}
          onScroll={(e) => {
            const el = e.currentTarget
            const up = el.scrollTop < top.current - 1
            stuck.current = !up && el.scrollHeight - el.scrollTop - el.clientHeight < 48
            top.current = el.scrollTop
            if (stuck.current) setAway(false)
          }}
          className="flex h-full flex-col overflow-y-auto rounded-lg [scrollbar-color:var(--on-ground-muted)_transparent] [scrollbar-width:thin] outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus"
        >
          {!messages.length && (
            <div className="mt-auto pb-3">
              <p className="text-[clamp(40px,11cqw,72px)] leading-none font-medium tracking-[-0.06em] text-balance">{title}</p>
              {starters.length > 0 && (
                <ul className="mt-8">
                  {starters.map((s) => (
                    <li key={s} className="border-t border-on-ground/12">
                      <button
                        type="button"
                        onClick={() => send(s)}
                        className="min-h-12 w-full cursor-pointer rounded-lg py-3 text-left text-[16px] leading-6 tracking-[-0.015em] text-on-ground-muted transition-colors duration-150 outline-none hover:text-on-ground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus"
                      >
                        {s}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
          <div className={messages.length ? "mt-auto flex flex-col gap-6 pb-6" : "hidden"}>
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex max-w-full flex-col transition-[opacity,translate] duration-400 ease-out motion-reduce:transition-none starting:translate-y-6 starting:opacity-0 ${m.from === "me" ? "items-end pl-[15%]" : "items-start pr-[8%]"}`}
              >
                <span className={m.name ? "pb-1 text-[14px] leading-5 tracking-[-0.01em] text-on-ground-muted" : "sr-only"}>{m.name ?? (m.from === "me" ? "You" : "Answer")}</span>
                <div className={`max-w-full text-[16px] leading-6 tracking-[-0.015em] whitespace-pre-wrap wrap-anywhere ${m.from === "me" ? "rounded-surface bg-quiet px-5 py-3" : ""} ${m.state === "failed" ? "text-on-ground-muted" : ""}`}>
                  {draw(m)}
                  {m.state === "writing" && <span aria-hidden="true" className="ml-1 inline-block h-4.5 w-2 translate-y-0.5 animate-pulse rounded-xs bg-on-ground motion-reduce:animate-none" />}
                </div>
                {m.state === "failed" && (
                  <p role="alert" className="flex flex-wrap items-center justify-end gap-x-3 text-[14px] leading-5 tracking-[-0.01em] text-on-ground-alert">
                    This didn't send.
                    {onRetry && (
                      <button type="button" onClick={() => onRetry(m)} className="h-11 min-w-11 cursor-pointer rounded-lg px-1 font-medium text-on-ground outline-none hover:underline hover:underline-offset-4 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus">
                        Try again
                      </button>
                    )}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
        {away && (
          <div className="absolute inset-x-0 bottom-3 flex justify-center">
            <Button
              look="bright"
              onClick={() => {
                toEnd(true)
                log.current!.focus({ preventScroll: true })
              }}
            >
              Newer messages
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 5v14M6 13l6 6 6-6" />
              </svg>
            </Button>
          </div>
        )}
      </div>
      <div className={`flex items-end gap-2 rounded-surface p-2 ${FIELD}`}>
        <textarea
          ref={input}
          rows={1}
          aria-label={placeholder}
          placeholder={placeholder}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return
            e.preventDefault()
            send(text)
          }}
          className={`max-h-48 resize-none py-2.5 pl-3.5 field-sizing-content [scrollbar-width:thin] ${INPUT}`}
        />
        {busy && onStop ? (
          <button type="button" aria-label="Stop" onClick={onStop} className={round}>
            <span className="size-3.5 rounded-[3px] bg-current" />
          </button>
        ) : (
          <button type="button" aria-label="Send" aria-disabled={!text.trim() || busy} onClick={() => send(text)} className={round}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 19V5M6 11l6-6 6 6" />
            </svg>
          </button>
        )}
      </div>
    </div>
  )
}
