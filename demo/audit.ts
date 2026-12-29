/** Measures the specimens on screen. Run `audit()` in the browser console. */
const canvas = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!

function rgba(color: string) {
  canvas.clearRect(0, 0, 1, 1)
  canvas.fillStyle = color
  canvas.fillRect(0, 0, 1, 1)
  return [...canvas.getImageData(0, 0, 1, 1).data]
}

function luminance(c: number[]) {
  const [r, g, b] = c.slice(0, 3).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function behind(x: number, y: number, el: Element) {
  const stack = document.elementsFromPoint(x, y)
  if (!stack.includes(el)) return
  for (const s of stack.slice(stack.indexOf(el))) {
    const c = rgba(getComputedStyle(s).backgroundColor)
    if (c[3] === 255) return c
  }
  return [0, 0, 0, 255]
}

export function audit() {
  const out: string[] = []
  const reach = document.head.appendChild(document.createElement("style"))
  reach.textContent = "* { pointer-events: auto !important }"
  for (const stage of document.querySelectorAll<HTMLElement>("[data-stage]")) {
    const say = (el: Element, what: string) => out.push(`${stage.dataset.theme}: ${(el.textContent || el.getAttribute("aria-label") || el.tagName).trim().slice(0, 40)}: ${what}`)

    for (const el of stage.querySelectorAll<HTMLElement>("*")) {
      const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim())
      const isField = el.matches("input:not([type=checkbox],[type=radio],[type=range],[type=file]),textarea")
      if ((!hasText && !isField) || el.closest("[data-off],svg,.sr-only")) continue
      el.scrollIntoView({ block: "center" })
      const r = el.getBoundingClientRect()
      if (!r.width) continue
      const style = getComputedStyle(el)
      const bg = behind(r.left + r.width / 2, r.top + r.height / 2, el)
      if (!bg) continue
      const check = (color: string, name: string) => {
        const [a, b] = [luminance(rgba(color)), luminance(bg)].sort((p, q) => q - p)
        const ratio = (a + 0.05) / (b + 0.05)
        if (ratio < 4.5) say(el, `${name} contrast ${ratio.toFixed(2)}`)
      }
      check(style.color, "text")
      if (isField && el.getAttribute("placeholder")) check(getComputedStyle(el, "::placeholder").color, "placeholder")
      if (parseFloat(style.fontSize) < 14) say(el, `text is ${style.fontSize}`)
      if (el.scrollWidth > el.clientWidth + 1 && style.overflow !== "visible" && style.textOverflow !== "ellipsis" && !isField) say(el, "text is cut off")
      for (let up = el.parentElement; up && up !== stage; up = up.parentElement) {
        if (getComputedStyle(up).textOverflow === "ellipsis") break
        if (getComputedStyle(up).overflowX === "visible") continue
        const edge = up.getBoundingClientRect()
        if (r.right > edge.right + 1 || r.left < edge.left - 1) say(el, "runs past the edge of its box")
      }
    }

    for (const el of stage.querySelectorAll<HTMLElement>("button,label:has(input[type=checkbox],input[type=radio]),a[href],[data-hit]")) {
      if (el.matches(".sr-only,[data-inline]")) continue
      const r = el.getBoundingClientRect()
      if (r.width && (r.height < 44 || r.width < 44)) say(el, `target is ${r.width.toFixed(1)} by ${r.height.toFixed(1)}`)
      if (Math.abs(r.height - Math.round(r.height)) > 0.05) say(el, `height ${r.height} is not a whole pixel`)
    }

    for (const el of stage.querySelectorAll<HTMLElement>("input,textarea,select,button")) {
      const named = el.getAttribute("aria-label") || el.getAttribute("aria-labelledby") || (el as HTMLInputElement).labels?.length || el.textContent?.trim()
      if (!named) say(el, "has no name for screen readers")
      const ids = (el.getAttribute("aria-describedby") ?? "").split(" ").filter(Boolean)
      if (ids.some((id) => !document.getElementById(id))) say(el, "describedby points at nothing")
    }
    for (const el of stage.querySelectorAll<HTMLElement>("button:not(:disabled),a[href]")) {
      el.focus({ preventScroll: true, focusVisible: true } as FocusOptions)
      if (document.activeElement !== el || !el.matches(":focus-visible")) continue
      if (getComputedStyle(el).outlineStyle === "none") say(el, "no focus ring")
      el.blur()
    }
    if (stage.scrollWidth > stage.clientWidth) say(stage, "overflows sideways")
  }
  reach.remove()
  if (!document.hasFocus()) out.push("focus rings were not checked: press Tab on the page first, then run this again")
  scrollTo(0, 0)
  return out
}

Object.assign(window, { audit })
