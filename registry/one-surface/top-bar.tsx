"use client"

import { useState, type ReactNode } from "react"
import { Trigger } from "./button"
import { Link } from "./link"
import { NavList, type NavGroup } from "./nav-list"
import { Surface } from "./surface"

type Props = {
  /** The product name or logo. */
  brand?: ReactNode
  nav?: NavGroup[]
  /** The href of the page being shown. */
  current?: string
  /** Shows the links in the bar when they fit. Leave out when there is a Sidebar. */
  links?: boolean
  /** Breadcrumbs, or anything else that belongs beside the name. */
  children?: ReactNode
  /** Search and buttons, on the right. */
  actions?: ReactNode
}

/** Stays at the top of the page. When links don't fit, the menu button grows into them. */
export function TopBar({ brand, nav, current = "", links, children, actions }: Props) {
  const [open, setOpen] = useState(false)
  return (
    <header className="@container/bar sticky top-0 z-40 border-b border-on-ground/12 bg-ground">
      <div className="flex h-18 items-center gap-3 px-4 @3xl/app:px-6 @3xl/bar:gap-6 @3xl/bar:px-6">
        {nav && (
          <div className={links ? "@3xl/bar:hidden" : "@3xl/app:hidden"}>
            <Surface quiet view={open ? "menu" : "rest"} label="Main menu" onDismiss={() => setOpen(false)}>
              {open ? (
                <div className="w-87 max-w-full p-3">
                  <button
                    type="button"
                    aria-label="Close menu"
                    onClick={() => setOpen(false)}
                    className="flex h-11 w-full cursor-pointer items-center justify-between rounded-inner px-3.5 text-[16px] leading-6 font-medium tracking-[-0.02em] text-ink-muted outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus"
                  >
                    Menu
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" aria-hidden="true">
                      <path d="M6 6l12 12M18 6L6 18" />
                    </svg>
                  </button>
                  <nav aria-label="Main" className="max-h-[calc(100svh-100px)] overflow-y-auto pt-1 [scrollbar-width:none]">
                    <NavList groups={nav} current={current} inSurface onPick={() => setOpen(false)} />
                  </nav>
                </div>
              ) : (
                <Trigger icon aria-haspopup="dialog" aria-label="Open menu" onClick={() => setOpen(true)}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" aria-hidden="true">
                    <path d="M4 8.5h16M4 15.5h16" />
                  </svg>
                </Trigger>
              )}
            </Surface>
          </div>
        )}
        {brand && <div className="shrink-0 text-[20px] leading-7 font-medium tracking-[-0.04em]">{brand}</div>}
        {links && nav && (
          <nav aria-label="Main" className="hidden items-center gap-2 @3xl/bar:flex">
            {nav
              .flatMap((g) => g.items.flatMap((i) => (i.href ? [{ label: i.label, href: i.href }] : (i.items ?? []))))
              .map((i) => (
                <Link
                  key={i.href}
                  href={i.href}
                  aria-current={i.href === current ? "page" : undefined}
                  className="flex h-11 min-w-11 items-center justify-center rounded-inner px-3 text-[16px] leading-6 font-medium tracking-[-0.02em] whitespace-nowrap text-on-ground-muted transition-colors duration-150 outline-none hover:text-on-ground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus aria-[current]:text-on-ground"
                >
                  {i.label}
                </Link>
              ))}
          </nav>
        )}
        <div className="min-w-0 flex-1">{children}</div>
        {actions && <div className="flex shrink-0 items-center gap-1.5">{actions}</div>}
      </div>
    </header>
  )
}
