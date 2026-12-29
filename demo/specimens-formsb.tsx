import { useId, useRef, useState, type ComponentType } from "react"
import { Button } from "../registry/one-surface/button"
import { DataList, DataRow } from "../registry/one-surface/data-row"
import { DragNumber } from "../registry/one-surface/drag-number"
import { Field, FIELD, INPUT, noteId } from "../registry/one-surface/field"
import { FilterBar, FilterWord } from "../registry/one-surface/filter-bar"
import { FilterChips } from "../registry/one-surface/filter-chips"
import { RangeWithCounts } from "../registry/one-surface/range-with-counts"
import { RichTextEditor } from "../registry/one-surface/rich-text-editor"
import { RulerSlider } from "../registry/one-surface/ruler-slider"
import { SettingRow } from "../registry/one-surface/settings"
import { ShortcutField, shortcutName } from "../registry/one-surface/shortcut-field"
import { useMac } from "../registry/one-surface/mac"
import { SignaturePad, type Signature } from "../registry/one-surface/signature-pad"
import { StatusLabel } from "../registry/one-surface/status-label"
import { StretchSlider } from "../registry/one-surface/stretch-slider"

const column = "mx-auto flex max-w-96 flex-col gap-8"
const dollars = (n: number) => `$${n.toLocaleString("en-US")}`

const invoices = [
  { id: "4812", customer: "Contoso", status: "late", amount: 860, month: "november", due: "Nov 28" },
  { id: "4815", customer: "Globex Logistics", status: "paid", amount: 2310, month: "november", due: "Nov 30" },
  { id: "4817", customer: "Adventure Works", status: "paid", amount: 7420, month: "december", due: "Dec 3" },
  { id: "4818", customer: "Contoso", status: "late", amount: 1180, month: "december", due: "Dec 5" },
  { id: "4820", customer: "Fabrikam Labs", status: "late", amount: 38000, month: "december", due: "Dec 8" },
  { id: "4822", customer: "Wetherby Freight", status: "late", amount: 640, month: "december", due: "Dec 12" },
  { id: "4824", customer: "Contoso", status: "paid", amount: 5180, month: "december", due: "Dec 15" },
  { id: "4826", customer: "Globex Logistics", status: "sent", amount: 2950, month: "december", due: "Dec 28" },
  { id: "4827", customer: "Adventure Works", status: "sent", amount: 1460, month: "december", due: "Dec 30" },
  { id: "4829", customer: "Fabrikam Labs", status: "sent", amount: 12400, month: "december", due: "Dec 31" },
]
type Invoice = (typeof invoices)[number]
const states: Record<string, "done" | "alert" | "waiting"> = { paid: "done", late: "alert", sent: "waiting" }
const customers = [...new Set(invoices.map((i) => i.customer))].sort()
const tally = (test: (i: Invoice) => boolean) => String(invoices.filter(test).length)

function Found({ list }: { list: Invoice[] }) {
  if (!list.length) return <p className="border-y border-on-ground/12 py-6 text-[16px] leading-6 tracking-[-0.015em] text-on-ground-muted">Nothing matches. Change one of the filters above.</p>
  return (
    <DataList label="Invoices">
      {list.map((i) => (
        <DataRow key={i.id} title={i.customer} detail={`Invoice ${i.id}, due ${i.due}`} value={<span className="flex flex-col items-end">{dollars(i.amount)}<StatusLabel state={states[i.status]}>{i.status[0].toUpperCase() + i.status.slice(1)}</StatusLabel></span>} />
      ))}
    </DataList>
  )
}

function Chips() {
  const [on, setOn] = useState<Record<string, string[]>>({ status: ["late"], amount: ["1000"] })
  const has = (id: string, v: string) => !on[id]?.length || on[id].includes(v)
  const list = invoices.filter((i) => has("status", i.status) && has("customer", i.customer) && has("month", i.month) && (!on.amount?.length || (on.amount[0] === "0" ? i.amount < 1000 : i.amount > Number(on.amount[0]))))
  return (
    <div className="mx-auto flex max-w-130 flex-col gap-6">
      <FilterChips
        label="Filter invoices"
        value={on}
        onChange={setOn}
        filters={[
          { id: "status", label: "Status", many: true, options: ["late", "sent", "paid"].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1), detail: tally((i) => i.status === v) })) },
          {
            id: "amount",
            label: "Amount",
            options: [
              { value: "0", label: "Under $1,000", detail: tally((i) => i.amount < 1000) },
              { value: "1000", label: "Over $1,000", detail: tally((i) => i.amount > 1000) },
              { value: "10000", label: "Over $10,000", detail: tally((i) => i.amount > 10000) },
            ],
          },
          { id: "customer", label: "Customer", many: true, options: customers.map((c) => ({ value: c, label: c, detail: tally((i) => i.customer === c) })) },
          { id: "month", label: "Due", options: [{ value: "november", label: "Due in November", detail: tally((i) => i.month === "november") }, { value: "december", label: "Due in December", detail: tally((i) => i.month === "december") }] },
        ]}
      />
      <div>
        <p role="status" className="pb-3 text-[16px] leading-6 font-medium tracking-[-0.02em]">
          {list.length === 1 ? "1 invoice" : `${list.length} invoices`}
        </p>
        <Found list={list} />
      </div>
    </div>
  )
}

