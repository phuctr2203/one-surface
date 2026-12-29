import { useState, type ComponentType, type ReactNode } from "react"
import { ButtonGroup } from "../registry/one-surface/button-group"
import { Checkbox } from "../registry/one-surface/checkbox"
import { CopyButton, CopyValue } from "../registry/one-surface/copy-button"
import { FloatingToolbar } from "../registry/one-surface/floating-toolbar"
import { HoldToConfirm } from "../registry/one-surface/hold-to-confirm"
import { RightClickMenu } from "../registry/one-surface/right-click-menu"
import { SplitButton } from "../registry/one-surface/split-button"
import { SwipeRow } from "../registry/one-surface/swipe-row"
import { ThemeSwitch } from "../registry/one-surface/theme-switch"
import { ToggleGroup } from "../registry/one-surface/toggle-group"
import { UndoLine } from "../registry/one-surface/undo-line"

const column = "mx-auto flex max-w-96 flex-col gap-8"
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

export const Icon = ({ d, size = 20 }: { d: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" className="block shrink-0" aria-hidden="true">
    <path d={d} />
  </svg>
)

const icons = {
  undo: "M8 5L3.5 9.5 8 14M3.5 9.5H15a5.5 5.5 0 0 1 0 11h-4",
  redo: "M16 5l4.5 4.5L16 14M20.5 9.5H9a5.5 5.5 0 0 0 0 11h4",
  bold: "M7 4.5h6a3.75 3.75 0 0 1 0 7.5H7zM7 12h7.25a3.75 3.75 0 0 1 0 7.5H7z",
  italic: "M10 4.5h8M6 19.5h8M14.5 4.5l-5 15",
  underline: "M7 4v7a5 5 0 0 0 10 0V4M6 20.5h12",
  strike: "M4 12h16M16.5 7.5C16 5.5 14.3 4.5 12 4.5c-2.6 0-4.5 1.3-4.5 3.5M7.5 16c.4 2.2 2.2 3.5 4.7 3.5 2.7 0 4.8-1.3 4.8-3.7",
  archive: "M4 8.5v9A2.5 2.5 0 0 0 6.5 20h11a2.5 2.5 0 0 0 2.5-2.5v-9M3 4.5h18v4H3zM10 12.5h4",
  tag: "M3.5 11.5v-6a2 2 0 0 1 2-2h6l9 9a2 2 0 0 1 0 2.8l-5.2 5.2a2 2 0 0 1-2.8 0zM8 8h.01",
  bin: "M4 6.5h16M9 6.5V4h6v2.5M6 6.5l1 13.5h10l1-13.5",
}

function Copies() {
  return (
    <div className={column}>
      <div className="flex flex-wrap gap-2">
        <CopyButton text="https://northwind.example/join/8f2k" label="Copy link" />
        <CopyButton text="npm install" />
      </div>
      <CopyValue label="Invite link" value="https://northwind.example/join/8f2k-9d1m-felix" hint="Works for 7 days." />
      <CopyValue label="Order number" value="NW-4821" />
    </div>
  )
}

function Groups() {
  const [at, setAt] = useState(2)
  const [last, setLast] = useState("Nothing pressed yet.")
  const say = (what: string) => () => setLast(`${what} pressed.`)
  return (
    <div className={column}>
      <p role="status" className="text-[14px] leading-5 text-on-ground-muted">
        {last}
      </p>
      <div className="flex flex-wrap items-start gap-3">
        <ButtonGroup
          label="History"
          actions={[
            { label: "Undo", icon: <Icon d={icons.undo} />, disabled: !at, onSelect: () => setAt(at - 1) },
            { label: "Redo", icon: <Icon d={icons.redo} />, disabled: at === 3, onSelect: () => setAt(at + 1) },
          ]}
        />
        <span className="self-center text-[16px] leading-6 tracking-[-0.015em]">{at === 0 ? "No changes" : at === 1 ? "1 change" : `${at} changes`}</span>
      </div>
      <div>
        <ButtonGroup label="Message" actions={["Reply", "Forward", "Snooze"].map((label) => ({ label, onSelect: say(label) }))} />
      </div>
      <div>
        <ButtonGroup label="Zoom" actions={[{ label: "Fit", onSelect: say("Fit") }, { label: "100%", onSelect: say("100%") }]} />
      </div>
    </div>
  )
}

function Toggles() {
  const [style, setStyle] = useState(["bold", "italic"])
  return (
    <div className={column}>
      <div>
        <ToggleGroup
          label="Text style"
          value={style}
          onChange={setStyle}
          options={[
            { value: "bold", label: "Bold", icon: <Icon d={icons.bold} /> },
            { value: "italic", label: "Italic", icon: <Icon d={icons.italic} /> },
            { value: "underline", label: "Underline", icon: <Icon d={icons.underline} /> },
            { value: "strike", label: "Cross out", icon: <Icon d={icons.strike} /> },
          ]}
        />
      </div>
      <p className={`text-[28px] leading-9 tracking-[-0.04em] ${style.includes("bold") ? "font-medium" : ""} ${style.includes("italic") ? "italic" : ""}`} style={{ textDecoration: [style.includes("underline") && "underline", style.includes("strike") && "line-through"].filter(Boolean).join(" ") || undefined }}>
        The quick brown fox
      </p>
      <div>
        <ToggleGroup label="Days" defaultValue={["mon", "tue", "thu"]} options={["Mon", "Tue", "Wed", "Thu", "Fri"].map((d) => ({ value: d.toLowerCase(), label: d }))} />
      </div>
    </div>
  )
}

const ways = [
  { value: "now", label: "Send now", detail: "It reaches them in a minute or two.", doneLabel: "Invoice sent" },
  { value: "morning", label: "Send tomorrow", detail: "At 9:00 in their time zone.", doneLabel: "Goes out at 9:00" },
  { value: "draft", label: "Save for later", detail: "Only your team can see it.", doneLabel: "Draft saved" },
]

let tried = false
const flaky = async () => {
  await wait(900)
  tried = !tried
  if (tried) throw new Error("demo")
}

function Splits() {
  return (
    <div className="mx-auto flex min-h-60 max-w-160 flex-wrap content-start justify-center gap-3">
      <SplitButton ways={ways} onRun={() => wait(900)} />
      <SplitButton
        quiet
        ways={[
          { value: "publish", label: "Publish", detail: "Everyone can read it.", doneLabel: "Published" },
          { value: "team", label: "Share with team", detail: "12 people at Northwind.", doneLabel: "Shared" },
        ]}
        failedLabel="We couldn't reach the server. Your text is still here."
        onRun={flaky}
      />
    </div>
  )
}

function Holds() {
  return (
    <div className="mx-auto flex min-h-52 max-w-160 flex-wrap content-start justify-center gap-3">
      <HoldToConfirm label="Stop server" consequence="12 people are using it right now, and they will be signed out." doneLabel="Server stopped" onConfirm={() => wait(900)} />
      <HoldToConfirm label="Empty the bin" consequence="This removes 48 files. You can't undo it." doneLabel="Bin emptied" onConfirm={() => wait(900)} seconds={2} />
    </div>
  )
}

function Themes() {
  return (
    <div className={column}>
      <div className="flex items-center justify-between gap-4 border-y border-on-ground/12 py-3">
        <span className="text-[16px] font-medium tracking-[-0.02em]">Appearance</span>
        <ThemeSwitch align="end" />
      </div>
    </div>
  )
}

const files = [
  { name: "Q4 report", kind: "PDF", size: "2.4 MB" },
  { name: "Price list", kind: "Sheet", size: "86 KB" },
  { name: "Logo", kind: "Picture", size: "12 KB" },
]

function FileFace({ name, kind, size }: { name: string; kind: string; size: string }) {
  return (
    <span className="flex h-28 flex-col justify-between px-6.5 py-5">
      <span className="text-[20px] leading-7 font-medium tracking-[-0.03em]">{name}</span>
      <span className="text-[14px] leading-5 tracking-[-0.01em] text-current/75">
        {kind}, {size}
      </span>
    </span>
  )
}

function RightClicks() {
  const [last, setLast] = useState("Right-click a file, or hold it on a phone.")
  return (
    <div className="mx-auto max-w-160">
      <p role="status" className="pb-4 text-[14px] leading-5 text-on-ground-muted">
        {last}
      </p>
      <div className="@container min-h-84">
        <div className="grid gap-2 @md:grid-cols-3">
          {files.map((f, i) => (
            <RightClickMenu
              key={f.name}
              label={f.name}
              align={i === 2 ? "end" : "start"}
              onOpen={() => setLast(`${f.name} opened.`)}
              actions={["Open", "Rename", "Make a copy", "Move to bin"].map((label) => ({ label, danger: label === "Move to bin", onSelect: () => setLast(`${label}: ${f.name}.`) }))}
            >
              <FileFace {...f} />
            </RightClickMenu>
          ))}
        </div>
      </div>
    </div>
  )
}

const bills = ["Northwind Traders", "Fabrikam Labs", "Globex Logistics", "Contoso", "Adventure Works", "Wetherby Freight"]

function Toolbars() {
  const [left, setLeft] = useState(bills)
  const [on, setOn] = useState<string[]>([])
  const remove = () => {
    setLeft(left.filter((b) => !on.includes(b)))
    setOn([])
  }
  return (
    <div className="mx-auto max-w-160">
      <ul className="pb-6">
        {left.map((b) => (
          <li key={b} className="border-b border-on-ground/12 py-1.5">
            <Checkbox label={b} checked={on.includes(b)} onChange={() => setOn(on.includes(b) ? on.filter((x) => x !== b) : [...on, b])} />
          </li>
        ))}
        {!left.length && <li className="py-4 text-[16px] leading-6 text-on-ground-muted">All done. Nothing is left to sort.</li>}
      </ul>
      <FloatingToolbar
        count={on.length}
        rest={left.length === 1 ? "1 invoice" : `${left.length} invoices`}
        onClear={() => setOn([])}
        actions={[
          { label: "Archive", icon: <Icon d={icons.archive} />, onSelect: remove },
          { label: "Label", icon: <Icon d={icons.tag} />, onSelect: () => setOn([]) },
          { label: "Delete", icon: <Icon d={icons.bin} />, danger: true, onSelect: remove },
        ]}
      />
    </div>
  )
}

const mail = [
  { from: "Maya Lindström", what: "The new price list is ready", time: "14:20" },
  { from: "Omar Haddad", what: "Can we move Thursday's call?", time: "11:05" },
  { from: "Zoë Martínez", what: "Photos from the Lisbon office", time: "Mon" },
]

function Swipes() {
  const [state, setState] = useState<Record<string, "done" | "gone" | undefined>>({})
  const set = (from: string, to?: "done" | "gone") => setState((s) => ({ ...s, [from]: to }))
  const row = (m: (typeof mail)[number]): ReactNode => (
    <div className="flex items-center justify-between gap-4 bg-ground py-3.5">
      <div className="min-w-0">
        <p className="truncate text-[16px] leading-6 font-medium tracking-[-0.02em]">{m.from}</p>
        <p className="truncate text-[14px] leading-5 tracking-[-0.01em] text-on-ground-muted">{m.what}</p>
      </div>
      <span className="shrink-0 text-[14px] leading-5 text-on-ground-muted tabular-nums">{m.time}</span>
    </div>
  )
  return (
    <ul className="mx-auto max-w-110">
      {mail.map((m) => (
        <li key={m.from} className="border-b border-on-ground/12">
          {state[m.from] ? (
            state[m.from] === "gone" ? (
              <UndoLine label={`Deleted the message from ${m.from}`} onUndo={() => set(m.from)} onDone={() => set(m.from)} />
            ) : (
              <UndoLine label={`Marked ${m.from} as done`} onUndo={() => set(m.from)} onDone={() => set(m.from)} />
            )
          ) : (
            <SwipeRow label={`the message from ${m.from}`} start={{ label: "Done", tone: "done", onSelect: () => set(m.from, "done") }} end={{ label: "Delete", tone: "danger", onSelect: () => set(m.from, "gone") }}>
              {row(m)}
            </SwipeRow>
          )}
        </li>
      ))}
    </ul>
  )
}

export const actions: { id: string; name: string; Show: ComponentType }[] = [
  { id: "copy-button", name: "Copy button", Show: Copies },
  { id: "button-group", name: "Button group", Show: Groups },
  { id: "toggle-group", name: "Toggle group", Show: Toggles },
  { id: "split-button", name: "Split button", Show: Splits },
  { id: "hold-to-confirm", name: "Hold to confirm", Show: Holds },
  { id: "theme-switch", name: "Theme switch", Show: Themes },
  { id: "right-click-menu", name: "Right-click menu", Show: RightClicks },
  { id: "floating-toolbar", name: "Floating toolbar", Show: Toolbars },
  { id: "swipe-row", name: "Swipe row", Show: Swipes },
]
