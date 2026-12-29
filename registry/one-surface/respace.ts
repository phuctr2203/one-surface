import type { ChangeEvent } from "react"

/**
 * Tidies what someone types, such as "1250" into "1,250", and leaves the caret where they had it.
 * `keep` matches the letters that count. Everything else is spacing, and deleting it deletes the letter beside it.
 */
export function respace(e: ChangeEvent<HTMLInputElement>, before: string, keep: RegExp, format: (typed: string) => string) {
  const input = e.target
  const count = (s: string) => [...s].filter((c) => keep.test(c)).join("")
  const caret = input.selectionStart ?? input.value.length
  let left = count(input.value.slice(0, caret))
  let right = count(input.value.slice(caret))
  if (left + right === count(before)) {
    const how = (e.nativeEvent as InputEvent).inputType
    if (how === "deleteContentBackward") left = left.slice(0, -1)
    if (how === "deleteContentForward") right = right.slice(1)
  }
  const text = format(left + right)
  let at = text.length
  for (let after = right.length; after && at; at--) if (keep.test(text[at - 1])) after--
  input.value = text
  input.setSelectionRange(at, at)
  return left + right
}
