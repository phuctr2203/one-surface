"use client"

import { useEffect, useId, useLayoutEffect, useRef, useState, type ClipboardEvent, type FocusEvent, type KeyboardEvent } from "react"
import { FieldNote, noteId, type FieldProps } from "./field"
import { isStill } from "./motion"
import { ToggleGroup } from "./toggle-group"

const BLOCK = "p,div,section,article,header,footer,main,h1,h2,h3,h4,h5,h6,blockquote,ul,ol,li,table,tbody,thead,tr,pre,figure,dl,dt,dd"
const DROP = "script,style,meta,link,title,head,noscript,template,iframe,object,svg,button,input,select,textarea,video,audio,canvas"

/** Keeps paragraphs, one heading size, quotes, lists, bold, italic, and links. Everything else is dropped, and its words stay. */
export function cleanHtml(html: string) {
  const page = new DOMParser().parseFromString(html, "text/html")
  const make = (tag: string) => page.createElement(tag)

  const inline = (from: Node, to: Element) => {
    for (const node of from.childNodes) {
      if (node.nodeType === Node.TEXT_NODE) to.append(node.textContent!.replace(/[\n\t]+/g, " "))
      if (!(node instanceof HTMLElement) || node.matches(DROP)) continue
      if (node.matches("br")) {
        to.append(make("br"))
        continue
      }
      let into = to
      const wrap = (tag: string) => into.appendChild(make(tag))
      const { fontWeight: weight, fontStyle } = node.style
      const light = weight === "normal" || Number(weight) < 600
      if (weight === "bold" || Number(weight) >= 600 || (node.matches("b,strong") && !(weight && light))) into = wrap("strong")
      if (fontStyle === "italic" || (node.matches("i,em") && fontStyle !== "normal")) into = wrap("em")
      const href = node.matches("a") && node.getAttribute("href")?.trim()
      if (href && /^(https?:|mailto:|tel:)/i.test(href)) {
        into = wrap("a")
        into.setAttribute("href", href)
      }
      inline(node, into)
    }
  }

  const list = (from: Element, to: Element) => {
    const own = to.appendChild(make(from.localName))
    for (const item of from.children) {
      if (item.matches("ul,ol")) list(item, own.lastElementChild ?? own.appendChild(make("li")))
      if (!item.matches("li")) continue
      const li = own.appendChild(make("li"))
      const inner = [...item.querySelectorAll(":scope > ul, :scope > ol")]
      const words = item.cloneNode(true) as Element
      words.querySelectorAll("ul,ol").forEach((l) => l.remove())
      inline(words, li)
      inner.forEach((l) => list(l, li))
    }
  }

  const blocks = (from: Node, to: Element) => {
    let line: Element | undefined
    const end = () => {
      if (line && (line.textContent!.trim() || line.querySelector("br"))) to.append(line)
      line = undefined
    }
    for (const node of from.childNodes) {
      const el = node instanceof HTMLElement ? node : undefined
      if (el?.matches(DROP) || node.nodeType === Node.COMMENT_NODE) continue
      if (!el || !(el.matches(BLOCK) || el.querySelector(BLOCK))) {
        line ??= make("p")
        const holder = make("span")
        holder.append(node.cloneNode(true))
        inline(holder, line)
        continue
      }
      end()
      if (el.matches("ul,ol")) list(el, to)
      else if (el.matches("blockquote")) blocks(el, to.appendChild(make("blockquote")))
      else if (el.querySelector(BLOCK) && !el.matches("tr")) blocks(el, to)
      else {
        line = make(el.matches("h1,h2,h3,h4,h5,h6") ? "h3" : "p")
        if (el.matches("tr")) for (const cell of el.children) (inline(cell, line), line.append(" "))
        else inline(el, line)
        end()
      }
    }
    end()
  }

  const out = make("div")
  blocks(page.body, out)
  const blank = (el: Element | null) => el && !el.textContent!.trim()
  while (blank(out.firstElementChild)) out.firstElementChild!.remove()
  while (blank(out.lastElementChild)) out.lastElementChild!.remove()
  return out.innerHTML
}

/** How the text looks. Put it on the box that shows the saved text, too. */
export const WRITING =
  "text-[16px] leading-6 tracking-[-0.015em] wrap-anywhere [&>*+*]:mt-3 [&_a]:underline [&_a]:decoration-[1.5px] [&_a]:underline-offset-3 [&_blockquote]:border-l-2 [&_blockquote]:border-current [&_blockquote]:pl-4 [&_h3]:text-[22px] [&_h3]:leading-7 [&_h3]:font-medium [&_h3]:tracking-[-0.035em] [&_li+li]:mt-1 [&_ol]:list-decimal [&_ol]:pl-6 [&_strong]:font-medium [&_b]:font-medium [&_ul]:list-disc [&_ul]:pl-6 [&_li>ul]:mt-1 [&_li>ol]:mt-1"

