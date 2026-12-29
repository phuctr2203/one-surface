"use client"

import { useMemo, useSyncExternalStore } from "react"

const never = () => () => {}

const read = (key: string | undefined) => {
  if (!key) return ""
  try {
    return localStorage.getItem(key) ?? ""
  } catch {
    return ""
  }
}

const parse = <T,>(kept: string): T | undefined => {
  try {
    return kept ? JSON.parse(kept) : undefined
  } catch {}
}

/** Reads what was kept in this browser. Private windows simply have nothing. */
export const recall = <T,>(key: string | undefined) => parse<T>(read(key))

/** The same while drawing. It is null as long as nobody can know, such as on a server. */
export function useKept<T>(key: string | undefined): T | undefined | null {
  const kept = useSyncExternalStore(never, () => read(key), () => null)
  return useMemo(() => (kept === null ? null : parse<T>(kept)), [kept])
}

export function remember(key: string | undefined, value: unknown) {
  if (!key) return
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {}
}
