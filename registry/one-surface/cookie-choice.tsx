"use client"

import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { Button, Tick } from "./button"
import { isStill, spring } from "./motion"
import { recall, remember, useKept } from "./remember"
import { Shared, Surface } from "./surface"
import { Switch } from "./switch"
import { told } from "./told"

export type CookieKind = {
  value: string
  /** What it does for the site, in two or three words: "Counting visits". */
  label: string
  /** Who gets to see what, in one sentence. */
  detail: string
}

type Props = {
  /** The ones people may refuse. */
  kinds: CookieKind[]
  /** What the ones you can't turn off do. */
  needed?: string
  /** Called with the values that are allowed, also when a choice from an earlier visit is found. */
  onChoose: (allowed: string[]) => void
  /** The name the choice is kept under, in this browser. */
  rememberAs?: string
}

/** Asks once, with both answers equally easy. Then it sinks to the end of the page, where people can change their mind. Put it after your footer, not inside it. */
export function CookieChoice({ rememberAs = "cookies", ...rest }: Props) {
  const kept = useKept<string[]>(rememberAs)
  return kept === null ? null : <Choice {...rest} rememberAs={rememberAs} kept={kept} />
}

function Choice({ kinds, needed = "They keep you signed in and remember this choice.", onChoose, rememberAs, kept }: Props & { kept?: string[] }) {
  const [allowed, setAllowed] = useState(kept)
  const [home, setHome] = useState(allowed ? "kept" : "ask")
  const [view, setView] = useState(home)
  const [marked, setMarked] = useState<string[]>(allowed ?? [])
  const place = useRef<HTMLElement>(null)
  const tall = useRef(0)
  const tell = useRef(onChoose)
  tell.current = onChoose

  useEffect(() => {
    const kept = recall<string[]>(rememberAs)
    if (kept) tell.current(kept)
  }, [rememberAs])

  useLayoutEffect(() => {
    const now = place.current!.offsetHeight
    const by = tall.current - now
    tall.current = now
    if (view === "said" && by > 0 && !isStill()) place.current!.animate([{ transform: `translateY(${-by}px)` }, { transform: "none" }], { duration: 520, easing: spring() })
  }, [view])

  useEffect(() => {
    if (view !== "said") return
    let sink: Animation | undefined
    const timer = setTimeout(() => {
      const end = () => {
        setHome("kept")
        setView("kept")
      }
      if (isStill()) return end()
      sink = place.current!.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(40px)" }], { duration: 320, easing: "cubic-bezier(.55,0,.8,.4)" })
      sink.onfinish = end
    }, 2200)
    return () => {
      clearTimeout(timer)
      sink?.cancel()
    }
  }, [view])

  const answer = !allowed?.length ? "Only what's needed" : allowed.length === kinds.length ? "Allow all" : `What's needed and ${allowed.length} more`
  const choose = (next: string[]) => {
    remember(rememberAs, next)
    setAllowed(next)
    setMarked(next)
    onChoose(next)
    setView(home === "ask" ? "said" : "kept")
  }
  const words = "px-3.5 text-[16px] leading-6 tracking-[-0.015em] text-pretty"

  return (
    <section ref={place} aria-label="Cookies" className={view === "kept" || home === "kept" ? "" : "sticky bottom-0 z-40 -ml-1.5 w-fit max-w-[calc(100%+12px)] rounded-t-[34px] bg-ground p-1.5 pb-3"}>
      <Surface quiet={home === "kept"} view={view} rest={view === "choose" ? home : view} side="up" label="Choose cookies" onDismiss={view === "choose" ? () => setView(home) : undefined}>
        {view === "ask" && (
          <div className="@container w-105 max-w-full p-3">
            <p className="px-3.5 pt-3 text-[24px] leading-8 font-medium tracking-[-0.04em]">
              <Shared id="cookies">Cookies</Shared>
            </p>
            <p className={`${words} pt-1 pb-5 text-ink-muted`}>We'd like to use a few that this page works fine without. It's up to you.</p>
            <div className="grid gap-2 @sm:grid-cols-2">
              <Button look="soft" onClick={() => choose([])}>
                <Shared id="Only what's needed">Only what's needed</Shared>
              </Button>
              <Button look="soft" onClick={() => choose(kinds.map((k) => k.value))}>
                <Shared id="Allow all">Allow all</Shared>
              </Button>
            </div>
            <Button look="plain" className="mt-1 w-full" onClick={() => setView("choose")}>
              Choose
            </Button>
          </div>
        )}
        {view === "choose" && (
          <div className="w-105 max-w-full p-3">
            <p className="px-3.5 pt-3 pb-3 text-[32px] leading-9 font-medium tracking-[-0.045em]">
              <Shared id="cookies">Cookies</Shared>
            </p>
            <div data-flip="" className="px-3.5 pb-4 text-on-ground">
              <div className="flex items-center justify-between gap-6 border-t border-on-ground/12 py-3">
                <span>
                  <span className="block text-[16px] leading-6 tracking-[-0.015em]">Needed</span>
                  <span className="block text-[14px] leading-5 tracking-[-0.01em] text-pretty text-on-ground-muted">{needed}</span>
                </span>
                <span className="shrink-0 text-[14px] leading-5 tracking-[-0.01em] text-on-ground-muted">Always on</span>
              </div>
              {kinds.map((k, i) => (
                <Switch
                  key={k.value}
                  className="border-t border-on-ground/12 py-3!"
                  label={k.label}
                  detail={k.detail}
                  data-autofocus={i ? undefined : ""}
                  checked={marked.includes(k.value)}
                  onChange={(e) => setMarked(e.target.checked ? [...marked, k.value] : marked.filter((m) => m !== k.value))}
                />
              ))}
            </div>
            <div className="flex gap-2">
              <Button look="soft" onClick={() => setView(home)}>
                Back
              </Button>
              <Button className="grow" onClick={() => choose(kinds.map((k) => k.value).filter((v) => marked.includes(v)))}>
                Save my choice
              </Button>
            </div>
          </div>
        )}
        {view === "said" && (
          <p ref={told} className="flex min-h-14 items-center gap-2.5 px-5 text-[16px] leading-6 font-medium tracking-[-0.02em]">
            <Tick />
            <Shared id={answer}>{answer}</Shared>
          </p>
        )}
        {view === "kept" && (
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => setView("choose")}
            className="flex h-12 cursor-pointer items-center gap-2 rounded-surface px-5 text-[16px] leading-6 font-medium tracking-[-0.02em] whitespace-nowrap transition-colors duration-150 outline-none hover:bg-on-ground/6 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus"
          >
            <Shared id="cookies">Cookies</Shared>
            <span className="font-normal text-on-ground-muted">{allowed?.length ? `${allowed.length} of ${kinds.length} allowed` : "Only needed"}</span>
          </button>
        )}
      </Surface>
    </section>
  )
}
