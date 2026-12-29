"use client"

import { useState } from "react"
import { arrowKeys, Button, Row, ROW, Spinner, Tick } from "./button"
import { Link } from "./link"
import { Avatar } from "./person"
import { Shared, Surface, type SurfaceProps } from "./surface"
import { switchTheme, useTheme } from "./theme-switch"

export type Workspace = { value: string; label: string; detail?: string }

type Props = {
  name: string
  email: string
  photo?: string
  /** Account pages, such as profile and billing. */
  items: { label: string; href: string }[]
  /** Leave out when people only have one. */
  workspaces?: Workspace[]
  /** The value of the one they are in. */
  workspace?: string
  onSwitch?: (value: string) => void
  onSignOut: () => void | Promise<unknown>
  /** Shows only the picture, for a top bar. */
  compact?: boolean
  align?: SurfaceProps["align"]
  side?: SurfaceProps["side"]
}

const chevron = (d: string) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden="true">
    <path d={d} />
  </svg>
)

/** Your picture, which grows into your account. Put it at the end of a top bar or at the bottom of a sidebar. */
export function UserMenu({ name, email, photo, items, workspaces = [], workspace, onSwitch, onSignOut, compact, align, side }: Props) {
  const [view, setView] = useState<"rest" | "account" | "workspaces">("rest")
  const [back, setBack] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [failed, setFailed] = useState(false)
  const theme = useTheme()
  const here = workspaces.find((w) => w.value === workspace)

  const face = (size: "medium" | "large") => (
    <Shared id="photo" className="block! shrink-0 leading-[normal]!">
      <Avatar name={name} photo={photo} size={size} />
    </Shared>
  )
  const close = () => {
    setBack(false)
    setFailed(false)
    setView("rest")
  }
  const leave = async () => {
    setLeaving(true)
    setFailed(false)
    try {
      await onSignOut()
      close()
    } catch {
      setFailed(true)
    } finally {
      setLeaving(false)
    }
  }

  return (
    <Surface quiet block={!compact} view={view} label="Your account" align={align} side={side} onDismiss={leaving ? undefined : close}>
      {view === "rest" && (
        <button
          type="button"
          aria-haspopup="dialog"
          aria-label={compact ? `Your account, ${name}` : undefined}
          onClick={() => setView("account")}
          className={`flex cursor-pointer items-center gap-3 rounded-surface text-left transition-colors duration-150 outline-none hover:bg-on-ground/6 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus ${compact ? "p-1" : "w-full px-3 py-2.5"}`}
        >
          {face("medium")}
          {!compact && (
            <span className="min-w-0">
              <span className="block truncate text-[16px] leading-6 font-medium tracking-[-0.02em]">
                <Shared id="name" className="inline!">
                  {name}
                </Shared>
              </span>
              <span className="block truncate text-[14px] leading-5 tracking-[-0.01em] text-on-ground-muted">
                <Shared id="email" className="inline!">
                  {email}
                </Shared>
              </span>
            </span>
          )}
        </button>
      )}
      {view === "account" && (
        <div className="w-84 max-w-full p-3">
          <div className="flex items-start justify-between pt-3.5 pl-3.5">
            {face("large")}
            <Button look="plain" icon className="-mt-3.5" data-autofocus={back ? undefined : ""} aria-label="Close" onClick={close}>
              {chevron("M6 6l12 12M18 6L6 18")}
            </Button>
          </div>
          <p className="px-3.5 pt-4 text-[28px] leading-8 font-medium tracking-[-0.045em]">
            <Shared id="name" className="max-w-full whitespace-normal! wrap-anywhere">
              {name}
            </Shared>
          </p>
          <p className="px-3.5 pt-1 pb-4 text-[16px] leading-6 tracking-[-0.015em] text-ink-muted">
            <Shared id="email" className="max-w-full truncate align-top">
              {email}
            </Shared>
          </p>
          <div onKeyDown={arrowKeys}>
            {here && workspaces.length > 1 && (
              <Row data-autofocus={back ? "" : undefined} aria-label={`Switch workspace. You are in ${here.label}.`} onClick={() => setView("workspaces")}>
                <Shared id={here.value} className="min-w-0 truncate">
                  {here.label}
                </Shared>
                <span className="flex shrink-0 items-center gap-1.5 font-normal text-ink-muted">
                  Switch
                  {chevron("M9 5l7 7-7 7")}
                </span>
              </Row>
            )}
            {items.map((i) => (
              <Link key={i.label} href={i.href} onClick={close} className={`${ROW} hover:bg-sunken`}>
                {i.label}
              </Link>
            ))}
            <Row aria-label={theme === "dark" ? "Switch to the light theme" : "Switch to the dark theme"} onClick={(e) => switchTheme(e.currentTarget)}>
              Theme
              <span className="font-normal text-ink-muted">{theme === "dark" ? "Dark" : "Light"}</span>
            </Row>
            <div className="mx-3.5 my-2 border-t border-ink/12" />
            <Row aria-busy={leaving || undefined} onClick={() => !leaving && leave()}>
              Sign out
              {leaving && <Spinner />}
            </Row>
            {failed && (
              <p role="alert" className="px-3.5 pt-1 pb-2 text-[14px] leading-5 tracking-[-0.01em] text-pretty text-ink-danger">
                No answer came back, so you may still be signed in. Try again.
              </p>
            )}
          </div>
        </div>
      )}
      {view === "workspaces" && (
        <div className="w-84 max-w-full p-3">
          <button
            type="button"
            data-close=""
            onClick={() => {
              setBack(true)
              setView("account")
            }}
            className={`${ROW} justify-start! gap-2! text-ink-muted hover:text-ink`}
          >
            {chevron("M15 5l-7 7 7 7")}
            Workspaces
          </button>
          <div onKeyDown={arrowKeys} data-scroll="" className="relative max-h-80 overflow-y-auto pt-1 [scrollbar-width:none]">
            {workspaces.map((w) => (
              <Row
                key={w.value}
                className="h-auto! gap-4! py-3"
                aria-current={w.value === workspace ? "true" : undefined}
                data-autofocus={w.value === workspace ? "" : undefined}
                onClick={() => {
                  onSwitch?.(w.value)
                  setBack(true)
                  setView("account")
                }}
              >
                <span className="min-w-0">
                  <Shared id={w.value} className="block! truncate leading-6">
                    {w.label}
                  </Shared>
                  {w.detail && <span className="block text-[14px] leading-5 font-normal tracking-[-0.01em] text-ink-muted">{w.detail}</span>}
                </span>
                {w.value === workspace && <Tick />}
              </Row>
            ))}
          </div>
        </div>
      )}
    </Surface>
  )
}
