"use client"

import { useEffect, useId, useRef, useState, type DragEvent, type ReactNode } from "react"
import { Button } from "./button"
import { FieldNote, noteId, type FieldProps } from "./field"
import { useKeepFocus } from "./keep-focus"

type Item = { id: number; file: File; part: number; state: "busy" | "done" | "failed"; problem?: string; canRetry?: boolean }

type Props = FieldProps & {
  /** Send one file. Report progress from 0 to 1, and stop when the signal says so. */
  onUpload: (file: File, progress: (part: number) => void, signal: AbortSignal) => Promise<unknown>
  /** Called when a file that finished is taken off the list. */
  onRemove?: (file: File) => void
  /** As on a file input, such as "image/*,.pdf". */
  accept?: string
  /** What accept allows, in words, such as "an image or PDF". */
  kinds?: string
  /** Largest file, in megabytes. */
  maxSize?: number
  multiple?: boolean
  disabled?: boolean
}

const size = (bytes: number) => (bytes < 1e6 ? `${Math.max(1, Math.round(bytes / 1e3))} KB` : `${(bytes / 1e6).toFixed(1)} MB`)

const fits = (file: File, accept: string) =>
  accept.split(",").some((a) => {
    const t = a.trim().toLowerCase()
    return t.startsWith(".") ? file.name.toLowerCase().endsWith(t) : t.endsWith("/*") ? file.type.startsWith(t.slice(0, -1)) : file.type === t
  })