const frames = [
  { value: "wide", label: "Wide", className: "h-6 w-11" },
  { value: "square", label: "Square", className: "size-8" },
  { value: "tall", label: "Tall", className: "h-10 w-7" },
  { value: "round", label: "Round", className: "size-9 rounded-full!" },
]

function Fields() {
  const id = useId()
  const year = useRef<HTMLInputElement>(null)
  const [month, setMonth] = useState("09")
  const [ends, setEnds] = useState("28")
  const [frame, setFrame] = useState<string>()
  const past = month.length === 2 && ends.length === 2 && Number(ends) * 12 + Number(month) < 26 * 12 + 12
  const wrong = Number(month) > 12 ? "There are only 12 months. Check the first number." : past ? "This card has run out. Use another one." : undefined
  const digits = (v: string) => v.replace(/\D/g, "").slice(0, 2)
  const about = { "aria-invalid": !!wrong, "aria-describedby": noteId(`${id}-card`, { hint: "It is on the front of your card.", error: wrong }), inputMode: "numeric" as const, className: `${INPUT} h-full w-7 flex-none! text-center tabular-nums` }
  return (
    <div className={column}>
      <Field id={`${id}-card`} label="Card ends" hint="It is on the front of your card." error={wrong}>
        <div className={`flex h-12 items-center gap-1 rounded-surface px-4 ${FIELD}`}>
          <input
            id={`${id}-card`}
            placeholder="MM"
            value={month}
            onChange={(e) => {
              const next = digits(e.target.value)
              setMonth(next)
              if (next.length === 2) year.current?.focus()
            }}
            {...about}
          />
          <span aria-hidden="true" className="text-[16px] text-on-ground-muted group-focus-within/field:text-ink-muted">
            /
          </span>
          <input ref={year} aria-label="Year the card ends" placeholder="YY" value={ends} onChange={(e) => setEnds(digits(e.target.value))} {...about} />
        </div>
      </Field>
      <Field id={`${id}-frame`} label="Shape of your picture" hint="You can move the picture inside it later." error={frame ? undefined : "Pick a shape to go on."}>
        <div role="radiogroup" aria-label="Shape of your picture" aria-describedby={`${id}-frame-note`} className="grid grid-cols-4 gap-1 rounded-surface bg-quiet p-1">
          {frames.map((f, i) => (
            <label key={f.value} className="group flex h-24 cursor-pointer flex-col items-center justify-between rounded-3xl pt-4 pb-2.5 text-[14px] leading-5 font-medium tracking-[-0.01em] outline-2 -outline-offset-2 outline-transparent transition-colors duration-200 hover:bg-on-ground/6 has-checked:bg-surface has-checked:text-ink has-focus-visible:outline-focus motion-reduce:transition-none">
              <input id={i ? undefined : `${id}-frame`} type="radio" name={`${id}-frame`} checked={frame === f.value} onChange={() => setFrame(f.value)} className="sr-only" />
              <span aria-hidden="true" className="grid h-10 place-items-center">
                <span className={`rounded-md border-2 border-current transition-[background-color] duration-200 group-has-checked:bg-current motion-reduce:transition-none ${f.className}`} />
              </span>
              {f.label}
            </label>
          ))}
        </div>
      </Field>
    </div>
  )
}

function Writing() {
  return (
    <div className="mx-auto flex max-w-120 flex-col gap-8">
      <RichTextEditor
        label="Message to the customer"
        hint="Paste from anywhere. Only simple formatting is kept."
        defaultValue={'<h3>Your invoice for December</h3><p>Hi Maya, here is <a href="https://northwind.example/invoices/4826">invoice 4826</a>. It is due on <strong>December 28</strong>.</p><ul><li>12 seats on the Team plan</li><li>Extra storage from December 5</li></ul>'}
      />
      <RichTextEditor label="Private note" placeholder="Only your team sees this" error="Write a short note first, so your team knows what changed." />
    </div>
  )
}