const icon = (d: string) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" className="block shrink-0" aria-hidden="true">
    <path d={d} />
  </svg>
)
const words = [
  { value: "bold", label: "Bold", icon: icon("M7 4.5h6a3.75 3.75 0 0 1 0 7.5H7zM7 12h7.25a3.75 3.75 0 0 1 0 7.5H7z") },
  { value: "italic", label: "Italic", icon: icon("M10 4.5h8M6 19.5h8M14.5 4.5l-5 15") },
  { value: "link", label: "Link", icon: icon("M10 14a4.5 4.5 0 0 0 6.4 0l3.2-3.2a4.5 4.5 0 0 0-6.4-6.4L12 5.6M14 10a4.5 4.5 0 0 0-6.4 0l-3.2 3.2a4.5 4.5 0 0 0 6.4 6.4l1.2-1.2") },
]
const shapes = [
  { value: "h3", label: "Heading", icon: icon("M6 4.5v15M18 4.5v15M6 12h12") },
  { value: "blockquote", label: "Quote", icon: icon("M4.5 5v14M10 7.5h10M10 12h10M10 16.5h6") },
  { value: "ul", label: "Bulleted list", icon: icon("M10 6h10M10 12h10M10 18h10M4.5 6h.01M4.5 12h.01M4.5 18h.01") },
  { value: "ol", label: "Numbered list", icon: icon("M11 6h9M11 12h9M11 18h9M4 4.5l1.5-1V9M4 15.2c.3-.9 2.8-1 2.8.5 0 1.3-2.8 1.8-2.8 3.8h3") },
]
const EMPTY = "<p><br></p>"
const run = (command: string, value?: string) => document.execCommand(command, false, value)
const MARK = "link-words"
/** Browsers only see words as bold from weight 600. Without made-up weights they still show the 500 of the font. */
const BOLD = "[font-synthesis-weight:none] [&_b]:font-[700]! [&_strong]:font-[700]!"

type Props = FieldProps & {
  /** Safe HTML to start with, such as what onChange gave you last time. */
  defaultValue?: string
  /** Gets clean HTML, or "" when there are no words. */
  onChange?: (html: string) => void
  placeholder?: string
  disabled?: boolean
}

