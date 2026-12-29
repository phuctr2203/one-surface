"use client"

import { Component, createRef, type FocusEvent, type HTMLAttributes, type KeyboardEvent, type ReactNode } from "react"
import { isStill, spring } from "./motion"

const DURATION = 520
const EDGE = 12
const FOCUSABLE = "button:not(:disabled),input:not(:disabled),select,textarea,a[href],[tabindex='0']"

type Box = { left: number; top: number; width: number; height: number }

type Snapshot = { panel: Box; shared: Map<string, Box>; hadFocus: boolean }

export type SurfaceProps = {
  /** Name of the view being shown. Changing it morphs the surface. */
  view: string
  /** The view that sits in the page layout. Every other view grows over it. */
  rest?: string
  /** Accessible name while grown. */
  label: string
  /** Called on Escape, outside press, or focus leaving. Omit while work is in progress. */
  onDismiss?: () => void
  align?: "start" | "center" | "end"
  side?: "down" | "up"
  /** Fill the container width, as form fields do. */
  block?: boolean
  /** State colors. Use alert at rest only. */
  tone?: "surface" | "done" | "alert"
  /** Set when it sits inside a sentence. Put only spans in it. */
  inline?: boolean
  /** Low contrast at rest, full contrast once grown. For repeated or secondary controls. */
  quiet?: boolean
  children: ReactNode
}

const relativeTo = (r: Box, o: Box): Box => ({ left: r.left - o.left, top: r.top - o.top, width: r.width, height: r.height })

/** One line tall, so text that wraps in only one of the views still travels at the right size. */
const lineBox = (el: HTMLElement, origin: Box): Box => {
  const box = relativeTo(el.getBoundingClientRect(), origin)
  return { ...box, height: Math.min(box.height, parseFloat(getComputedStyle(el).lineHeight) || Infinity) }
}

const px = (b: Box) => ({ left: `${b.left}px`, top: `${b.top}px`, width: `${b.width}px`, height: `${b.height}px` })

export class Surface extends Component<SurfaceProps> {
  private host = createRef<HTMLDivElement>()
  private panel = createRef<HTMLDivElement>()
  private content = createRef<HTMLDivElement>()
  private running: Animation[] = []
  private restBox = { width: 0, height: 0 }
  private target = { width: 0, height: 0 }

  private isRest(props = this.props) {
    return props.view === (props.rest ?? "rest")
  }

  componentDidMount() {
    document.addEventListener("pointerdown", this.onOutsidePress)
    if (this.isRest()) this.restBox = this.size()
    else this.place()
    this.target = this.size()
  }

  componentWillUnmount() {
    document.removeEventListener("pointerdown", this.onOutsidePress)
    this.stop()
    this.handOffFocus()
  }

  getSnapshotBeforeUpdate(): Snapshot {
    const panel = this.panel.current!
    const origin = panel.getBoundingClientRect()
    const shared = new Map<string, Box>()
    for (const el of panel.querySelectorAll<HTMLElement>("[data-shared]"))
      shared.set(el.dataset.shared!, lineBox(el, origin))
    return {
      panel: relativeTo(origin, this.host.current!.getBoundingClientRect()),
      shared,
      hadFocus: panel.contains(document.activeElement),
    }
  }

  componentDidUpdate(prev: SurfaceProps, _: unknown, before: Snapshot) {
    const changed = prev.view !== this.props.view
    const content = this.content.current!
    if (!changed && this.running.length && Math.abs(content.offsetHeight - this.target.height) < 1) return

    this.stop()
    const host = this.host.current!
    const panel = this.panel.current!

    if (this.isRest()) {
      host.style.cssText = ""
      panel.style.left = panel.style.top = "0px"
      this.restBox = this.size()
    }
    this.holdSpace()
    if (!this.isRest()) this.place()
    this.target = this.size()

    const origin = panel.getBoundingClientRect()
    const after = relativeTo(origin, host.getBoundingClientRect())
    const moved = (Object.keys(after) as (keyof Box)[]).some((k) => Math.abs(after[k] - before.panel[k]) > 0.5)

    if (changed) this.moveFocus(before.hadFocus)
    if (changed && !this.isRest()) this.reveal(origin)
    if (isStill() || (!changed && !moved)) return this.settle()

    const timing = { duration: DURATION, easing: spring() }

    for (const el of content.querySelectorAll<HTMLElement>("[data-shared]")) {
      const from = before.shared.get(el.dataset.shared!)
      if (!from) continue
      const to = lineBox(el, origin)
      const start = `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.height / to.height})`
      this.running.push(
        el.animate([{ transform: start, transformOrigin: "0 0" }, { transform: "none", transformOrigin: "0 0" }], timing),
      )
    }
    if (changed) this.fadeIn(content, before.shared)

    const grow = panel.animate([px(before.panel), px(after)], timing)
    grow.onfinish = () => {
      this.settle()
      // Only now is there room to scroll as far as the surface reaches.
      if (changed && !this.isRest()) this.reveal(panel.getBoundingClientRect())
    }
    this.running.push(grow)
  }

  private size() {
    const { offsetWidth, offsetHeight } = this.panel.current!
    return { width: offsetWidth, height: offsetHeight }
  }

  private stop() {
    for (const a of this.running) a.cancel()
    this.running = []
  }

  private settle() {
    this.running = []
    if (this.isRest()) this.host.current!.style.cssText = ""
  }

