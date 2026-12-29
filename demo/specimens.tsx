import { useState, type ComponentType } from "react"
import { ActionMenu } from "../registry/one-surface/action-menu"
import { Button, Row } from "../registry/one-surface/button"
import { Checkbox } from "../registry/one-surface/checkbox"
import { NumberField } from "../registry/one-surface/number-field"
import { Slider } from "../registry/one-surface/slider"
import { DatePicker } from "../registry/one-surface/date-picker"
import { CollectPayments } from "../registry/one-surface/collect-payments"
import { ConfirmAction } from "../registry/one-surface/confirm-action"
import { QuickForm } from "../registry/one-surface/quick-form"
import { RadioGroup } from "../registry/one-surface/radio-group"
import { SelectField } from "../registry/one-surface/select-field"
import { Switch } from "../registry/one-surface/switch"
import { TextArea } from "../registry/one-surface/text-area"
import { TextField } from "../registry/one-surface/text-field"

const column = "mx-auto flex max-w-96 flex-col gap-8"

function TextFields() {
  const [email, setEmail] = useState("felix@")
  const [left, setLeft] = useState(true)
  const bad = left && !/^\S+@\S+\.\S{2,}$/.test(email)
  return (
    <div className={column}>
      <TextField label="Workspace name" placeholder="Acme Studio" />
      <TextField label="Full name" defaultValue="Felix Tran" hint="Shown on invoices and invites." />
      <TextField
        label="Work email"
        type="email"
        value={email}
        onChange={(e) => {
          setEmail(e.target.value)
        }}
        onBlur={() => setLeft(true)}
        onFocus={() => setLeft(bad)}
        error={bad ? "Add the part after the @, like name@company.com." : undefined}
        hint="We only use this to sign you in."
      />
      <TextField label="Monthly budget" prefix="$" suffix="per month" inputMode="numeric" defaultValue="1,200" />
      <TextField label="Region" defaultValue="Frankfurt" disabled hint="Set when the workspace was made." />
    </div>
  )
}

function TextAreas() {
  return (
    <div className={column}>
      <TextArea label="Message" placeholder="What should the team know?" />
      <TextArea label="Release notes" hint="Markdown works here." defaultValue={"Exports now include archived projects.\nCSV files open correctly in Excel."} />
      <TextArea label="Short bio" maxLength={120} defaultValue="Runs the data team in Frankfurt. Asks for the query before the chart, and usually finds the bug there." />
      <TextArea label="Reason for refund" rows={2} defaultValue="no" error="Say what went wrong, so support can check it." />
      <TextArea label="System note" rows={2} defaultValue="Imported from the old workspace on Dec 2." disabled />
    </div>
  )
}

const reports = ["Revenue", "New customers", "Failed payments"]

function Checkboxes() {
  const [on, setOn] = useState(["Revenue"])
  const [agreed, setAgreed] = useState(false)
  return (
    <div className={column}>
      <div>
        <Checkbox label="All weekly reports" checked={on.length === reports.length} mixed={on.length > 0 && on.length < reports.length} onChange={(e) => setOn(e.target.checked ? reports : [])} />
        <div className="pl-9">
          {reports.map((r) => (
            <Checkbox key={r} label={r} checked={on.includes(r)} onChange={() => setOn(on.includes(r) ? on.filter((x) => x !== r) : [...on, r])} />
          ))}
        </div>
      </div>
      <Checkbox label="Email me when a payment fails" detail="At most one message an hour, with every failure listed inside it." defaultChecked />
      <Checkbox label="I can delete these records" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} error={agreed ? undefined : "Check this box to continue."} />
      <div>
        <Checkbox label="Included in your plan" defaultChecked disabled />
        <Checkbox label="Needs the Team plan" disabled />
      </div>
    </div>
  )
}

