"use client"

import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from "react"
import { Button, Tick } from "./button"
import { told } from "./told"
import { useTask } from "./use-task"

type Props = {
  /** What it is, such as "Project name". */
  label: string
  value: string
  /** Saves the new text. Throw to say that it failed. */
  onSave: (value: string) => Promise<unknown>
  /** Return how to fix the text, or undefined when it is fine. */
  check?: (value: string) => string | undefined
  /** Allows several lines. Enter then starts a new line, and Ctrl Enter saves. */
  lines?: boolean
  /** Shown when there is no text yet, such as "Add a note". */
  placeholder?: string
  /** What to say when it fails, and what is still safe. */
  failedLabel?: string
}

type Room = { width: number; height: number; most: number; fromEnd: boolean }

/** Wide enough for both buttons. */
const LEAST = 184
/** The room after the words, as in pr-7. */
const PENCIL = 28

function caretAt(x: number, y: number) {
  const spot = document.caretPositionFromPoint?.(x, y)
  return spot?.offsetNode.nodeType === Node.TEXT_NODE ? spot.offset : undefined
}

/** Text that is its own field. The letters never move: the surface grows around them, and they stay where they are read. */
export function InlineEdit({ label, value, onSave, check, lines, placeholder = "Add text", failedLabel = "That didn't save. Your text is still here." }: Props) {
  const id = useId()
  const { step, setStep, run } = useTask(1100)
  const [draft, setDraft] = useState(value)
  const [wrong, setWrong] = useState<string>()
  const [room, setRoom] = useState<Room>()
  const [below, setBelow] = useState(0)
  const host = useRef<HTMLSpanElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const row = useRef<HTMLSpanElement>(null)
  const caret = useRef<number>(undefined)
  const held = useRef(false)

  const open = step !== "rest"
  const editing = step === "open" || step === "failed"
  const text = open ? draft : value
  const note = wrong ?? (step === "failed" ? failedLabel : undefined)

  const start = (e: MouseEvent<HTMLButtonElement>) => {
    const own = host.current!.getBoundingClientRect()
    const parent = host.current!.parentElement!
    const style = getComputedStyle(parent)
    const right = parent.getBoundingClientRect().right - parseFloat(style.paddingRight) - parseFloat(style.borderRightWidth)
    e.currentTarget.style.pointerEvents = "none"
    caret.current = e.detail && value ? caretAt(e.clientX, e.clientY) : undefined
    e.currentTarget.style.pointerEvents = ""
    const fromEnd = right - own.left < LEAST
    setRoom({ width: own.width, height: own.height, fromEnd, most: (fromEnd ? own.right - 32 : Math.max(own.width, right - own.left)) - PENCIL })
    setDraft(value)
    setWrong(undefined)
    setStep("open")
  }

  const save = () => {
    const next = lines ? draft.trimEnd() : draft.trim()
    if (next === value) return setStep("rest")
    const problem = check?.(next)
    setWrong(problem)
    if (problem) return input.current!.focus()
    setDraft(next)
    run(() => onSave(next))
  }

  useLayoutEffect(() => {
    if (step === "open") {
      const at = caret.current ?? draft.length
      input.current!.focus({ preventScroll: true })
      input.current!.setSelectionRange(at, at)
    }
    if (step === "failed" && held.current) input.current!.focus({ preventScroll: true })
    if (step === "rest" && held.current) {
      held.current = false
      if (document.activeElement === document.body) button.current!.focus({ preventScroll: true })
    }
  }, [step])

  useLayoutEffect(() => {
    setBelow(row.current?.offsetHeight ?? 0)
  }, [step, note])

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape" && editing) {
      e.stopPropagation()
      setStep("rest")
    }
    if (e.key === "Enter" && e.target === input.current && !e.nativeEvent.isComposing && (!lines || e.ctrlKey || e.metaKey)) {
      e.preventDefault()
      if (editing) save()
    }
  }

  return (
    <span ref={host} style={open ? { width: room?.width, height: room?.height } : undefined} className={`group/edit relative inline-block max-w-full pr-7 text-wrap align-top ${open ? "z-50" : "z-0 [transition:z-index_0s_320ms]"}`}>
      <span
        style={open ? { maxWidth: room?.most } : undefined}
        onKeyDown={onKeyDown}
        onFocus={() => (held.current = open)}
        onBlur={(e) => {
          if (e.currentTarget.contains(e.relatedTarget) || !document.hasFocus()) return
          held.current = false
          if (editing) save()
        }}
        className={`isolate block transition-colors duration-200 motion-reduce:transition-none ${open ? `absolute top-0 w-max min-w-46 ${room?.fromEnd ? "right-7 text-right" : "left-0"} ${step === "done" ? "text-on-state" : "text-ink"}` : "relative"}`}
      >
        <span
          aria-hidden="true"
          style={open ? { inset: `-12px -16px ${-below - 12}px` } : undefined}
          className={`absolute -z-10 transition-[inset,background-color,opacity] duration-360 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none ${
            open ? `rounded-surface outline-6 outline-ground ${step === "done" ? "bg-done" : "bg-surface"}` : "-inset-x-1.5 -inset-y-1.5 rounded-inner bg-quiet opacity-0 group-hover/edit:opacity-100"
          }`}
        />
        <span className={`block min-h-lh whitespace-pre-wrap wrap-break-word ${text ? "" : open ? "text-ink-muted" : "text-on-ground-muted"}`}>
          {text || placeholder}
          {text.endsWith("\n") && "\u200b"}
          <span aria-hidden="true" className="relative inline-block w-0">
            {!open && (
              <svg onClick={() => button.current!.click()} width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="absolute -m-3.25 box-content p-3.25 bottom-[calc(.355em-9px)] left-2 max-w-none cursor-pointer text-on-ground-muted">
                <path d="M4 20l1-4.5L16.5 4a2 2 0 0 1 2.8 0l.7.7a2 2 0 0 1 0 2.8L8.5 19z" />
              </svg>
            )}
          </span>
        </span>
        {!open && (
          <button
            ref={button}
            type="button"
            aria-label={`Edit ${label[0].toLowerCase()}${label.slice(1)}`}
            onClick={start}
            className="absolute top-1/2 -inset-x-1.5 h-[max(100%+12px,44px)] -translate-y-1/2 cursor-text rounded-inner outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-focus"
          />
        )}
        {open && (
          <>
            <textarea
              ref={input}
              rows={1}
              aria-label={label}
              aria-invalid={!!note}
              aria-describedby={note && `${id}-note`}
              readOnly={!editing}
              value={draft}
              onChange={(e) => {
                const next = lines ? e.target.value : e.target.value.replace(/\s*\n\s*/g, " ")
                setDraft(next)
                if (wrong) setWrong(check?.(next))
              }}
              style={{ width: `min(calc(100% + 4px), ${room?.most}px)` }}
              className={`absolute top-0 h-full resize-none ${room?.fromEnd ? "right-0" : "left-0"} overflow-hidden bg-transparent whitespace-pre-wrap wrap-break-word outline-none [-webkit-text-fill-color:transparent] [text-align:inherit] selection:bg-focus/35 ${editing ? "" : "caret-transparent"}`}
            />
            <span ref={row} className="absolute top-full -left-1 block w-[calc(100%+8px)] pt-3 text-left text-[16px] leading-6 font-normal tracking-[-0.015em]">
              {note && (
                <span id={`${id}-note`} role="alert" className="block pr-1 pb-3 pl-1 text-[14px] leading-5 tracking-[-0.01em] text-pretty text-ink-danger">
                  {note}
                </span>
              )}
              {step === "done" ? (
                <span ref={told} className="flex h-11 items-center gap-2 pl-1 font-medium tracking-[-0.02em]">
                  <Tick />
                  Saved
                </span>
              ) : (
                <span className={`flex gap-2 ${room?.fromEnd ? "justify-end" : ""}`}>
                  <Button busy={step === "busy"} onClick={save}>
                    {step === "failed" ? "Try again" : "Save"}
                  </Button>
                  <Button look="plain" disabled={step === "busy"} onClick={() => setStep("rest")}>
                    Cancel
                  </Button>
                </span>
              )}
            </span>
          </>
        )}
      </span>
    </span>
  )
}