  /** Keeps the resting footprint so neighbours never move. */
  private holdSpace() {
    const { style } = this.host.current!
    if (!this.props.block) style.width = `${this.restBox.width}px`
    style.height = `${this.restBox.height}px`
    style.zIndex = "50"
  }

  private place() {
    const { align = "start", side = "down" } = this.props
    const panel = this.panel.current!
    const host = this.host.current!.getBoundingClientRect()
    const { width, height } = this.size()
    const view = document.documentElement
    const spare = host.width - width
    const left = align === "end" ? spare : align === "center" ? spare / 2 : 0
    const maxLeft = view.clientWidth - EDGE - width - host.left
    const fitsDown = host.top + height <= view.clientHeight - EDGE
    const fitsUp = host.bottom - height >= EDGE
    const up = side === "up" ? fitsUp || !fitsDown : !fitsDown && fitsUp
    panel.style.left = `${Math.max(EDGE - host.left, Math.min(left, maxLeft))}px`
    panel.style.top = `${up ? host.height - height : 0}px`
  }

  private fadeIn(node: Element, shared: Map<string, Box>) {
    for (const child of node.children) {
      const id = (child as HTMLElement).dataset?.shared
      if (id && shared.has(id)) continue
      const holdsShared = [...child.querySelectorAll<HTMLElement>("[data-shared]")].some((el) => shared.has(el.dataset.shared!))
      if (holdsShared) this.fadeIn(child, shared)
      else
        this.running.push(
          child.animate([{ opacity: 0, filter: "blur(6px)" }, { opacity: 1, filter: "blur(0)" }], {
            duration: 280,
            delay: 70,
            easing: "ease-out",
            fill: "backwards",
          }),
        )
    }
  }

  private moveFocus(hadFocus: boolean) {
    if (this.isRest() && !hadFocus) return
    const content = this.content.current!
    const next = content.querySelector<HTMLElement>("[data-autofocus]") ?? content.querySelector<HTMLElement>(FOCUSABLE)
    ;(next ?? this.panel.current!).focus({ preventScroll: true })
    const list = next?.closest<HTMLElement>("[data-scroll]")
    if (next && list) list.scrollTop = next.offsetTop - (list.clientHeight - next.offsetHeight) / 2
  }

  /** Scrolls when the grown surface runs past the bottom of the screen, or of the scrolling area it is in. */
  private reveal(box: Box) {
    const behavior = isStill() ? "auto" : "smooth"
    let area = this.host.current!.parentElement
    while (area && !(area.scrollHeight > area.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(area).overflowY))) area = area.parentElement
    let { top } = box
    if (area && area !== document.documentElement && area !== document.body) {
      const edge = area.getBoundingClientRect()
      const by = Math.min(top + box.height + EDGE - edge.top - area.clientHeight, top - EDGE - edge.top)
      if (by > 0) {
        area.scrollBy({ top: by, behavior })
        top -= by
      }
    }
    const by = Math.min(top + box.height + EDGE - document.documentElement.clientHeight, top - EDGE)
    if (by > 0) window.scrollBy({ top: by, behavior })
  }

  /** When the item is removed with its surface, focus goes to the nearest control left. */
  private handOffFocus() {
    const host = this.host.current!
    if (!host.contains(document.activeElement)) return
    const all = [...document.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => !host.contains(el))
    const isAfter = (el: HTMLElement) => host.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING
    const nearest = [...all.filter(isAfter), ...all.filter((el) => !isAfter(el)).reverse()]
    setTimeout(() => {
      if (document.activeElement === document.body) nearest.find((el) => el.isConnected && !el.closest("[inert]"))?.focus({ preventScroll: true })
    })
  }

  private onOutsidePress = (e: PointerEvent) => {
    if (!this.isRest() && !this.panel.current!.contains(e.target as Node)) this.props.onDismiss?.()
  }

  private onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== "Escape" || this.isRest() || !this.props.onDismiss) return
    e.stopPropagation()
    this.props.onDismiss()
  }

  private onBlur = (e: FocusEvent) => {
    const to = e.relatedTarget as Node | null
    if (!this.isRest() && to && !this.panel.current!.contains(to)) this.props.onDismiss?.()
  }

  render() {
    const { view, label, block, tone = "surface", quiet, inline, children } = this.props
    const rest = this.isRest()
    const Box = (inline ? "span" : "div") as "div"
    const looks = {
      surface: quiet && rest ? "bg-quiet text-on-ground" : "bg-surface text-ink",
      done: "bg-done text-on-state",
      alert: "bg-alert text-on-state",
    }
    return (
      <Box ref={this.host} className={`relative ${block ? "block w-full" : "inline-block align-top"}`}>
        <Box
          ref={this.panel}
          role={rest ? undefined : "dialog"}
          aria-label={rest ? undefined : label}
          tabIndex={-1}
          onKeyDown={this.onKeyDown}
          onBlur={this.onBlur}
          className={`block box-border max-w-[calc(100vw-24px)] overflow-hidden rounded-surface transition-[background-color] duration-200 ${
            looks[tone]
          } ${rest ? "relative outline-none" : "absolute outline-6 outline-ground"} ${rest && block ? "w-full" : "w-max min-w-full"}`}
        >
          <Box key={view} ref={this.content} className="block">
            {children}
          </Box>
        </Box>
      </Box>
    )
  }
}

/** Give the same id in two views and the element travels between them. */
export function Shared({ id, className = "", ...props }: { id: string } & Omit<HTMLAttributes<HTMLSpanElement>, "id">) {
  return <span data-shared={id} className={`inline-block whitespace-nowrap ${className}`} {...props} />
}