const calm = { status: "any", customer: "any", month: "any", order: "new" }

function Sentences() {
  const [say, setSay] = useState({ ...calm, status: "late", month: "december", order: "large" })
  const set = (key: keyof typeof calm) => (v: string) => setSay({ ...say, [key]: v })
  const fits = (own: string, v: string) => own === "any" || own === v
  const list = invoices.filter((i) => fits(say.status, i.status) && fits(say.customer, i.customer) && fits(say.month, i.month)).sort((a, b) => (say.order === "large" ? b.amount - a.amount : say.order === "small" ? a.amount - b.amount : Number(b.id) - Number(a.id)))
  const one = list.length === 1
  return (
    <div className="mx-auto flex max-w-160 flex-col gap-8">
      <FilterBar label="Filter invoices" count={list.length} onClear={Object.entries(calm).some(([k, v]) => say[k as keyof typeof calm] !== v) ? () => setSay(calm) : undefined}>
        {one ? "invoice that is" : "invoices that are"}{" "}
        <FilterWord label="Status" value={say.status} onChange={set("status")} options={[{ value: "any", label: "late, sent, or paid" }, { value: "late", label: "late" }, { value: "sent", label: "sent" }, { value: "paid", label: "paid" }]} /> from{" "}
        <FilterWord label="Customer" value={say.customer} onChange={set("customer")} options={[{ value: "any", label: "any customer" }, ...customers.map((c) => ({ value: c, label: c }))]} /> in{" "}
        <FilterWord label="Month it is due" value={say.month} onChange={set("month")} options={[{ value: "any", label: "any month" }, { value: "november", label: "November" }, { value: "december", label: "December" }]} after="," />{" "}
        <FilterWord label="Order" value={say.order} onChange={set("order")} options={[{ value: "new", label: "newest first" }, { value: "large", label: "largest first" }, { value: "small", label: "smallest first" }]} />
      </FilterBar>
      <Found list={list} />
    </div>
  )
}

function save(blob: Blob, name: string) {
  const link = document.createElement("a")
  link.href = URL.createObjectURL(blob)
  link.download = name
  link.click()
  URL.revokeObjectURL(link.href)
}

function Signatures() {
  const [mine, setMine] = useState<Signature>()
  return (
    <div className="mx-auto flex max-w-110 flex-col gap-8">
      <div>
        <p className="text-[28px] leading-9 tracking-[-0.045em]">Harbour office lease</p>
        <p className="mt-2 text-[16px] leading-6 tracking-[-0.015em] text-pretty text-on-ground-muted">Two years from January 1, 2027, at $2,400 a month. Maya Lindström signed on December 22.</p>
      </div>
      <SignaturePad label="Your signature" name={mine ? "Felix Tran, Dec 24, 2026" : "Felix Tran"} onChange={setMine} hint={mine ? undefined : "Use a finger, a pen, or the mouse."} />
      {mine && (
        <div className="flex flex-wrap gap-2">
          <Button look="quiet" onClick={async () => save(await mine.png(), "signature.png")}>
            Save as PNG
          </Button>
          <Button look="quiet" onClick={() => save(new Blob([mine.svg], { type: "image/svg+xml" }), "signature.svg")}>
            Save as SVG
          </Button>
        </div>
      )}
    </div>
  )
}

const actions = ["Search", "New invoice", "Mark as paid"]

function Shortcuts() {
  const mac = useMac()
  const [keys, setKeys] = useState<Record<string, string | undefined>>({ Search: "Mod+K", "New invoice": "Mod+Shift+I" })
  const taken = (own: string) => Object.fromEntries([...actions.filter((a) => a !== own && keys[a]).map((a) => [keys[a]!, a]), ["Mod+P", "Print"]])
  return (
    <div className={column}>
      {actions.map((a) => (
        <ShortcutField key={a} label={a} value={keys[a]} onChange={(v) => setKeys({ ...keys, [a]: v })} taken={taken(a)} hint={a === "Mark as paid" ? `Press it, then try ${shortcutName("Mod+K", mac)}.` : undefined} />
      ))}
      <ShortcutField label="Lock the screen" value="Mod+Alt+L" onChange={() => {}} disabled hint="Set by your company." />
    </div>
  )
}