/** Writing with bold, links, lists, headings, and quotes. The tools stay calm until you write, and the link tool grows into its own address field. */
export function RichTextEditor({ label, hint, error, defaultValue = "", onChange, placeholder, disabled }: Props) {
  const id = useId()
  const box = useRef<HTMLDivElement>(null)
  const text = useRef<HTMLDivElement>(null)
  const tools = useRef<HTMLDivElement>(null)
  const address = useRef<HTMLInputElement>(null)
  const place = useRef<Range>(undefined)
  const [on, setOn] = useState(false)
  const [marks, setMarks] = useState<string[]>([])
  const [empty, setEmpty] = useState(!defaultValue)
  const [link, setLink] = useState<{ was: string; url: string; from: string; open: boolean; wrong?: string }>({ was: "", url: "", from: "inset(0 50% 0 50%)", open: false })
  const [first] = useState(defaultValue)

  useLayoutEffect(() => {
    text.current!.innerHTML = cleanHtml(first) || EMPTY
  }, [first])

  useEffect(() => {
    const look = () => {
      const now = getSelection()
      if (!now?.rangeCount || !text.current!.contains(now.anchorNode)) return
      place.current = now.getRangeAt(0).cloneRange()
      const at = now.anchorNode instanceof Element ? now.anchorNode : now.anchorNode!.parentElement!
      const inside = (tag: string) => text.current!.contains(at.closest(tag)) && at.closest(tag) !== text.current
      const block = ["ul", "ol", "blockquote", "h3"].find(inside)
      setMarks([document.queryCommandState("bold") && block !== "h3" && "bold", document.queryCommandState("italic") && "italic", inside("a") && "link", block].filter((m) => typeof m === "string"))
    }
    document.addEventListener("selectionchange", look)
    return () => {
      document.removeEventListener("selectionchange", look)
      if (typeof Highlight !== "undefined") CSS.highlights.delete(MARK)
    }
  }, [])

  const tell = () => {
    const el = text.current!
    if (!el.firstElementChild) {
      el.innerHTML = EMPTY
      getSelection()?.collapse(el.firstChild, 0)
    }
    const nothing = !el.textContent!.trim() && !el.querySelector("ul,ol,blockquote,h3")
    setEmpty(nothing)
    onChange?.(el.textContent!.trim() ? cleanHtml(el.innerHTML) : "")
  }

  /** Puts the cursor back where it was before a tool or the address field took over. */
  const back = () => {
    text.current!.focus({ preventScroll: true })
    const now = getSelection()!
    if (!place.current) return now.selectAllChildren(text.current!), now.collapseToEnd()
    now.removeAllRanges()
    now.addRange(place.current)
  }

  const start = () => {
    run("defaultParagraphSeparator", "p")
    run("styleWithCSS", "false")
  }

  const openLink = () => {
    back()
    const now = getSelection()!
    const at = now.anchorNode instanceof Element ? now.anchorNode : now.anchorNode?.parentElement
    const old = at?.closest("a")
    if (old && text.current!.contains(old)) {
      const all = document.createRange()
      all.selectNodeContents(old)
      now.removeAllRanges()
      now.addRange(all)
    }
    place.current = now.getRangeAt(0).cloneRange()
    if (typeof Highlight !== "undefined") CSS.highlights.set(MARK, new Highlight(place.current))
    const bar = tools.current!.getBoundingClientRect()
    const r = tools.current!.querySelector('[aria-label="Link"]')!.getBoundingClientRect()
    const was = old?.getAttribute("href") ?? ""
    setLink({ was, url: was, from: `inset(2px ${bar.right - r.right}px 2px ${r.left - bar.left}px round 22px)`, open: true })
    requestAnimationFrame(() => address.current?.select())
  }
  const closeLink = () => {
    CSS.highlights?.delete(MARK)
    setLink((l) => ({ ...l, open: false, wrong: undefined }))
    back()
  }
  const saveLink = () => {
    const typed = link.url.trim()
    const url = !typed || /^(https?:|mailto:|tel:)/i.test(typed) ? typed : /^[^\s/]+@[^\s/]+\.\w+$/.test(typed) ? `mailto:${typed}` : `https://${typed}`
    if (url && (/\s/.test(url) || !URL.canParse(url) || (/^http/i.test(url) && !/\.\w|localhost/.test(new URL(url).hostname)))) {
      if (!isStill()) address.current!.animate([0, -5, 5, -3, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 300, easing: "ease-out" })
      return setLink({ ...link, wrong: "That isn't a web address yet. It should look like northwind.example." })
    }
    if (!url && !link.was) return closeLink()
    closeLink()
    if (!url) run("unlink")
    else if (getSelection()!.isCollapsed) {
      const a = document.createElement("a")
      a.href = url
      a.textContent = typed.replace(/^(https?:\/\/|mailto:|tel:)/i, "")
      run("insertHTML", a.outerHTML)
    } else run("createLink", url)
    getSelection()!.collapseToEnd()
    tell()
  }

  const toggle = (name: string) => {
    if (name === "link") return openLink()
    back()
    start()
    const lit = marks.includes(name)
    if (name === "bold" || name === "italic") run(name)
    else {
      if (marks.includes("blockquote")) run("outdent")
      if (name === "ul" || name === "ol") {
        if (marks.includes("h3")) run("formatBlock", "p")
        run(name === "ul" ? "insertUnorderedList" : "insertOrderedList")
        if (lit) run("formatBlock", "p")
      } else {
        if (marks.includes("ul")) run("insertUnorderedList")
        if (marks.includes("ol")) run("insertOrderedList")
        run("formatBlock", lit ? "p" : name)
      }
    }
    tell()
  }
  const press = (own: string[]) => (next: string[]) => {
    const now = marks.filter((m) => own.includes(m))
    const changed = own.find((o) => now.includes(o) !== next.includes(o))
    if (changed) toggle(changed)
  }

  const onPaste = (e: ClipboardEvent) => {
    e.preventDefault()
    start()
    const plain = e.clipboardData.getData("text/plain")
    const rich = cleanHtml(e.clipboardData.getData("text/html"))
    if (/^https?:\/\/\S+$/.test(plain.trim()) && !getSelection()!.isCollapsed) run("createLink", plain.trim())
    else if (rich) run("insertHTML", /^<p>((?!<\/p>)[^])*<\/p>$/.test(rich) ? rich.slice(3, -4) : rich)
    else run("insertText", plain)
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault()
      e.stopPropagation()
      return openLink()
    }
    const at = getSelection()?.anchorNode
    const line = at instanceof Element ? at : at?.parentElement
    if (e.key === "Enter" && !e.shiftKey && line?.closest("blockquote") && !line.closest("blockquote > *, blockquote")!.textContent!.trim()) {
      e.preventDefault()
      run("outdent")
      run("formatBlock", "p")
      tell()
    }
  }

  const onBlur = (e: FocusEvent) => {
    if (box.current!.contains(e.relatedTarget)) return
    setOn(false)
    setMarks([])
    if (!link.open) return
    CSS.highlights?.delete(MARK)
    setLink({ ...link, open: false, wrong: undefined })
  }

  const note = link.wrong ?? error
  const plainPress = "h-11 shrink-0 cursor-pointer rounded-[22px] text-[15px] font-medium tracking-[-0.02em] whitespace-nowrap transition-colors duration-150 outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none"

  return (
    <div data-off={disabled || undefined} className="flex w-full flex-col">
      <span id={`${id}-label`} onClick={() => text.current!.focus()} className="self-start px-5 pb-2 text-[14px] leading-5 font-medium tracking-[-0.01em]">
        {label}
      </span>
      <div
        ref={box}
        data-flip={on ? "" : undefined}
        onFocus={() => !disabled && setOn(true)}
        onBlur={onBlur}
        className={`flex flex-col rounded-surface outline-2 -outline-offset-2 transition-[background-color,color] duration-200 ease-out motion-reduce:transition-none ${on ? "bg-ground text-on-ground" : disabled ? "bg-quiet/50 text-on-ground-muted" : "bg-quiet text-on-ground"} ${error && !on ? "outline-on-ground-alert" : "outline-transparent"}`}
      >
        <div className="relative order-2">
          {empty && placeholder && (
            <span aria-hidden="true" className="pointer-events-none absolute inset-x-6.5 top-2 truncate text-[16px] leading-6 tracking-[-0.015em] text-on-ground-muted">
              {placeholder}
            </span>
          )}
          <div
            ref={text}
            contentEditable={!disabled}
            suppressContentEditableWarning
            role="textbox"
            aria-multiline="true"
            aria-labelledby={`${id}-label`}
            aria-invalid={!!error}
            aria-disabled={disabled}
            aria-describedby={noteId(id, { hint, error: note })}
            onInput={tell}
            onPaste={onPaste}
            onDrop={(e) => e.preventDefault()}
            onKeyDown={onKeyDown}
            className={`min-h-36 px-6.5 pt-2 pb-6 outline-none [&::highlight(link-words)]:bg-on-ground/18 [&_*::highlight(link-words)]:bg-on-ground/18 ${WRITING} ${BOLD}`}
          />
        </div>
        {!disabled && (
          <div
            ref={tools}
            onMouseDown={(e) => !(e.target instanceof HTMLInputElement) && e.preventDefault()}
            className={`relative order-1 m-3 mb-1 ${on ? "" : "[--ground:var(--quiet)] [--on-ground:var(--on-ground-muted)]"}`}
          >
            <div inert={link.open} className={`flex flex-wrap gap-1 transition-opacity duration-200 motion-reduce:transition-none ${link.open ? "*:last:opacity-40" : ""}`}>
              <ToggleGroup label="Words" options={words} value={marks} onChange={press(["bold", "italic", "link"])} />
              <ToggleGroup label="Paragraph" options={shapes} value={marks} onChange={press(["h3", "blockquote", "ul", "ol"])} />
            </div>
            <form
              inert={!link.open}
              noValidate
              onSubmit={(e) => {
                e.preventDefault()
                saveLink()
              }}
              onKeyDown={(e) => {
                if (e.key !== "Escape") return
                e.stopPropagation()
                closeLink()
              }}
              style={{ clipPath: link.open ? "inset(0px 0px 0px 0px round 24px)" : link.from }}
              className={`absolute inset-x-0 top-0 z-20 flex h-12 items-center gap-0.5 bg-surface pr-0.5 pl-4.5 text-ink ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none ${link.open ? "transition-[clip-path] duration-420" : "invisible [transition:clip-path_320ms_cubic-bezier(.22,1,.36,1),visibility_0s_320ms]"}`}
            >
              <input
                ref={address}
                type="text"
                inputMode="url"
                aria-label="Address of the link"
                autoComplete="off"
                spellCheck={false}
                placeholder="Web address or email"
                value={link.url}
                onChange={(e) => setLink({ ...link, url: e.target.value, wrong: undefined })}
                className="h-full min-w-0 flex-1 bg-transparent text-[16px] leading-6 tracking-[-0.015em] outline-none placeholder:text-ink-muted"
              />
              <button type="button" aria-label="Go back without a link" onClick={closeLink} className={`${plainPress} grid w-11 place-items-center hover:bg-sunken`}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
              <button type="submit" className={`${plainPress} bg-ink px-4.5 text-surface`}>
                {link.was ? (link.url.trim() ? "Save" : "Remove") : "Add"}
              </button>
            </form>
          </div>
        )}
      </div>
      <FieldNote id={id} hint={hint} error={note} />
    </div>
  )
}
