import { useEffect, useState, type ComponentType } from "react"
import { AddressField, type Address } from "../registry/one-surface/address-field"
import { ColorPicker } from "../registry/one-surface/color-picker"
import { InlineEdit } from "../registry/one-surface/inline-edit"
import { MentionField, type Mentions } from "../registry/one-surface/mention-field"
import { MoneyField } from "../registry/one-surface/money-field"
import { MultiSelect } from "../registry/one-surface/multi-select"
import { PhoneField } from "../registry/one-surface/phone-field"
import { Rating, RatingValue } from "../registry/one-surface/rating"
import { SearchField } from "../registry/one-surface/search-field"
import { TimePicker } from "../registry/one-surface/time-picker"

const column = "mx-auto flex max-w-96 flex-col gap-8"

const people = [
  { value: "felix", label: "Felix Tran", short: "Felix", detail: "Design" },
  { value: "maya", label: "Maya Lindström", short: "Maya", detail: "Engineering" },
  { value: "omar", label: "Omar Haddad", short: "Omar", detail: "Finance" },
  { value: "zoe", label: "Zoë Martínez", short: "Zoë", detail: "Design" },
  { value: "elias", label: "Elias Brandt", short: "Elias", detail: "Support" },
  { value: "priya", label: "Priya Nair", short: "Priya", detail: "Engineering" },
  { value: "jonas", label: "Jonas Weber", short: "Jonas", detail: "Sales" },
  { value: "thuy", label: "Thúy Nguyễn", short: "Thúy", detail: "Finance" },
  { value: "ines", label: "Inês Carvalho", short: "Inês", detail: "Support" },
  { value: "kofi", label: "Kofi Mensah", short: "Kofi", detail: "Sales" },
]

function MultiSelects() {
  const [team, setTeam] = useState(["felix", "maya", "priya", "omar"])
  const [days, setDays] = useState(["mon", "wed"])
  const [regions, setRegions] = useState<string[]>([])
  return (
    <div className={column}>
      <MultiSelect label="Who can approve" searchLabel="Search people" placeholder="Choose people" allLabel="Everyone" options={people} value={team} onChange={setTeam} hint="Any one of them is enough." />
      <MultiSelect
        label="Send reminders on"
        placeholder="Choose days"
        allLabel="Every weekday"
        options={["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"].map((d) => ({ value: d.slice(0, 3).toLowerCase(), label: d }))}
        value={days}
        onChange={setDays}
      />
      <MultiSelect
        label="Regions"
        placeholder="Choose regions"
        options={["Europe", "North America", "South America", "Asia", "Africa", "Oceania"].map((r) => ({ value: r, label: r }))}
        value={regions}
        onChange={setRegions}
        error={regions.length ? undefined : "Choose at least one, so we know which taxes apply."}
      />
      <MultiSelect label="Payment methods" options={[{ value: "card", label: "Card" }, { value: "bank", label: "Bank transfer" }]} value={["card", "bank"]} onChange={() => {}} disabled hint="Set by your contract." />
    </div>
  )
}

function ColorPickers() {
  const [brand, setBrand] = useState<string | undefined>("#1f5fd6")
  const [paper, setPaper] = useState<string | undefined>("#f4ead2")
  const [link, setLink] = useState<string>()
  return (
    <div className={column}>
      <ColorPicker label="Brand color" value={brand} onChange={setBrand} hint="Used on invoices and in emails." />
      <ColorPicker label="Paper" value={paper} onChange={setPaper} />
      <ColorPicker label="Links" value={link} onChange={setLink} error={link ? undefined : "Choose a color, so links stand out from the text."} />
      <ColorPicker label="Logo" value="#0e7a55" onChange={() => {}} disabled hint="Comes from your logo file." />
    </div>
  )
}

function TimePickers() {
  const [start, setStart] = useState<string | undefined>("09:30")
  const [call, setCall] = useState<string | undefined>("14:15")
  const [pickup, setPickup] = useState<string>()
  return (
    <div className={column}>
      <TimePicker label="Reminders go out at" value={start} onChange={setStart} hint="In each customer's own time zone." />
      <TimePicker label="Setup call" value={call} onChange={setCall} step={15} min="08:00" max="18:00" hour12 hint="From 8:00 AM to 6:00 PM, every 15 minutes." />
      <TimePicker label="Pickup" value={pickup} onChange={setPickup} step={30} min="10:00" max="16:00" error={pickup ? undefined : "Choose a time, so the driver knows when to come."} />
      <TimePicker label="Office closes" value="18:00" onChange={() => {}} disabled hint="Ask Maya to change this." />
    </div>
  )
}