function DragNumbers() {
  const [first, setFirst] = useState(3)
  const [again, setAgain] = useState(7)
  const [times, setTimes] = useState(4)
  const [fee, setFee] = useState(2.5)
  const [space, setSpace] = useState(50)
  const day = new Date(2027, 0, 8 - first)
  return (
    <div className="mx-auto flex max-w-110 flex-col gap-10">
      <div>
        <p className="text-[clamp(24px,6cqw,28px)] leading-11 tracking-[-0.04em] text-pretty">
          Send a reminder <DragNumber label="Days before it is due" value={first} onChange={setFirst} min={0} max={14} /> days before an invoice is due, then every <DragNumber label="Days between reminders" value={again} onChange={setAgain} min={1} max={30} /> days, up to{" "}
          <DragNumber label="Most reminders" value={times} onChange={setTimes} min={1} max={9} /> times.
        </p>
        <p className="mt-4 text-[16px] leading-6 tracking-[-0.015em] text-pretty text-on-ground-muted">An invoice due January 8 gets its first reminder on {day.toLocaleDateString("en-US", { month: "long", day: "numeric" })}.</p>
      </div>
      <div className="flex flex-col gap-3 border-t border-on-ground/12 pt-6">
        <SettingRow label="Late fee" detail="Added each month.">
          <span className="text-[20px] leading-9">
            <DragNumber label="Late fee" value={fee} onChange={setFee} min={0} max={10} step={0.5} format={(n) => `${n.toFixed(1)}%`} />
          </span>
        </SettingRow>
        <SettingRow label="Storage for each person" detail="Hold Shift to move faster.">
          <span className="text-[20px] leading-9">
            <DragNumber label="Storage for each person" value={space} onChange={setSpace} min={5} max={500} step={5} format={(n) => `${n} GB`} />
          </span>
        </SettingRow>
      </div>
    </div>
  )
}

/** How many homes are for rent in each $100, from $500 up. */
const homes = [1, 2, 3, 4, 5, 4, 6, 7, 6, 6, 4, 4, 3, 2, 3, 1, 2, 1, 1, 1]
const rents = homes.flatMap((n, i) => Array.from({ length: n }, (_, k) => 500 + i * 100 + [45, 20, 80, 65, 30, 95, 50][k]))

function Ranges() {
  const [rent, setRent] = useState<[number, number]>([900, 1600])
  return (
    <div className="mx-auto max-w-110">
      <RangeWithCounts label="Monthly rent" items={rents} value={rent} onChange={setRent} min={500} max={2500} step={50} noun={["home", "homes"]} format={dollars} />
    </div>
  )
}

function Rulers() {
  const [weight, setWeight] = useState(72)
  const [focus, setFocus] = useState(25)
  return (
    <div className="mx-auto flex max-w-110 flex-col gap-12">
      <RulerSlider label="Your weight" value={weight} onChange={setWeight} min={30} max={200} unit="kg" />
      <RulerSlider label="Focus time" value={focus} onChange={setFocus} min={5} max={120} step={5} every={6} unit="min" hint="Calls and messages wait until it ends." />
    </div>
  )
}

function Stretches() {
  const [volume, setVolume] = useState(64)
  const [light, setLight] = useState(28)
  const [see, setSee] = useState(100)
  return (
    <div className={`${column} gap-3!`}>
      <StretchSlider label="Volume" value={volume} onChange={setVolume} format={(n) => (n ? String(n) : "Muted")} />
      <StretchSlider label="Brightness" value={light} onChange={setLight} format={(n) => `${n}%`} />
      <StretchSlider label="Picture opacity" value={see} onChange={setSee} step={10} format={(n) => `${n}%`} hint="Pull past the end to feel the limit." />
      <StretchSlider label="Alarm" value={80} onChange={() => {}} format={(n) => `${n}%`} disabled hint="Set by your phone." />
    </div>
  )
}

export const formsb: { id: string; name: string; Show: ComponentType; frame?: "wide" | "full" }[] = [
  { id: "drag-number", name: "Drag number", Show: DragNumbers },
  { id: "field", name: "Field wrapper", Show: Fields },
  { id: "filter-bar", name: "Filter bar", Show: Sentences },
  { id: "filter-chips", name: "Filter chips", Show: Chips },
  { id: "range-with-counts", name: "Range with counts", Show: Ranges },
  { id: "rich-text-editor", name: "Rich text editor", Show: Writing },
  { id: "ruler-slider", name: "Ruler slider", Show: Rulers },
  { id: "shortcut-field", name: "Shortcut field", Show: Shortcuts },
  { id: "signature-pad", name: "Signature pad", Show: Signatures },
  { id: "stretch-slider", name: "Stretch slider", Show: Stretches },
]
