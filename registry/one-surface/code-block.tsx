"use client"

import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react"
import { CopyButton } from "./copy-button"
import { highlight, type Lang, type Part } from "./highlight"
import { isStill, spring, useSpotlight } from "./motion"
import "./code.css"

/** The height of one line, in pixels. */
const LINE = 26

export type CodeFile = {
  /** The file name, or a word such as "Terminal". Its ending picks the colors. */
  name: string
  code: string
  /** Only when the name does not say what it is. */
  lang?: Lang
  /** Lines to point at, such as "3-5,8". */
  marks?: string
}

type Props = {
  /** One file, or several that become tabs. */
  files: CodeFile[]
  /** Shows line numbers. */
  numbers?: boolean
  /** How many lines to show before the rest opens in place. */
  max?: number
}

const langs: Record<string, Lang> = { ts: "tsx", tsx: "tsx", js: "tsx", jsx: "tsx", mjs: "tsx", css: "css", json: "json", md: "md", sh: "sh", terminal: "sh" }
const langOf = ({ name, lang }: CodeFile) => lang ?? langs[name.split(".").at(-1)!.toLowerCase()]

const linesOf = (file: CodeFile): Part[][] => {
  const code = file.code.replace(/\s+$/, "")
  const lang = langOf(file)
  const lines: Part[][] = [[]]
  for (const [text, kind] of lang ? highlight(code, lang) : ([[code]] as Part[]))
    text.split("\n").forEach((t, i) => {
      if (i) lines.push([])
      if (t) lines.at(-1)!.push([t, kind])
    })
  return lines
}

const marksOf = (marks = "") =>
  new Set(
    marks.split(",").flatMap((part) => {
      const [from, to = from] = part.split("-").map(Number)
      return from ? Array.from({ length: to - from + 1 }, (_, i) => from + i) : []
    }),
  )

/** Names every line by its words, so the same line can be found again in another file. */
const namesOf = (lines: Part[][]) => {
  const seen = new Map<string, number>()
  return lines.map((line) => {
    const text = line.map(([t]) => t).join("").trim()
    const n = (seen.get(text) ?? 0) + 1
    seen.set(text, n)
    return text && `${text}#${n}`
  })
}

