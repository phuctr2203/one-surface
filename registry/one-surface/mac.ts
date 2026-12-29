"use client"

import { useSyncExternalStore } from "react"

const never = () => () => {}

export const isMac = () => typeof navigator !== "undefined" && /mac|iphone|ipad/i.test(navigator.userAgent)

/** The same while drawing. A server can't know, so it starts with no. */
export const useMac = () => useSyncExternalStore(never, isMac, () => false)
