let region: HTMLElement | undefined

/** Has a screen reader say this. One box for the whole page, because readers miss a box that arrives together with its words. */
export function tell(words: string) {
  if (!region?.isConnected) {
    region = document.createElement("div")
    region.setAttribute("aria-live", "polite")
    region.style.cssText = "position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap"
    document.body.append(region)
  }
  const line = document.createElement("p")
  const box = region
  setTimeout(() => {
    line.textContent = words
    box.append(line)
  }, 100)
  setTimeout(() => line.remove(), 5000)
}

/** The words a screen reader finds in it. */
function wordsIn(el: Element): string {
  let out = ""
  for (const part of el.childNodes) {
    if (part instanceof Text) out += part.data
    if (!(part instanceof Element) || part.getAttribute("aria-hidden") === "true") continue
    const words = part.getAttribute("aria-label") ?? wordsIn(part)
    out += getComputedStyle(part).display.startsWith("inline") ? words : ` ${words} `
  }
  return out.replace(/\s+/g, " ")
}

/** For a message that appears: `<p ref={told}>Saved</p>`. It is read aloud when it arrives, and again when it changes. If the element is always there and only its words change, use role="status" instead. */
export function told(el: HTMLElement | null) {
  if (!el) return
  let last = ""
  let timer: ReturnType<typeof setTimeout>
  const say = () => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      const words = wordsIn(el).trim()
      if (words && words !== last) tell(words)
      last = words
    }, 50)
  }
  say()
  const eye = new MutationObserver(say)
  eye.observe(el, { childList: true, characterData: true, subtree: true })
  return () => {
    clearTimeout(timer)
    eye.disconnect()
  }
}
