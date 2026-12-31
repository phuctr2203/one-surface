"use client"

import { useLayoutEffect, useRef } from "react"

/** Ignores case and accents, one letter for one letter, so "thuy" finds "Thúy". */
const plain = (s: string) => [...s.normalize("NFC")].map((c) => c.normalize("NFD")[0].replace(/[đĐ]/, "d").toLowerCase()[0]).join("")

/** Best matches first. Labels match anywhere, details only at the start of a word. */
export function search<T extends { label: string; detail?: string }>(items: T[], query: string): T[] {
  const q = plain(query.trim())
  if (!q) return items
  const rank = (item: T) => {
    const label = plain(item.label)
    const i = label.indexOf(q)
    if (i === 0) return 0
    if (i > 0) return label[i - 1] === " " ? 1 : 2
    return ` ${plain(item.detail ?? "")}`.includes(` ${q}`) ? 3 : 4
  }
  return items.filter((i) => rank(i) < 4).sort((a, b) => rank(a) - rank(b))
}

/** Text with the part that matches at full strength. Mute the text around it. */
export function Marked({ query, children }: { query: string; children: string }) {
  const q = plain(query.trim())
  const i = q ? plain(children).indexOf(q) : -1
  if (i < 0) return children
  const letters = [...children.normalize("NFC")]
  return (
    <>
      {letters.slice(0, i).join("")}
      <span className="font-medium text-ink">{letters.slice(i, i + q.length).join("")}</span>
      {letters.slice(i + q.length).join("")}
    </>
  )
}

/** Keeps the row marked data-at in sight while arrow keys move it. Pass false for `on` while the mouse does, or the list would run away under it. */
export function useInView<E extends HTMLElement = HTMLDivElement>(when: [unknown, ...unknown[]], on = true) {
  const list = useRef<E>(null)
  useLayoutEffect(() => {
    if (!on) return
    const box = list.current
    const row = box?.querySelector<HTMLElement>("[data-at]")
    if (!box || !row) return
    if (row.offsetTop < box.scrollTop) box.scrollTop = row.offsetTop
    const past = row.offsetTop + row.offsetHeight - box.clientHeight
    if (past > box.scrollTop) box.scrollTop = past
  }, when)
  return list
}
