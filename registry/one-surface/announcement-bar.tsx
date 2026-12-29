"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import { Button, ButtonLink } from "./button"
import { Fold } from "./fold"
import { isStill } from "./motion"
import { remember, useKept } from "./remember"
import { Shared, Surface } from "./surface"

type Props = {
  /** The news in one line. */
  title: string
  /** The rest of it, in two or three sentences. */
  children: ReactNode
  /** Where people can try it or read on. */
  action?: { label: string; href: string }
  /** A name to keep under, in this browser, that this person has closed it. Use a new one for each piece of news. */
  rememberAs?: string
  onClose?: () => void
}

/** One line of news at the top of a site. It grows into the whole story where it stands, and leaves for good when closed. */
export function AnnouncementBar({ title, children, action, rememberAs, onClose }: Props) {
  const [open, setOpen] = useState(false)
  const [left, setLeft] = useState(false)
  const kept = useKept<boolean>(rememberAs)
  /** Only the browser knows if this person has closed it. Until it says so, the room is there and the words are not. */
  const unknown = !!rememberAs && kept === null
  const gone = !!kept || left
  const place = useRef<HTMLDivElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  const leave = () => {
    setOpen(false)
    timer.current = setTimeout(
      () => {
        place.current?.focus({ preventScroll: true })
        remember(rememberAs, true)
        setLeft(true)
        onClose?.()
      },
      open && !isStill() ? 420 : 0,
    )
  }
  const cross = (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  )

  return (
    <div ref={place} tabIndex={-1} className="relative w-full outline-none has-[[role=dialog]]:z-50">
      <Fold key={String(unknown)} open={!gone}>
        <section aria-label="News" className={`p-2 ${unknown ? "invisible" : ""}`}>
          <Surface block quiet view={open ? "story" : "rest"} label={title} onDismiss={() => setOpen(false)}>
            {open ? (
              <div className="@container w-0 min-w-full p-3">
                <div className="flex items-start justify-between gap-4 pl-3.5">
                  <p className="min-w-0 pt-3.5 pb-6 text-[32px] leading-9 font-medium tracking-[-0.05em] @3xl:pt-4 @3xl:text-[56px] @3xl:leading-[60px] @3xl:tracking-[-0.06em]">
                    <Shared id="title" className="max-w-[14em] text-balance whitespace-normal!">
                      {title}
                    </Shared>
                  </p>
                  <Button look="plain" icon data-autofocus="" aria-label="Back to one line" onClick={() => setOpen(false)}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M6 14.5l6-6 6 6" />
                    </svg>
                  </Button>
                </div>
                <div className="flex flex-col gap-8 @3xl:flex-row @3xl:items-end @3xl:justify-between">
                  <div className="max-w-140 px-3.5 text-[16px] leading-6 tracking-[-0.015em] text-pretty text-ink-muted @3xl:pb-3.5">{children}</div>
                  <div className="flex shrink-0 flex-wrap gap-2 *:grow">
                    <Button look="soft" onClick={leave}>
                      Don't show again
                    </Button>
                    {action && (
                      <ButtonLink look="solid" href={action.href}>
                        {action.label}
                      </ButtonLink>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center">
                <button
                  type="button"
                  aria-haspopup="dialog"
                  onClick={() => setOpen(true)}
                  className="group flex h-12 min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-surface pl-5 text-left text-[16px] leading-6 font-medium tracking-[-0.02em] outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus"
                >
                  <span className="truncate">
                    <Shared id="title" className="inline!">
                      {title}
                    </Shared>
                  </span>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-on-ground-muted transition-[translate,color] duration-300 ease-[cubic-bezier(.22,1,.36,1)] group-hover:translate-y-0.5 group-hover:text-on-ground motion-reduce:transition-none" aria-hidden="true">
                    <path d="M6 9.5l6 6 6-6" />
                  </svg>
                </button>
                <button
                  type="button"
                  aria-label="Don't show this again"
                  onClick={leave}
                  className="grid size-12 shrink-0 cursor-pointer place-items-center rounded-surface text-on-ground-muted transition-colors duration-150 outline-none hover:bg-on-ground/8 hover:text-on-ground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus"
                >
                  {cross}
                </button>
              </div>
            )}
          </Surface>
        </section>
      </Fold>
    </div>
  )
}
