/** The box that scrolls around an element: the nearest one that can, or the page. */
export function scrollerOf(el: Element): HTMLElement {
  for (let up = el.parentElement; up && up !== document.body; up = up.parentElement) if (/auto|scroll/.test(getComputedStyle(up).overflowY)) return up
  return document.scrollingElement as HTMLElement
}

/** Listens to that box. The page reports its scrolling on the document. */
export function onScroll(box: HTMLElement, run: () => void) {
  const from = box === document.scrollingElement ? document : box
  from.addEventListener("scroll", run, { passive: true })
  return () => from.removeEventListener("scroll", run)
}
