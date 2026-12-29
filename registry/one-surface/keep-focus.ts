"use client"

import { useEffect, type RefObject } from "react"

const CONTROLS = "a[href],button:not(:disabled),input:not(:disabled,[type=hidden]),select:not(:disabled),textarea:not(:disabled),[contenteditable=true],[tabindex]:not([tabindex='-1'])"
const there = (el: HTMLElement) => el.isConnected && !el.matches(":disabled") && !el.closest("[inert]") && el.checkVisibility({ visibilityProperty: true })

/** The same for an element you already have. It gives back a function that stops it. */
export function keepFocus(el: HTMLElement | null) {
  if (!el) return
  let used: HTMLElement | undefined
  let place = 0
  let waits = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  const controls = () => [...el.querySelectorAll<HTMLElement>(CONTROLS)].filter((c) => c.tabIndex >= 0 && there(c))
  const note = (e: Event) => {
    const at = e.target as HTMLElement
    used = at.matches(":focus-visible") ? at : undefined
    if (used) place = controls().indexOf(used)
    waits = 0
  }
  const left = () => setTimeout(() => used && there(used) && document.activeElement !== used && (used = undefined))
  const look = () => {
    timer = undefined
    if (!used || there(used) || document.activeElement !== document.body) return
    const rest = controls()
    // While work runs there may be no control at all, so wait a little before the whole piece takes it.
    if (!rest.length && ++waits < 12) return void (timer = setTimeout(look, 100))
    used = undefined
    if (!rest.length) el.tabIndex = -1
    ;(rest[Math.min(Math.max(place, 0), rest.length - 1)] ?? el).focus()
  }
  const eye = new MutationObserver(() => (timer ??= setTimeout(look, 80)))
  eye.observe(el, { childList: true, subtree: true, attributeFilter: ["disabled", "inert", "hidden", "class"] })
  el.addEventListener("focusin", note)
  el.addEventListener("keydown", note, true)
  el.addEventListener("focusout", left)
  return () => {
    clearTimeout(timer)
    eye.disconnect()
    el.removeEventListener("focusin", note)
    el.removeEventListener("keydown", note, true)
    el.removeEventListener("focusout", left)
  }
}

/** When the control somebody used by keyboard goes away, focus goes to the one in its place, and not to the top of the page. Focus that you move yourself comes first. */
export function useKeepFocus(box: RefObject<HTMLElement | null>) {
  useEffect(() => keepFocus(box.current), [box])
}
