"use client"

import { useId, type ReactNode } from "react"

type Props = {
  sidebar: ReactNode
  /** A TopBar with the same nav, so the pages stay reachable on phones. */
  bar: ReactNode
  children: ReactNode
  className?: string
}

/** The frame of an app: sidebar, top bar, and page. When narrow, the sidebar gives way to the bar's menu. */
export function AppFrame({ sidebar, bar, children, className = "" }: Props) {
  const id = useId()
  return (
    <div className={`@container/app min-h-svh bg-ground text-on-ground ${className}`}>
      <a
        href={`#${id}`}
        onClick={(e) => {
          e.preventDefault()
          document.getElementById(id)?.focus()
        }}
        className="sr-only outline-none focus:not-sr-only focus:absolute! focus:top-3! focus:left-3! focus:z-50 focus:flex! focus:h-12! focus:items-center focus:rounded-surface focus:bg-surface focus:px-5! focus:font-medium focus:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus"
      >
        Skip to the page
      </a>
      <div className="grid min-h-[inherit] grid-cols-[minmax(0,1fr)] @3xl/app:grid-cols-[auto_minmax(0,1fr)]">
        <div className="hidden @3xl/app:block">{sidebar}</div>
        <div className="flex min-w-0 flex-col">
          {bar}
          <main id={id} tabIndex={-1} className="flex-1 px-4 py-8 outline-none @3xl/app:px-6 @3xl/app:py-10">
            {children}
          </main>
        </div>
      </div>
    </div>
  )
}
