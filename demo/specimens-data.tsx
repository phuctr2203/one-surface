import { useEffect, useState, type ComponentType } from "react"
import { Button } from "../registry/one-surface/button"
import { ActionMenu } from "../registry/one-surface/action-menu"
import { BarChart } from "../registry/one-surface/bar-chart"
import { addDays, monthOf, today } from "../registry/one-surface/calendar"
import { DataList, DataRow } from "../registry/one-surface/data-row"
import { EmptyState } from "../registry/one-surface/empty-state"
import { EventCalendar, type CalendarEvent } from "../registry/one-surface/event-calendar"
import { HeadlineNumber } from "../registry/one-surface/headline-number"
import { LineChart } from "../registry/one-surface/line-chart"
import { Loading } from "../registry/one-surface/loading"
import { Avatar, People, Person } from "../registry/one-surface/person"
import { Progress } from "../registry/one-surface/progress"
import { RankedBars } from "../registry/one-surface/ranked-bars"
import { RunHistory, type Run } from "../registry/one-surface/run-history"
import { StatusLabel } from "../registry/one-surface/status-label"
import { Table } from "../registry/one-surface/table"
import { Timeline, type TimelineEvent } from "../registry/one-surface/timeline"

const column = "mx-auto flex max-w-108 flex-col gap-10"

function Numbers() {
  const [total, setTotal] = useState(245306)
  return (
    <div className={column}>
      <HeadlineNumber label="Revenue this month" value={`$${total.toLocaleString("en-US")}`} change="12% more than November" good />
      <div className="-mt-4">
        <Button look="quiet" onClick={() => setTotal((t) => t + 3860)}>
          Add a payment
        </Button>
      </div>
      <div className="grid grid-cols-2 gap-x-6 gap-y-10">
        <HeadlineNumber size={48} label="Orders" value="1,284" change="Same as last week" />
        <HeadlineNumber size={48} label="Refunds" value="37" change="9 more than usual" good={false} />
        <HeadlineNumber size={48} label="Reply time" value="4 min" change="2 min faster" good />
        <HeadlineNumber size={48} label="Open carts" value="0" />
      </div>
    </div>
  )
}

function Statuses() {
  const states = [
    ["done", "Paid"],
    ["alert", "Failed"],
    ["busy", "Sending"],
    ["paused", "Paused"],
    ["waiting", "Scheduled"],
  ] as const
  const [at, setAt] = useState(0)
  const steps = [
    ["waiting", "Scheduled"],
    ["busy", "Sending"],
    ["done", "Sent"],
  ] as const
  return (
    <div className={column}>
      <div className="flex flex-col items-start gap-4">
        {states.map(([state, word]) => (
          <StatusLabel key={state} state={state}>
            {word}
          </StatusLabel>
        ))}
      </div>
      <div className="flex items-center justify-between border-t border-on-ground/12 pt-5">
        <StatusLabel state={steps[at][0]}>{steps[at][1]}</StatusLabel>
        <Button look="quiet" onClick={() => setAt((at + 1) % 3)}>
          Next state
        </Button>
      </div>
    </div>
  )
}

const face = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="#c9b8a4"/><circle cx="40" cy="33" r="15" fill="#6b4f3f"/><path d="M10 80a30 26 0 0 1 60 0z" fill="#3f4a5a"/></svg>')}`
const team = [{ name: "Felix Tran", photo: face }, { name: "Maya Lindström" }, { name: "Omar Haddad" }, { name: "Zoë Martínez" }, { name: "Elias Brandt" }, { name: "Fatima Zahra" }]

function Persons() {
  return (
    <div className={column}>
      <Person size="large" name="Felix Tran" photo={face} detail="Design lead, Lisbon" />
      <div className="flex flex-col items-start gap-5">
        <Person name="Maya Lindström" detail="Engineering" />
        <Person name="Madonna" detail="One name, and a photo that failed to load" photo="/missing.png" />
        <Person name="Wilhelmina Castellanos-Oyelaran van der Berg" detail="wilhelmina.castellanos-oyelaran@northwind.com" />
        <Person name="Elias Brandt" />
      </div>
      <div className="flex flex-col items-start gap-5">
        <People people={team.slice(0, 3)} />
        <People people={team} />
      </div>
    </div>
  )
}