function PhoneFields() {
  const [phone, setPhone] = useState("+84912345678")
  const [backup, setBackup] = useState("+4178123")
  const [call, setCall] = useState("")
  return (
    <div className={column}>
      <PhoneField label="Mobile" value={phone} onChange={setPhone} hint={phone ? `Saved as ${phone}` : "We only call about payments."} />
      <PhoneField label="Backup" value={backup} onChange={setBackup} error={backup.length < 12 ? "Four digits are missing." : undefined} />
      <PhoneField label="Call me at" country="GB" value={call} onChange={setCall} hint="Paste a number with + and the country follows." />
      <PhoneField label="Office" value="+46701234567" onChange={() => {}} disabled hint="Set for the whole team." />
    </div>
  )
}

function MoneyFields() {
  const [amount, setAmount] = useState<number | undefined>(1250000)
  const [currency, setCurrency] = useState("USD")
  const [refund, setRefund] = useState<number | undefined>(48.5)
  const [limit, setLimit] = useState<number>()
  return (
    <div className={column}>
      <MoneyField label="Credit limit" value={amount} onChange={setAmount} currency={currency} currencies={["USD", "EUR", "GBP", "CHF", "JPY", "VND"]} onCurrencyChange={setCurrency} hint="Fabrikam Labs can owe you this much." />
      <MoneyField label="Refund" value={refund} onChange={setRefund} min={1} max={1240} hint="Invoice 4821 was $1,240." />
      <MoneyField label="Monthly budget" value={limit} onChange={setLimit} currency="EUR" />
    </div>
  )
}

const team = people.map((p) => ({ id: p.value, name: p.label, detail: p.detail }))

function MentionFields() {
  const [note, setNote] = useState<Mentions>({ text: "@Maya Lindström can you check the totals before Friday? The refund is with @Omar Haddad.", ids: ["maya", "omar"] })
  const [reply, setReply] = useState<Mentions>({ text: "", ids: [] })
  const told = people.filter((p) => note.ids.includes(p.value)).map((p) => p.short)
  return (
    <div className={column}>
      <MentionField label="Note on invoice 4821" people={team} value={note} onChange={setNote} hint={told.length ? `${told.join(" and ")} will get a message.` : "Type @ to bring someone in."} />
      <MentionField label="Reply" people={team} value={reply} onChange={setReply} rows={2} placeholder="Type @ to bring someone in" />
      <MentionField label="Closed note" people={team} value={{ text: "Paid in full on December 18. Thanks @Zoë Martínez", ids: ["zoe"] }} onChange={() => {}} rows={1} disabled />
    </div>
  )
}

const places: Address[] = [
  { street: "Bahnhofstrasse 12", city: "Zürich", postcode: "8001", country: "Switzerland" },
  { street: "Bahnhofstrasse 12", city: "Bern", postcode: "3011", country: "Switzerland" },
  { street: "Bahnhofplatz 4", city: "Lausanne", postcode: "1003", country: "Switzerland" },
  { street: "14 Harbour Street", city: "Bristol", postcode: "BS1 4RN", country: "United Kingdom" },
  { street: "220 Market Street", city: "San Francisco", postcode: "94105", country: "United States" },
  { street: "Rua do Carmo 31", city: "Lisbon", postcode: "1200-093", country: "Portugal" },
]
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

const lookUp = async (query: string) => {
  await wait(500)
  if (/error/i.test(query)) throw new Error("demo")
  return places.filter((p) => Object.values(p).join(" ").toLowerCase().includes(query.toLowerCase()))
}

function AddressFields() {
  const [ship, setShip] = useState<Address>()
  const [bill, setBill] = useState<Address | undefined>({ street: "220 Market Street", city: "San Francisco", region: "California", postcode: "", country: "United States" })
  return (
    <div className={column}>
      <AddressField label="Delivery address" value={ship} onChange={setShip} onSearch={lookUp} hint="Try Bahnhof, Market, or Rua." />
      <AddressField label="Billing address" regionLabel="State" value={bill} onChange={setBill} onSearch={lookUp} error={bill && Object.values(bill).every((v) => v.trim()) ? undefined : "Fill in the rest, so the invoice is valid."} />
    </div>
  )
}

const bills = [
  { who: "Adventure Works", id: "4817", amount: "$7,420" },
  { who: "Fabrikam Labs", id: "4820", amount: "$38,000" },
  { who: "Northwind Traders", id: "4821", amount: "$1,240" },
  { who: "Contoso", id: "4824", amount: "$5,180" },
  { who: "Globex Logistics", id: "4826", amount: "$12,650" },
]