function Switches() {
  return (
    <div className={column}>
      <div className="flex flex-col gap-2">
        <Switch label="Weekly summary" defaultChecked />
        <Switch label="Two-step sign in" />
      </div>
      <div className="flex flex-col gap-4">
        <Switch label="Retry failed payments" detail="Tries again after 1, 3, and 7 days, then lets you know." defaultChecked />
        <Switch label="Public status page" detail="Anyone with the link can see uptime for the last 90 days." />
      </div>
      <div className="flex flex-col gap-2">
        <Switch label="Audit log" detail="Always on for the Team plan." defaultChecked disabled />
        <Switch label="Custom domain" detail="Needs the Team plan." disabled />
      </div>
    </div>
  )
}

function RadioGroups() {
  const [reason, setReason] = useState<string>()
  return (
    <div className={column}>
      <RadioGroup
        label="Plan"
        defaultValue="team"
        hint="You can change this at any time."
        options={[
          { value: "solo", label: "Solo", detail: "One person, 3 projects." },
          { value: "team", label: "Team", detail: "Up to 20 people, with shared billing and an audit log." },
          { value: "company", label: "Company", detail: "Talk to sales first.", disabled: true },
        ]}
      />
      <RadioGroup
        label="Why are you leaving?"
        value={reason}
        onChange={setReason}
        error={reason ? undefined : "Pick one, so we know what to fix."}
        options={[
          { value: "price", label: "It costs too much" },
          { value: "missing", label: "Something is missing" },
          { value: "done", label: "The project ended" },
        ]}
      />
    </div>
  )
}

const countries = ["Austria", "Belgium", "Czechia", "Denmark", "Finland", "France", "Germany", "Italy", "Netherlands", "Poland"]

function Selects() {
  const [role, setRole] = useState("edit")
  const [country, setCountry] = useState<string | undefined>("Netherlands")
  const [team, setTeam] = useState<string>()
  return (
    <div className={column}>
      <SelectField
        label="Access"
        value={role}
        onChange={setRole}
        hint="Applies to every project."
        options={[
          { value: "view", label: "Can view" },
          { value: "comment", label: "Can comment" },
          { value: "edit", label: "Can edit" },
          { value: "full", label: "Full access" },
        ]}
      />
      <SelectField label="Country" value={country} onChange={setCountry} placeholder="Choose a country" options={countries} />
      <SelectField label="Team" value={team} onChange={setTeam} error={team ? undefined : "Choose a team, so the invite reaches the right people."} options={["Design", "Engineering", "Finance"]} />
      <SelectField label="Currency" value="EUR" onChange={() => {}} disabled hint="Set by your billing country." options={["EUR"]} />
    </div>
  )
}

const plus = (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" aria-hidden="true">
    <path d="M12 5v14M5 12h14" />
  </svg>
)

function Buttons() {
  const [busy, setBusy] = useState(false)
  const save = () => {
    setBusy(true)
    setTimeout(() => setBusy(false), 1600)
  }
  const row = "flex flex-wrap items-center gap-2"
  return (
    <div className={column}>
      <div className={row}>
        <Button look="bright" busy={busy} onClick={save}>
          Save changes
        </Button>
        <Button look="quiet">Discard</Button>
        <Button look="quiet" icon aria-label="Add project">
          {plus}
        </Button>
      </div>
      <div className={row}>
        <Button look="bright">
          {plus}
          New project
        </Button>
        <Button look="bright" busy>
          Saving
        </Button>
      </div>
      <div data-off="" className={row}>
        <Button look="bright" disabled>
          Save changes
        </Button>
        <Button look="quiet" disabled>
          Discard
        </Button>
      </div>
      <div className="flex flex-col gap-2 rounded-surface bg-surface p-3 text-ink">
        <Row>
          Invoice 4821
          <span className="text-[14px] font-normal text-ink-muted">Due Dec 29</span>
        </Row>
        <Row>Invoice 4822</Row>
        <Row disabled>Invoice 4823, not sent yet</Row>
        <div className="flex flex-wrap gap-2">
          <Button look="soft">Back</Button>
          <Button look="plain">Skip</Button>
          <Button className="flex-1">Continue</Button>
        </div>
        <div className="flex gap-2">
          <Button look="soft">Cancel</Button>
          <Button look="danger" className="flex-1">
            Delete
          </Button>
        </div>
      </div>
    </div>
  )
}