const history = (seed: number, count: number, failed: number[]): Run[] =>
  Array.from({ length: count }, (_, i) => {
    const size = failed.includes(i) ? 60 : Math.round(18 + Math.abs(Math.sin(seed * 12.9 + i * 78.2)) * 30)
    return { id: i, ok: !failed.includes(i), size, label: `${failed.includes(i) ? "Failed" : `Took ${size} s`}, ${i < 7 ? `Nov ${24 + i}` : `Dec ${i - 6}`}` }
  })

function Histories() {
  return (
    <div className={column}>
      {[
        { name: "Nightly backup", runs: history(1, 20, [19]) },
        { name: "Sync invoices", runs: history(2, 20, [12, 18, 19]) },
        { name: "Send digest", runs: history(5, 20, []) },
        { name: "Old import", runs: history(6, 20, [9, 10]), dim: true },
        { name: "Rotate logs", runs: history(4, 6, [2]) },
        { name: "New job", runs: [] },
      ].map((j) => (
        <div key={j.name} className="grid grid-cols-[1fr_1.6fr] items-center gap-6">
          <span className="text-[16px] font-medium tracking-[-0.02em]">{j.name}</span>
          <RunHistory runs={j.runs} dim={j.dim} label={`${j.name} runs`} />
        </div>
      ))}
    </div>
  )
}

function Progresses() {
  const [sent, setSent] = useState(12)
  useEffect(() => {
    if (sent >= 40) return
    const t = setTimeout(() => setSent((s) => Math.min(40, s + 3)), 700)
    return () => clearTimeout(t)
  }, [sent])
  const over = sent === 40
  return (
    <div className={column}>
      <Progress label={over ? "Reports sent" : "Sending reports"} value={sent / 40} tone={over ? "done" : "plain"} detail={over ? "All 40 arrived" : `${sent} of 40`} />
      <Progress label="Looking for old backups" detail="This can take a few minutes" />
      <Progress label="Storage" value={0.94} tone="alert" detail="3 GB left. New uploads stop when it's full." />
      <Progress label="Seats used" value={0.02} detail="1 of 50" />
      <Progress label="Import" value={0} detail="Starts in 5 minutes" />
      <div className="-mt-2">
        <Button look="quiet" onClick={() => setSent(0)}>
          Send again
        </Button>
      </div>
    </div>
  )
}

const dollars = (n: number) => `${n < 0 ? "-" : ""}$${Math.abs(n).toLocaleString("en-US")}`
const shortDollars = (n: number) => (Math.abs(n) >= 1000 ? `${n < 0 ? "-" : ""}$${Math.abs(n) / 1000}K` : dollars(n))
const wave = (seed: number, i: number) => Math.sin(seed + i * 0.9) * 900 + Math.sin(seed * 3 + i * 2.3) * 700
const days = Array.from({ length: 24 }, (_, i) => ({ label: `Dec ${i + 1}`, value: Math.round(6800 + i * 270 + wave(1, i)), before: Math.round(6900 + i * 120 + wave(4, i)) }))

function Lines() {
  return (
    <div className={`${column} gap-16!`}>
      <LineChart label="Revenue by day" points={days} headline="$236,418" note="12% more than November" tone="good" names={["December", "November"]} format={dollars} tick={shortDollars} />
      <LineChart label="Server memory" points={days.slice(0, 16).map((d, i) => ({ label: `${i}:00`, value: i > 5 && i < 9 ? null : 61 + Math.round(wave(2, i) / 400) }))} note="Steady since midnight" format={(n) => `${n}%`} close />
      <LineChart label="Signups" points={[]} empty="Signups will show here after the first one." />
    </div>
  )
}

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

function Bars() {
  return (
    <div className={`${column} gap-16!`}>
      <BarChart label="Orders by month" bars={months.map((label, i) => ({ label, value: Math.round(820 + i * 34 + wave(3, i) / 6) }))} headline="12,184" note="3,020 more than last year" tone="good" />
      <BarChart label="Profit by month" bars={months.slice(0, 7).map((label, i) => ({ label, value: [-4200, -1800, 600, 3100, 0, 5200, 7400][i] }))} note="July" format={dollars} tick={shortDollars} />
    </div>
  )
}