/** Drop files or choose them. Each one fills with the surface as it uploads. */
export function FileUpload({ label, hint, error, onUpload, onRemove, accept, kinds, maxSize, multiple, disabled }: Props) {
  const id = useId()
  const [items, setItems] = useState<Item[]>([])
  const [over, setOver] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const box = useRef<HTMLDivElement>(null)
  useKeepFocus(box)
  const next = useRef(0)
  const jobs = useRef(new Map<number, AbortController>())

  useEffect(() => {
    const running = jobs.current
    return () => running.forEach((j) => j.abort())
  }, [])

  const change = (at: number, to: Partial<Item>) => setItems((all) => all.map((i) => (i.id === at ? { ...i, ...to } : i)))

  const send = async (item: Item) => {
    const job = new AbortController()
    jobs.current.set(item.id, job)
    change(item.id, { state: "busy", part: 0, problem: undefined })
    try {
      await onUpload(item.file, (part) => !job.signal.aborted && change(item.id, { part: Math.min(1, part) }), job.signal)
      if (!job.signal.aborted) change(item.id, { state: "done", part: 1 })
    } catch {
      if (!job.signal.aborted) change(item.id, { state: "failed", problem: "The upload stopped partway.", canRetry: true })
    } finally {
      if (jobs.current.get(item.id) === job) jobs.current.delete(item.id)
    }
  }

  const remove = (item: Item) => {
    jobs.current.get(item.id)?.abort()
    if (item.state === "done") onRemove?.(item.file)
    setItems((all) => all.filter((i) => i.id !== item.id))
  }

  const add = (files: File[]) => {
    const fresh = (multiple ? files : files.slice(0, 1)).map((file): Item => {
      const problem =
        accept && !fits(file, accept) ? `This type can't be used.${kinds ? ` Choose ${kinds}.` : ""}` : maxSize && file.size > maxSize * 1e6 ? `This is ${size(file.size)}. Choose one under ${maxSize} MB.` : undefined
      return { id: next.current++, file, part: 0, state: problem ? "failed" : "busy", problem }
    })
    if (!fresh.length) return
    if (!multiple) items.forEach(remove)
    setItems((all) => [...(multiple ? all : []), ...fresh])
    for (const i of fresh) if (i.state === "busy") send(i)
  }

  const drag = (on: boolean) => (e: DragEvent) => {
    e.preventDefault()
    if (!disabled && !(e.currentTarget.contains(e.relatedTarget as Node) && !on)) setOver(on)
  }

  return (
    <div ref={box} data-off={disabled || undefined} className="flex w-full flex-col outline-none">
      <span id={`${id}-label`} className="self-start px-5 pb-2 text-[14px] leading-5 font-medium tracking-[-0.01em]">
        {label}
      </span>
      <label
        onDragEnter={drag(true)}
        onDragOver={drag(true)}
        onDragLeave={drag(false)}
        onDrop={(e) => {
          e.preventDefault()
          setOver(false)
          if (!disabled) add([...e.dataTransfer.files])
        }}
        className={`flex h-28 flex-col items-center justify-center gap-2 rounded-surface px-5 text-center text-[16px] leading-6 font-medium tracking-[-0.02em] outline-2 transition-[background-color,color] duration-200 ease-out has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus motion-reduce:transition-none ${
          over ? "bg-surface text-ink" : disabled ? "bg-quiet/50 text-on-ground-muted" : "bg-quiet hover:bg-[color-mix(in_oklab,var(--quiet),var(--on-ground)_6%)]"
        } ${disabled ? "cursor-not-allowed" : "cursor-pointer"} ${error && !over ? "-outline-offset-2 outline-on-ground-alert" : "outline-transparent"}`}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" className={`transition-transform duration-300 ease-out motion-reduce:transition-none ${over ? "translate-y-1" : ""}`} aria-hidden="true">
          <path d={over ? "M12 4v13M6 11l6 6 6-6M5 21h14" : "M12 17V4M6 10l6-6 6 6M5 21h14"} />
        </svg>
        {over ? "Let go to add" : multiple ? "Choose files or drop them here" : "Choose a file or drop it here"}
        <input
          ref={input}
          type="file"
          accept={accept}
          multiple={multiple}
          disabled={disabled}
          aria-labelledby={`${id}-label`}
          aria-describedby={noteId(id, { hint, error })}
          onChange={(e) => {
            add([...(e.target.files ?? [])])
            e.target.value = ""
          }}
          className="sr-only"
        />
      </label>
      <FieldNote id={id} hint={hint} error={error} />
      {items.length > 0 && (
        <ul aria-label={`${label}: added`} className="mt-3 flex flex-col gap-1.5">
          {items.map((i) => (
            <li
              key={i.id}
              className="relative rounded-surface bg-quiet transition-[opacity,translate] duration-300 ease-out motion-reduce:transition-none starting:-translate-y-2 starting:opacity-0"
            >
              <Face item={i}>
                {i.canRetry && i.state === "failed" && (
                  <Button look="quiet" className="-my-1 h-11! px-3.5! text-[15px]!" onClick={() => send(i)}>
                    Try again
                  </Button>
                )}
              </Face>
              {i.state !== "failed" && (
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-0 bg-surface text-ink transition-[clip-path,opacity] duration-300 ease-out motion-reduce:transition-none ${i.state === "done" ? "opacity-0 delay-300" : ""}`}
                  style={{ clipPath: `inset(0 ${100 - i.part * 100}% 0 0 round 28px)` }}
                >
                  <Face item={i} lit />
                </div>
              )}
              {i.state === "busy" && <span role="progressbar" aria-label={i.file.name} aria-valuenow={Math.round(i.part * 100)} aria-valuemin={0} aria-valuemax={100} />}
              <button
                type="button"
                aria-label={`${i.state === "busy" ? "Stop" : "Remove"} ${i.file.name}`}
                onClick={() => {
                  remove(i)
                  input.current?.focus()
                }}
                className="absolute top-1.5 right-1.5 size-11 cursor-pointer rounded-full outline-none hover:bg-current/8 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus"
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function Face({ item, lit, children }: { item: Item; lit?: boolean; children?: ReactNode }) {
  const soft = lit ? "text-ink-muted" : "text-on-ground-muted"
  return (
    <div className="flex min-h-15 items-center gap-3 py-2 pr-5 pl-5">
      <div className="min-w-0 flex-1 text-[16px] leading-6 tracking-[-0.015em]">
        <p className="overflow-hidden text-ellipsis whitespace-nowrap">{item.file.name}</p>
        {item.problem && (
          <p role="alert" className="text-[14px] leading-5 text-pretty text-on-ground-alert">
            {item.problem}
          </p>
        )}
      </div>
      {children}
      <span className={`flex shrink-0 items-center gap-2 text-[14px] leading-5 tabular-nums ${soft}`}>
        {item.state === "done" && (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.75" strokeLinecap="round" strokeLinejoin="round" className={lit ? "" : "text-on-ground-done"} aria-label="Uploaded" role="img">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        )}
        {item.state === "busy" ? `${Math.round(item.part * 100)}%` : item.state === "done" ? size(item.file.size) : ""}
      </span>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" className="ml-1 shrink-0" aria-hidden="true">
        <path d="M6 6l12 12M18 6L6 18" />
      </svg>
    </div>
  )
}