const dots = (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" className="block" aria-hidden="true">
    <circle cx="5" cy="12" r="2" />
    <circle cx="12" cy="12" r="2" />
    <circle cx="19" cy="12" r="2" />
  </svg>
)

function Menus() {
  const [last, setLast] = useState("Nothing chosen yet.")
  const pick = (name: string) => () => setLast(`${name} chosen.`)
  const actions = [
    { label: "Send reminder", hint: "Due Dec 29", onSelect: pick("Send reminder") },
    { label: "Download PDF", onSelect: pick("Download PDF") },
    { label: "Refund", hint: "Not paid yet", disabled: true, onSelect: pick("Refund") },
    { label: "Remove from list", danger: true, onSelect: pick("Remove from list") },
  ]
  return (
    <div className={column}>
      <p role="status" className="text-[14px] text-on-ground-muted">
        {last}
      </p>
      <div>
        <ActionMenu label="Invoice 4821" actions={actions} />
      </div>
      <div className="flex items-center justify-between border-y border-on-ground/12 py-2.5">
        <span className="text-[16px] font-medium tracking-[-0.02em]">Invoice 4822</span>
        <ActionMenu quiet align="end" label="Invoice 4822" icon={dots} actions={actions} />
      </div>
    </div>
  )
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

function failsOnce() {
  let tried = false
  return async () => {
    await wait(1000)
    if (tried) return
    tried = true
    throw new Error("demo")
  }
}

const rename = failsOnce()
const send = failsOnce()

function Confirms() {
  return (
    <div className="mx-auto flex min-h-48 max-w-160 flex-wrap content-start justify-center gap-3">
      <ConfirmAction label="Delete workspace" consequence="This removes 14 reports for everyone. You can't undo it." doneLabel="Workspace deleted" onConfirm={() => wait(1000)} />
      <ConfirmAction quiet label="End trial" consequence="The team loses access tonight, and nothing is charged." doneLabel="Trial ended" failedLabel="We couldn't reach billing. The trial is still running." onConfirm={rename} />
      <ConfirmAction label="Remove every inactive member" consequence="This removes 9 people who haven't signed in for a year. They keep their own projects." doneLabel="9 people removed" onConfirm={() => wait(1000)} />
    </div>
  )
}

function Forms() {
  return (
    <div className="mx-auto flex min-h-68 max-w-160 flex-wrap content-start justify-center gap-3">
      <QuickForm
        label="Invite teammate"
        field="Work email"
        type="email"
        placeholder="name@company.com"
        submitLabel="Send invite"
        doneLabel="Invite sent"
        check={(v) => (/^\S+@\S+\.\S{2,}$/.test(v) ? undefined : "Use a full address, like name@company.com.")}
        onSubmit={() => wait(1000)}
      />
      <QuickForm quiet label="New project" field="Project name" submitLabel="Create project" doneLabel="Project created" failedLabel="We couldn't create it. The name is still here, so try again." onSubmit={send} />
    </div>
  )
}

const due = [
  { id: "globex", customer: "Globex Logistics", amount: 860, reason: "Card ending 4417 was declined twice. The bank has since cleared it." },
  { id: "long", customer: "Wetherby, Oduya and Castellanos International Freight", amount: 1284500, reason: "The bank timed out on Dec 20. Nothing was charged." },
  { id: "northwind", customer: "Northwind Traders", amount: 1240, reason: "Card ending 0932 expired. A new one was added this morning." },
]

function Collects() {
  return (
    <div className="mx-auto flex min-h-64 max-w-108 items-start justify-center">
      <CollectPayments payments={due} onCollect={() => wait(1000)} />
    </div>
  )
}

function NumberFields() {
  const [seats, setSeats] = useState(12)
  const [days, setDays] = useState(30)
  const [rate, setRate] = useState(2.5)
  const [copies, setCopies] = useState(1)
  return (
    <div className={column}>
      <NumberField label="Seats" value={seats} onChange={setSeats} min={1} max={50} hint="Your plan includes up to 50." />
      <NumberField label="Payment due after" unit={days === 1 ? "day" : "days"} value={days} onChange={setDays} min={1} max={90} />
      <NumberField label="Late fee" unit="% per month" value={rate} onChange={setRate} min={0} max={10} step={0.5} />
      <NumberField label="Copies" value={copies} onChange={setCopies} min={1} max={99} error={copies < 2 ? "This printer needs at least 2 copies." : undefined} />
      <NumberField label="Workspaces" value={3} onChange={() => {}} disabled hint="Only the owner can change this." />
    </div>
  )
}

const money = (n: number) => "$" + n.toLocaleString("en-US")
const sizes = ["Small", "Medium", "Large", "Extra large"]

function Sliders() {
  const [budget, setBudget] = useState(1800)
  const [size, setSize] = useState(1)
  const [warn, setWarn] = useState(0)
  const [share, setShare] = useState(100)
  return (
    <div className={column}>
      <Slider label="Monthly budget" value={budget} onChange={setBudget} max={5000} step={50} format={money} hint="We stop running jobs when you reach it." />
      <Slider label="Machine size" value={size} onChange={setSize} max={3} format={(n) => sizes[n]} />
      <Slider label="Warn me at" value={warn} onChange={setWarn} step={5} format={(n) => n + "%"} error={warn ? undefined : "Choose more than 0%, or you'll never get a warning."} />
      <Slider label="Traffic to new version" value={share} onChange={setShare} format={(n) => n + "%"} />
      <Slider label="Storage" value={40} onChange={() => {}} format={(n) => n + " GB"} disabled hint="Set by your plan." />
    </div>
  )
}

const weekend = (day: string) => [0, 6].includes(new Date(day + "T00:00:00Z").getUTCDay())

function DatePickers() {
  const [due, setDue] = useState<string | undefined>("2026-12-29")
  const [start, setStart] = useState<string>()
  const [call, setCall] = useState<string>()
  return (
    <div className={column}>
      <DatePicker label="Due date" value={due} onChange={setDue} hint="We send a reminder two days before." />
      <DatePicker label="Trial starts" value={start} onChange={setStart} error={start ? undefined : "Choose a day, so we know when to begin billing."} />
      <DatePicker label="Setup call" value={call} onChange={setCall} min="2026-12-28" max="2027-02-26" isOff={weekend} hint="Weekdays until the end of February." />
      <DatePicker label="Renews on" value="2027-05-01" onChange={() => {}} disabled hint="Set by your contract." />
    </div>
  )
}

export const specimens: { id: string; name: string; Show: ComponentType }[] = [
  { id: "button", name: "Button", Show: Buttons },
  { id: "action-menu", name: "Action menu", Show: Menus },
  { id: "confirm-action", name: "Confirm action", Show: Confirms },
  { id: "quick-form", name: "Quick form", Show: Forms },
  { id: "collect-payments", name: "Collect payments", Show: Collects },
  { id: "text-field", name: "Text field", Show: TextFields },
  { id: "number-field", name: "Number field", Show: NumberFields },
  { id: "slider", name: "Slider", Show: Sliders },
  { id: "date-picker", name: "Date picker", Show: DatePickers },
  { id: "text-area", name: "Text area", Show: TextAreas },
  { id: "checkbox", name: "Checkbox", Show: Checkboxes },
  { id: "switch", name: "Switch", Show: Switches },
  { id: "radio-group", name: "Radio group", Show: RadioGroups },
  { id: "select-field", name: "Select field", Show: Selects },
]