function Ranked() {
  return (
    <div className={`${column} gap-16!`}>
      <RankedBars
        label="Sales by country"
        format={dollars}
        rows={[
          { name: "Switzerland", value: 82400 },
          { name: "Vietnam", value: 61250 },
          { name: "Germany", value: 48900 },
          { name: "United Kingdom of Great Britain and Northern Ireland", value: 20110 },
          { name: "Japan", value: 9800 },
          { name: "Brazil", value: 7300 },
          { name: "Kenya", value: 4100 },
          { name: "Norway", value: 0 },
        ]}
      />
      <RankedBars
        label="Reply time by team"
        highlight="Support"
        format={(n) => `${n} min`}
        rows={[
          { name: "Sales", value: 42 },
          { name: "Support", value: 12 },
          { name: "Billing", value: 27 },
        ]}
      />
    </div>
  )
}

function DataRows() {
  const [gone, setGone] = useState<string[]>([])
  const [opened, setOpened] = useState("Press a person to open them")
  return (
    <div className={column}>
      <div>
        <DataList label="Team">
          {team.slice(0, 4).map((p, i) => (
            <DataRow
              key={p.name}
              title={p.name}
              detail={["Owner", "Can edit", "Can edit", "Invited 3 days ago"][i]}
              leading={<Avatar {...p} />}
              gone={gone.includes(p.name)}
              onOpen={() => setOpened(`Opened ${p.name}`)}
              actions={
                <ActionMenu
                  label={p.name}
                  quiet
                  icon
                  align="end"
                  actions={[
                    { label: "Change role", onSelect: () => {} },
                    { label: "Remove", danger: true, onSelect: () => setGone((g) => [...g, p.name]) },
                  ]}
                />
              }
            />
          ))}
        </DataList>
        <p className="mt-3 text-[14px] leading-5 text-on-ground-muted">{opened}</p>
      </div>
      <DataList label="Latest payments">
        <DataRow title="Northwind Traders" detail="Card ending 4417" value="$1,240" />
        <DataRow title="Fabrikam Labs and Research International Holdings" detail="Bank transfer, arrives by Dec 29 at the latest" value="$38,000" />
        <DataRow title="Globex Logistics" detail="Declined twice" value={<StatusLabel state="alert">Failed</StatusLabel>} />
      </DataList>
    </div>
  )
}

const invoices = [
  { id: "4821", customer: "Northwind Traders", due: "2026-12-29", amount: 1240, state: "waiting", word: "Sent" },
  { id: "4820", customer: "Fabrikam Labs", due: "2026-12-12", amount: 38000, state: "alert", word: "Overdue" },
  { id: "4819", customer: "Globex Logistics", due: "2026-12-20", amount: 860, state: "done", word: "Paid" },
  { id: "4818", customer: "Contoso", due: "2027-01-08", amount: 15.5, state: "waiting", word: "Sent" },
  { id: "4817", customer: "Adventure Works", due: "2026-12-02", amount: 7420, state: "done", word: "Paid" },
] as const

function Tables() {
  return (
    <div className="flex flex-col gap-12">
      <Table
        label="Invoices"
        rows={[...invoices]}
        id={(r) => r.id}
        sortBy={{ key: "due" }}
        columns={[
          { key: "customer", label: "Customer", show: (r) => r.customer, sort: (r) => r.customer },
          { key: "number", label: "Number", show: (r) => r.id },
          { key: "state", label: "State", show: (r) => <StatusLabel state={r.state}>{r.word}</StatusLabel>, sort: (r) => r.word },
          { key: "due", label: "Due", show: (r) => new Date(r.due).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }), sort: (r) => r.due },
          { key: "amount", label: "Amount", number: true, show: (r) => <span className="text-on-ground">${r.amount.toLocaleString("en-US", { minimumFractionDigits: 2 })}</span>, sort: (r) => r.amount },
        ]}
        actions={(r) => (
          <ActionMenu
            label={`Invoice ${r.id}`}
            quiet
            icon
            align="end"
            actions={[
              { label: "Send reminder", onSelect: () => {} },
              { label: "Mark as paid", onSelect: () => {} },
            ]}
          />
        )}
      />
      <Table label="Refunds" rows={[] as { id: string }[]} id={(r) => r.id} columns={[{ key: "a", label: "Customer", show: (r) => r.id }, { key: "b", label: "Amount", number: true, show: (r) => r.id }]} empty="No refunds this month." />
    </div>
  )
}

