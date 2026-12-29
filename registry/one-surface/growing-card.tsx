"use client"

import { useState, type ReactNode } from "react"
import { Button } from "./button"
import { Shared, Surface, type SurfaceProps } from "./surface"

type Props = {
  title: string
  /** One line under the title at rest: a date, a price, how long it takes to read. */
  detail?: string
  /** An img or an svg that fills its box. It is cropped to 4 by 3, and to 16 by 9 once grown. Drawings in currentColor follow the surface. */
  picture: ReactNode
  /** The whole story. */
  children: ReactNode
  /** Buttons at the bottom. Use solid for the main one and soft for the rest. */
  actions?: (close: () => void) => ReactNode
  /** Which way it grows. Use end in the last column of a grid. */
  align?: SurfaceProps["align"]
}

const FRAME = "block! aspect-[4/3] w-full overflow-clip rounded-inner bg-current/7 leading-[normal]! *:size-full *:object-cover"

/** A card that grows into its whole story, right where it stands. The grid around it never moves. */
export function GrowingCard({ title, detail, picture, children, actions, align }: Props) {
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  return (
    <Surface block quiet view={open ? "story" : "rest"} label={title} align={align} onDismiss={close}>
      {open ? (
        <article className="w-160 max-w-full p-3">
          <div className="relative aspect-video overflow-clip rounded-inner">
            <Shared id="picture" className={`${FRAME} absolute! top-1/2 left-0 -translate-y-1/2`}>
              {picture}
            </Shared>
          </div>
          <div className="flex items-start justify-between gap-2 pt-5 pl-3.5">
            <p className="min-w-0 pt-1 text-[32px] leading-9 font-medium tracking-[-0.045em]">
              <Shared id="title" className="max-w-full text-balance whitespace-normal!">
                {title}
              </Shared>
            </p>
            <Button look="plain" icon data-autofocus="" aria-label="Close" onClick={close}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </Button>
          </div>
          <div className="max-w-130 px-3.5 pt-3 pb-5 text-[16px] leading-6 tracking-[-0.015em] text-pretty">{children}</div>
          {actions && <div className="flex flex-wrap gap-2">{actions(close)}</div>}
        </article>
      ) : (
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
          className="block w-full cursor-pointer rounded-surface p-3 text-left transition-colors duration-150 outline-none hover:bg-on-ground/5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus"
        >
          <Shared id="picture" className={FRAME}>
            {picture}
          </Shared>
          <span className="block px-3.5 pt-4 pb-3">
            <span className="block text-[20px] leading-7 font-medium tracking-[-0.03em] text-balance">
              <Shared id="title" className="max-w-full whitespace-normal!">
                {title}
              </Shared>
            </span>
            {detail && <span className="block pt-1 text-[14px] leading-5 tracking-[-0.01em] text-on-ground-muted">{detail}</span>}
          </span>
        </button>
      )}
    </Surface>
  )
}