function SearchFields() {
  const [query, setQuery] = useState("")
  const [asked, setAsked] = useState("")
  const [who, setWho] = useState("")
  useEffect(() => {
    const timer = setTimeout(() => setAsked(query), 450)
    return () => clearTimeout(timer)
  }, [query])
  const match = (list: string[], q: string) => list.filter((x) => x.toLowerCase().includes(q.trim().toLowerCase()))
  const found = bills.filter((b) => match([b.who, b.id], asked).length)
  return (
    <div className={column}>
      <div>
        <SearchField label="Search invoices" value={query} onChange={setQuery} count={found.length} busy={query !== asked} slash>
          <h2 className="truncate text-[28px] leading-9 font-medium tracking-[-0.045em]">Invoices</h2>
        </SearchField>
        <ul className={`min-h-73 pt-3 transition-opacity duration-200 ${query !== asked ? "opacity-50" : ""}`}>
          {found.map((b) => (
            <li key={b.id} className="flex h-14 items-center gap-4 border-b border-on-ground/12 text-[16px] leading-6 tracking-[-0.015em]">
              <span className="min-w-0 flex-1 truncate font-medium">{b.who}</span>
              <span className="text-[14px] text-on-ground-muted tabular-nums">{b.id}</span>
              <span className="w-18 text-right tabular-nums">{b.amount}</span>
            </li>
          ))}
          {!found.length && <li className="py-4 text-[16px] leading-6 text-on-ground-muted">Try part of a name, or an invoice number.</li>}
        </ul>
      </div>
      <SearchField label="Find a person" named value={who} onChange={setWho} count={match(people.map((p) => p.label), who).length}>
        <p className="truncate text-[16px] leading-6 tracking-[-0.015em]">{people.length} people</p>
      </SearchField>
    </div>
  )
}

let refused = false

function InlineEdits() {
  const [name, setName] = useState("Winter price change")
  const [note, setNote] = useState("Prices go up on January 1. Tell every customer two weeks before, and leave yearly plans as they are.")
  const [owner, setOwner] = useState("")
  return (
    <div className={column}>
      <div>
        <h2 className="text-[36px] leading-11 font-medium tracking-[-0.05em]">
          <InlineEdit
            label="Project name"
            value={name}
            check={(v) => (v ? undefined : "Give it a name, so people can find it.")}
            onSave={async (v) => {
              await wait(900)
              setName(v)
            }}
          />
        </h2>
        <p className="pt-1 text-[14px] leading-5 tracking-[-0.01em] text-on-ground-muted">Started by Felix Tran on December 12</p>
      </div>
      <div className="text-[16px] leading-6 tracking-[-0.015em]">
        <InlineEdit
          label="Note"
          lines
          value={note}
          onSave={async (v) => {
            await wait(900)
            refused = !refused
            if (refused) throw new Error("demo")
            setNote(v)
          }}
        />
      </div>
      <dl className="flex items-center justify-between gap-4 border-y border-on-ground/12 py-4 text-[16px] leading-6 tracking-[-0.015em]">
        <dt className="text-on-ground-muted">Budget code</dt>
        <dd className="min-w-0">
          <InlineEdit
            label="Budget code"
            placeholder="Add a code"
            value={owner}
            onSave={async (v) => {
              await wait(600)
              setOwner(v)
            }}
          />
        </dd>
      </dl>
    </div>
  )
}

function Ratings() {
  const [first, setFirst] = useState<number | undefined>(4)
  const [second, setSecond] = useState<number>()
  return (
    <div className={column}>
      <Rating label="How was the delivery?" value={first} onChange={setFirst} hint="Only the team at Northwind sees this." />
      <Rating label="How easy was the setup?" words={["Very hard", "Hard", "Okay", "Easy", "Very easy"]} value={second} onChange={setSecond} error={second ? undefined : "Pick a number to go on."} />
      <div className="flex flex-col gap-4 border-t border-on-ground/12 px-5 pt-6">
        <RatingValue value={4.6} detail="128 deliveries this month" />
        <RatingValue value={2.8} detail="19 deliveries by Globex Logistics" />
      </div>
    </div>
  )
}

export const formsa: { id: string; name: string; Show: ComponentType }[] = [
  { id: "multi-select", name: "Multi select", Show: MultiSelects },
  { id: "color-picker", name: "Color picker", Show: ColorPickers },
  { id: "time-picker", name: "Time picker", Show: TimePickers },
  { id: "phone-field", name: "Phone field", Show: PhoneFields },
  { id: "money-field", name: "Money field", Show: MoneyFields },
  { id: "mention-field", name: "Mention field", Show: MentionFields },
  { id: "address-field", name: "Address field", Show: AddressFields },
  { id: "search-field", name: "Search field", Show: SearchFields },
  { id: "inline-edit", name: "Inline edit", Show: InlineEdits },
  { id: "rating", name: "Rating", Show: Ratings },
]