const later: TimelineEvent[] = [
  { id: "packed", title: "Packed in Zurich", time: "Dec 22" },
  { id: "customs", title: "Held at customs", time: "Dec 23", state: "alert", detail: "The invoice is missing a tax number. Add it and the parcel leaves the same day." },
  { id: "truck", title: "On the way to Hanoi", time: "Now", state: "busy" },
]

function Timelines() {
  const [count, setCount] = useState(0)
  return (
    <div className={`${column} gap-14!`}>
      <Timeline label="Delivery" events={[...later, { id: "arrive", title: "Arrives", time: "Dec 29", state: "next" }]} />
      <div>
        <Timeline
          label="Activity"
          events={[
            ...Array.from({ length: count }, (_, i) => ({ id: `n${count - i}`, title: `Comment ${count - i} added`, time: "Just now" })),
            { id: "b", title: "Maya changed the price to $1,240", time: "14:20", more: <Person name="Maya Lindström" detail="Engineering" /> },
            { id: "a", title: "Felix made the invoice", time: "09:05", detail: "From the quote sent on Dec 18" },
          ]}
        />
        <div className="mt-8">
          <Button look="quiet" onClick={() => setCount((c) => c + 1)}>
            Add a comment
          </Button>
        </div>
      </div>
    </div>
  )
}

const month = `${monthOf(today())}-01`
const events: CalendarEvent[] = (
  [
    [2, "Team lunch", "12:00"],
    [8, "Design review", "10:00"],
    [8, "Dentist", "16:30"],
    [11, "Quarterly planning with the Copenhagen office", "09:00"],
    [16, "Release", undefined],
    [16, "Call Northwind", "11:00"],
    [16, "Interview, Zoë", "14:00"],
    [16, "Release dinner", "19:00"],
    [20, "Flight to Lisbon", "07:45"],
    [27, "Rent due", undefined],
    [28, "Budget check", "15:00"],
  ] as const
).map(([d, title, time], i) => ({ id: `e${i}`, day: addDays(month, d - 1), title, time }))

function EventCalendars() {
  const [opened, setOpened] = useState("")
  return (
    <div>
      <EventCalendar events={events} onOpen={(e) => setOpened(`Opened ${e.title}`)} />
      <p className="mt-4 min-h-5 text-[14px] leading-5 text-on-ground-muted">{opened}</p>
    </div>
  )
}

function Empties() {
  return (
    <div className={`${column} gap-20!`}>
      <EmptyState title="No invoices yet" action={<Button look="bright">Write an invoice</Button>}>
        The ones you send show up here, with who has paid.
      </EmptyState>
      <EmptyState small title="Nothing matches “Contosso”" action={<Button look="quiet">Clear search</Button>}>
        Check the spelling, or search by invoice number.
      </EmptyState>
    </div>
  )
}

function Loadings() {
  return (
    <div className={`${column} gap-14!`}>
      <Loading label="Loading team" />
      <Loading label="Loading note" shape="text" />
      <Loading label="Loading revenue" shape="chart" />
    </div>
  )
}

export const data: { id: string; name: string; Show: ComponentType }[] = [
  { id: "headline-number", name: "Headline number", Show: Numbers },
  { id: "status-label", name: "Status label", Show: Statuses },
  { id: "person", name: "Person", Show: Persons },
  { id: "run-history", name: "Run history", Show: Histories },
  { id: "progress", name: "Progress", Show: Progresses },
  { id: "line-chart", name: "Line chart", Show: Lines },
  { id: "bar-chart", name: "Bar chart", Show: Bars },
  { id: "ranked-bars", name: "Ranked bars", Show: Ranked },
  { id: "data-row", name: "Data row", Show: DataRows },
  { id: "table", name: "Table", Show: Tables },
  { id: "timeline", name: "Timeline", Show: Timelines },
  { id: "event-calendar", name: "Event calendar", Show: EventCalendars },
  { id: "empty-state", name: "Empty state", Show: Empties },
  { id: "loading", name: "Loading", Show: Loadings },
]