function FileTabs({ id, files, at, onPick }: { id: string; files: CodeFile[]; at: number; onPick: (at: number) => void }) {
  const { box, lit } = useSpotlight<HTMLDivElement, HTMLDivElement>(String(at), 22)
  const onKeyDown = (e: KeyboardEvent) => {
    const to = { ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: files.length - 1 }[e.key]
    if (to === undefined) return
    e.preventDefault()
    const next = (to + files.length) % files.length
    onPick(next)
    document.getElementById(`${id}-${next}`)?.focus()
  }

  const tab = "flex h-11 min-w-11 items-center justify-center rounded-[22px] px-4 text-[15px] font-medium tracking-[-0.02em] whitespace-nowrap"
  return (
    <div className="min-w-0 overflow-x-auto rounded-[22px] [scrollbar-width:none]">
      <div ref={box} role="tablist" aria-label="Files" onKeyDown={onKeyDown} className="relative flex w-max">
        {files.map((f, i) => (
          <button
            key={f.name}
            type="button"
            role="tab"
            id={`${id}-${i}`}
            data-value={i}
            aria-selected={i === at}
            aria-controls={`${id}-code`}
            tabIndex={i === at ? 0 : -1}
            onClick={() => onPick(i)}
            className={`${tab} cursor-pointer text-on-ground-muted transition-colors duration-150 outline-none hover:text-on-ground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus motion-reduce:transition-none`}
          >
            {f.name}
          </button>
        ))}
        <div ref={lit} aria-hidden="true" className="pointer-events-none absolute inset-0 flex bg-quiet text-on-ground [clip-path:inset(50%)]">
          {files.map((f) => (
            <span key={f.name} className={tab}>
              {f.name}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

/** Code in color, ready to copy. Go from one file to another, and the lines they share travel to their new place. */
export function CodeBlock({ files, numbers, max = 16 }: Props) {
  const id = useId()
  const [at, setAt] = useState(0)
  const [open, setOpen] = useState(false)
  const file = files[at] ?? files[0]
  const lines = linesOf(file)
  const names = namesOf(lines)
  const marks = marksOf(file.marks)
  const long = lines.length > max + 2
  const cut = long && !open
  const tallest = Math.max(...files.map((f) => Math.min(f.code.trimEnd().split("\n").length, max + 2)))

  const frame = useRef<HTMLDivElement>(null)
  const code = useRef<HTMLElement>(null)
  const before = useRef({ at, names })
  const height = useRef<number>(undefined)

  useLayoutEffect(() => {
    const was = before.current
    before.current = { at, names }
    if (was.at === at || isStill()) return
    ;[...code.current!.children].forEach((el, i) => {
      const from = names[i] ? was.names.indexOf(names[i]) : -1
      if (from < 0) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, delay: 140, easing: "ease-out", fill: "backwards" })
      else if (from !== i) el.animate([{ transform: `translateY(${(from - i) * LINE}px)` }, { transform: "none" }], { duration: 480, easing: spring() })
    })
  })

  useLayoutEffect(() => {
    const el = frame.current!
    const from = height.current
    height.current = undefined
    if (from === undefined || isStill()) return
    const move = el.animate([{ height: `${from}px` }, { height: `${el.offsetHeight}px` }], { duration: 480, easing: "cubic-bezier(.22,1,.36,1)" })
    return () => move.cancel()
  }, [open])

  const turn = () => {
    height.current = frame.current!.offsetHeight
    if (open) frame.current!.parentElement!.scrollIntoView({ block: "nearest" })
    setOpen(!open)
  }

  return (
    <div data-code="" className="w-full min-w-0 rounded-surface">
      <div className="flex items-center justify-between gap-3 pt-3 pr-3 pl-3">
        {files.length > 1 ? (
          <FileTabs id={id} files={files} at={at} onPick={setAt} />
        ) : (
          <p className="min-w-0 truncate pl-3.5 text-[15px] leading-6 font-medium tracking-[-0.02em]">{file.name}</p>
        )}
        <CopyButton text={file.code} name={`Copy ${file.name}`} className="h-11!" />
      </div>
      <div ref={frame} className="overflow-clip" style={{ maxHeight: cut ? max * LINE + 12 : undefined, minHeight: files.length > 1 ? Math.min(tallest, max) * LINE + 32 : undefined }}>
        <pre
          id={`${id}-code`}
          tabIndex={0}
          role={files.length > 1 ? "tabpanel" : "region"}
          aria-label={file.name}
          className="overflow-x-auto pt-3 pb-5 font-mono text-[15px] leading-6.5 outline-none [scrollbar-color:var(--on-ground-muted)_transparent] [scrollbar-width:thin] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus"
        >
          <code ref={code} className="block w-max min-w-full">
            {lines.map((line, i) => (
              <span
                key={i}
                className={`flex pr-6.5 pl-6.5 transition-opacity duration-300 motion-reduce:transition-none ${marks.has(i + 1) ? "bg-on-ground/8" : ""}`}
                style={{ opacity: cut && i > max - 4 ? [0.7, 0.45, 0.25][i - max + 3] : undefined, transitionDelay: cut ? undefined : `${Math.max(0, i - max + 3) * 40}ms` }}
              >
                {numbers && (
                  <span aria-hidden="true" className="shrink-0 pr-5 text-right text-on-ground-muted tabular-nums select-none" style={{ width: `calc(${String(lines.length).length}ch + 20px)` }}>
                    {i + 1}
                  </span>
                )}
                <span className="whitespace-pre">
                  {line.length
                    ? line.map(([text, kind], n) =>
                        kind ? (
                          <span key={n} data-code-part={kind}>
                            {text}
                          </span>
                        ) : (
                          text
                        ),
                      )
                    : " "}
                  {"\n"}
                </span>
              </span>
            ))}
          </code>
        </pre>
      </div>
      {long && (
        <div className="p-3 pt-0">
          <button
            type="button"
            aria-expanded={open}
            aria-controls={`${id}-code`}
            onClick={turn}
            className="flex h-11 w-full cursor-pointer items-center gap-2 rounded-inner px-3.5 text-left text-[15px] font-medium tracking-[-0.02em] transition-colors duration-150 outline-none hover:bg-quiet focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus motion-reduce:transition-none"
          >
            {open ? "Show less" : `Show all ${lines.length} lines`}
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={`transition-[rotate] duration-300 motion-reduce:transition-none ${open ? "rotate-180" : ""}`} aria-hidden="true">
              <path d="M6 9.5l6 6 6-6" />
            </svg>
          </button>
        </div>
      )}
    </div>
  )
}
