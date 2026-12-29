"use client"

import { Fragment, useState, type ReactNode } from "react"
import { arrowKeys, Button, ROW } from "./button"
import { Flight } from "./flight"
import { Shared, Surface } from "./surface"

export type PageFact = {
  /** A count and what it means: "3 late". */
  text: string
  tone?: "alert" | "done"
  /** Shows only these on the page. */
  onSelect?: () => void
}

export type Sibling = {
  title: string
  /** What is waiting there: "3 late". */
  detail?: string
}

type Props = {
  title: string
  /** The pages next to this one, with this one among them. Give them, and the title is the way to go there. */
  siblings?: Sibling[]
  onSwitch?: (title: string) => void
  /** Give it, and people can change the title where it stands. */
  onRename?: (title: string) => void
  /** How things are right now, said as one sentence. */
  facts?: PageFact[]
  /** The one main Button. */
  action?: ReactNode
}

const BIG = "text-[clamp(36px,9cqw,72px)] [line-height:round(1.15em,1px)] font-medium tracking-[-0.055em]"

/** The top of an app page. The large title is also the switch to the pages beside it, or the field that renames it. */
export function PageHeader({ title, siblings = [], onSwitch, onRename, facts = [], action }: Props) {
  const [view, setView] = useState<"rest" | "pages" | "rename">("rest")
  const [draft, setDraft] = useState(title)
  const switches = siblings.length > 1
  const close = () => setView("rest")
  const rename = () => {
    setDraft(title)
    setView("rename")
  }

  return (
    <header className="@container w-full">
      <h1 className="sr-only">{title}</h1>
      <div className="flex flex-col gap-6 @2xl:flex-row @2xl:items-end @2xl:justify-between">
        <div className="min-w-0">
          {switches || onRename ? (
            <div className="-my-2 -ml-5 grid w-fit max-w-[calc(100%+20px)] [--quiet:var(--ground)]">
              <span aria-hidden="true" className={`invisible flex min-w-0 items-center gap-3 px-5 py-2 [grid-area:1/1] ${BIG}`}>
                <span className="min-w-0 wrap-anywhere">{title}</span>
                <span className="w-7 shrink-0" />
              </span>
              <div className="min-w-0 [grid-area:1/1]">
                <Surface block quiet view={view} label={view === "rename" ? `Rename ${title}` : "Go to another page"} onDismiss={close}>
                  {view === "rest" && (
                    <button
                      type="button"
                      aria-haspopup="dialog"
                      aria-label={switches ? `${title}. Go to another page` : `Rename ${title}`}
                      onClick={() => (switches ? setView("pages") : rename())}
                      className={`group flex w-full cursor-pointer items-center gap-3 rounded-surface px-5 py-2 text-left transition-colors duration-150 outline-none hover:bg-on-ground/6 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus motion-reduce:transition-none ${BIG}`}
                    >
                      <Shared id={title} className="min-w-0 whitespace-normal! wrap-anywhere">
                        {title}
                      </Shared>
                      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-on-ground-muted transition-colors duration-150 group-hover:text-on-ground" aria-hidden="true">
                        <path d={switches ? "M8 10l4-4 4 4M8 14l4 4 4-4" : "M14.5 6.5l3 3M5 19l.8-3.8L15.6 5.4a1.8 1.8 0 0 1 2.6 0l.4.4a1.8 1.8 0 0 1 0 2.6L8.8 18.2z"} />
                      </svg>
                    </button>
                  )}
                  {view === "pages" && (
                    <div className="w-100 max-w-full p-3" onKeyDown={arrowKeys}>
                      {siblings.map((s) => (
                        <button
                          key={s.title}
                          type="button"
                          aria-current={s.title === title ? "page" : undefined}
                          data-autofocus={s.title === title ? "" : undefined}
                          onClick={() => {
                            onSwitch?.(s.title)
                            close()
                          }}
                          className={`${ROW} h-14! gap-6!`}
                        >
                          <Shared id={s.title} className="min-w-0 truncate text-[28px] leading-9 tracking-[-0.045em]">
                            {s.title}
                          </Shared>
                          <span className="shrink-0 text-[16px] leading-6 font-normal tracking-[-0.015em] text-ink-muted">{s.title === title ? "You are here" : s.detail}</span>
                        </button>
                      ))}
                      {onRename && (
                        <button type="button" onClick={rename} className={`${ROW} mt-1`}>
                          Rename this page
                        </button>
                      )}
                    </div>
                  )}
                  {view === "rename" && (
                    <form
                      className="min-w-75 pb-3"
                      onSubmit={(e) => {
                        e.preventDefault()
                        if (!draft.trim()) return
                        onRename!(draft.trim())
                        close()
                      }}
                    >
                      <textarea
                        data-autofocus=""
                        aria-label="Title"
                        rows={1}
                        value={draft}
                        placeholder="Give it a name"
                        onFocus={(e) => e.target.setSelectionRange(title.length, title.length)}
                        onChange={(e) => setDraft(e.target.value.replace(/\n/g, " "))}
                        onKeyDown={(e) => {
                          if (e.key !== "Enter" || e.nativeEvent.isComposing) return
                          e.preventDefault()
                          e.currentTarget.form!.requestSubmit()
                        }}
                        className={`block max-w-full min-w-75 resize-none field-sizing-content rounded-surface bg-transparent px-5 py-2 wrap-anywhere placeholder:text-ink-muted outline-none ${BIG}`}
                      />
                      <div className="mt-1 flex gap-2 px-3">
                        <Button type="submit" className="grow" disabled={!draft.trim()}>
                          Save title
                        </Button>
                        <Button look="soft" onClick={close}>
                          Cancel
                        </Button>
                      </div>
                    </form>
                  )}
                </Surface>
              </div>
            </div>
          ) : (
            <p aria-hidden="true" className={`text-balance wrap-anywhere ${BIG}`}>
              {title}
            </p>
          )}
          {facts.length > 0 && (
            <Flight by="word" roll when={facts.map((f) => f.text).join()} className="mt-1 text-[20px] leading-7 tracking-[-0.025em] text-on-ground-muted">
              {facts.map((f, i) => {
                const tone = f.tone === "alert" ? "text-on-ground-alert" : f.tone === "done" ? "text-on-ground-done" : ""
                return (
                  <Fragment key={i}>
                    {i > 0 && ", "}
                    {f.onSelect ? (
                      <button
                        type="button"
                        data-inline=""
                        onClick={f.onSelect}
                        className={`cursor-pointer rounded-lg py-2.5 underline decoration-current/30 decoration-1 underline-offset-5 transition-colors duration-150 outline-none hover:text-on-ground hover:decoration-current focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-focus ${tone}`}
                      >
                        {f.text}
                      </button>
                    ) : (
                      <span className={tone}>{f.text}</span>
                    )}
                  </Fragment>
                )
              })}
            </Flight>
          )}
        </div>
        {action && <div className="flex shrink-0 @2xl:pb-1">{action}</div>}
      </div>
    </header>
  )
}
