"use client"

import type { AnchorHTMLAttributes, ButtonHTMLAttributes, KeyboardEvent, ReactNode } from "react"
import { Link } from "./link"
import { told } from "./told"

const IN_SURFACE = "h-11 rounded-inner text-[15px]"
const ON_GROUND = "h-12 rounded-surface text-[16px]"

const looks = {
  solid: `${IN_SURFACE} bg-ink text-surface hover:bg-[color-mix(in_oklab,var(--ink),var(--surface)_18%)]`,
  soft: `${IN_SURFACE} bg-sunken text-ink hover:bg-[color-mix(in_oklab,var(--sunken),var(--ink)_9%)]`,
  danger: `${IN_SURFACE} bg-danger text-white hover:bg-[color-mix(in_oklab,var(--danger),white_12%)]`,
  plain: `${IN_SURFACE} text-ink hover:bg-sunken`,
  bright: `${ON_GROUND} bg-surface text-ink hover:bg-[color-mix(in_oklab,var(--surface),var(--ink)_12%)]`,
  quiet: `${ON_GROUND} bg-quiet text-on-ground hover:bg-[color-mix(in_oklab,var(--quiet),var(--on-ground)_9%)]`,
}

const SHAPE =
  "relative inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 select-none font-medium tracking-[-0.02em] whitespace-nowrap transition-[background-color,scale] duration-150 outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-focus active:scale-[.97] motion-reduce:transition-none"

const FOCUS = "outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-focus"

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  look?: keyof typeof looks
  /** An icon alone. Add an aria-label. */
  icon?: boolean
  /** Keeps its size and focus while work runs. */
  busy?: boolean
  children: ReactNode
}

/**
 * On the page: bright for the main action, quiet for the rest.
 * Inside a surface: solid for the main action, soft or plain for the rest, danger to destroy.
 */
export function Button({ look = "solid", icon, busy, className = "", children, onClick, ...props }: ButtonProps) {
  return (
    <button
      type="button"
      aria-busy={busy || undefined}
      aria-disabled={busy || undefined}
      onClick={(e) => (busy ? e.preventDefault() : onClick?.(e))}
      className={`${SHAPE} disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100 aria-busy:cursor-progress aria-busy:active:scale-100 ${icon ? "aspect-square" : "px-5"} ${looks[look]} ${className}`}
      {...props}
    >
      {busy ? (
        <>
          <span className="inline-flex items-center gap-2 opacity-0">{children}</span>
          <span className="absolute inset-0 grid place-items-center">
            <Spinner />
          </span>
        </>
      ) : (
        children
      )}
    </button>
  )
}

/** Looks like a Button and goes to another page. */
export function ButtonLink({ look = "quiet", className = "", ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; look?: keyof typeof looks }) {
  return <Link className={`${SHAPE} px-5 ${looks[look]} ${className}`} {...props} />
}

export function Spinner() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" className="animate-spin motion-reduce:animate-pulse" aria-hidden="true">
      <circle cx="10" cy="10" r="8" className="opacity-20" />
      <path d="M10 2a8 8 0 0 1 8 8" />
    </svg>
  )
}

/** The resting face of a surface. It fills the surface, so the surface is the button. Use spread for a label with a trailing icon, and icon for an icon alone (add an aria-label). */
export function Trigger({ spread, icon, className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { spread?: boolean; icon?: boolean }) {
  return (
    <button
      type="button"
      className={`flex h-12 w-full cursor-pointer items-center gap-2.5 rounded-surface ${icon ? "px-3.5" : "px-5"} text-[16px] font-medium tracking-[-0.02em] whitespace-nowrap transition-colors duration-150 not-disabled:hover:bg-current/6 motion-reduce:transition-none ${spread ? "justify-between" : "justify-center"} ${FOCUS} ${className}`}
      {...props}
    />
  )
}

/** The look of one choice in a list, for links that act like a Row. */
export const ROW = `flex h-12 w-full cursor-pointer items-center justify-between gap-8 rounded-inner px-3.5 text-left text-[16px] font-medium tracking-[-0.02em] transition-colors duration-150 not-disabled:hover:bg-sunken disabled:cursor-not-allowed disabled:text-ink-muted motion-reduce:transition-none ${FOCUS}`

/** A full-width choice in a list. */
export function Row({ className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={`${ROW} ${className}`}
      {...props}
    />
  )
}

/** Arrow up and down, Home, and End move through the buttons and links inside. */
export function arrowKeys(e: KeyboardEvent<HTMLElement>, across = false) {
  const step = { ArrowDown: 1, ArrowUp: -1, Home: -Infinity, End: Infinity, ...(across && { ArrowRight: 1, ArrowLeft: -1 }) }[e.key]
  if (!step) return
  e.preventDefault()
  const rows = [...e.currentTarget.querySelectorAll<HTMLElement>("button:not([data-close],:disabled),a[href]")]
  const at = rows.indexOf(document.activeElement as HTMLElement)
  const next = Number.isFinite(step) ? (at + step + rows.length) % rows.length : step < 0 ? 0 : rows.length - 1
  rows[next]?.focus()
}

/** The same for things that stand side by side. Arrow left and right work too. */
export const acrossKeys = (e: KeyboardEvent<HTMLElement>) => arrowKeys(e, true)

export function Working({ label }: { label: string }) {
  return (
    <span ref={told} className="relative grid h-12 min-w-12 place-items-center">
      <Spinner />
      <span className="sr-only">{label}</span>
    </span>
  )
}

export function Done({ children }: { children: string }) {
  return (
    <span ref={told} className="flex h-12 items-center justify-center gap-2.5 px-5 text-[16px] font-medium tracking-[-0.02em] whitespace-nowrap">
      <Tick />
      {children}
    </span>
  )
}

/** A check that draws itself. */
export function Tick() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden="true">
      <path d="M5 12.5l4.5 4.5L19 7.5" pathLength={1} className="transition-[stroke-dashoffset] delay-150 duration-350 ease-out [stroke-dasharray:1_2] [stroke-dashoffset:0] motion-reduce:transition-none starting:[stroke-dashoffset:1.15]" />
    </svg>
  )
}
