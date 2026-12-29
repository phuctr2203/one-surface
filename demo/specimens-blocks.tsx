import { useState, type ComponentType, type ReactNode } from "react"
import { Button } from "../registry/one-surface/button"
import { ComparisonTable } from "../registry/one-surface/comparison-table"
import { ContactSection } from "../registry/one-surface/contact-section"
import { PageSection } from "../registry/one-surface/landing"
import { Navigate } from "../registry/one-surface/link"
import { LogoStrip } from "../registry/one-surface/logo-strip"
import { Newsletter } from "../registry/one-surface/newsletter"
import { NotFound } from "../registry/one-surface/not-found"
import { NotificationList, type Notice } from "../registry/one-surface/notification-list"
import { NumbersBand } from "../registry/one-surface/numbers-band"
import { PageHeader, type PageFact } from "../registry/one-surface/page-header"
import { PlanComparison } from "../registry/one-surface/plan-comparison"
import { Questions } from "../registry/one-surface/questions"

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))
const Page = ({ children }: { children: ReactNode }) => <div className="@container/page -my-10 @3xl/page:-mx-2">{children}</div>
const note = "text-[14px] leading-5 tracking-[-0.01em] text-on-ground-muted"

const pages: Record<string, { action: string; detail: string; facts: PageFact[] }> = {
  Invoices: { action: "New invoice", detail: "3 late", facts: [{ text: "3 late", tone: "alert" }, { text: "12 on time" }, { text: "$49,110 to come" }] },
  Customers: { action: "Add customer", detail: "2 new", facts: [{ text: "2 new" }, { text: "48 active" }, { text: "$49,110 to come" }] },
  Payments: { action: "Send payout", detail: "1 failed", facts: [{ text: "1 failed", tone: "alert" }, { text: "31 paid this month" }] },
  Reports: { action: "New report", detail: "4 saved", facts: [{ text: "4 saved" }, { text: "last one sent on Monday" }] },
}

function Headers() {
  const [page, setPage] = useState("Invoices")
  const [name, setName] = useState("Winter price list")
  const [picked, setPicked] = useState("")
  const { action, facts } = pages[page]
  return (
    <div className="mx-auto flex min-h-120 max-w-280 flex-col gap-24">
      <div>
        <PageHeader
          title={page}
          siblings={Object.entries(pages).map(([title, p]) => ({ title, detail: p.detail }))}
          onSwitch={(to) => {
            setPage(to)
            setPicked("")
          }}
          facts={facts.map((f, i) => (i < 2 ? { ...f, onSelect: () => setPicked(`Showing ${f.text}.`) } : f))}
          action={<Button look="bright">{action}</Button>}
        />
        <p role="status" className={`mt-3 min-h-5 ${note}`}>
          {picked}
        </p>
      </div>
      <PageHeader title={name} onRename={setName} facts={[{ text: "24 products" }, { text: "changed by Maya Lindström an hour ago" }]} action={<Button look="quiet">Share</Button>} />
    </div>
  )
}

const rows = [
  { label: "Invoices", values: ["Unlimited", "30 a month", "Unlimited"] },
  { label: "Reminders before the due date", values: ["Sent for you", "Sent for you", "You send them"] },
  { label: "Card payments", values: ["Yes, 1.4%", "Yes, 2.9%", "Yes, 1.4%"] },
  { label: "Bank payments", values: ["Yes", "Yes", "No"] },
  { label: "Late fees", values: ["Added for you", "No", "Added for you"] },
  { label: "People on one account", values: ["Ten", "One", "Ten"] },
  { label: "Take your data with you", values: ["Any time", "Any time", "Ask support"] },
  { label: "Phone help", values: ["Weekdays", "No", "Weekdays"] },
]

function Comparisons() {
  return (
    <div className="mx-auto max-w-280">
      <ComparisonTable label="Northwind and two others" names={["Northwind", "Harbor Books", "Ledgerline"]} rows={rows} />
    </div>
  )
}

const hours = { zone: "Europe/Zurich", place: "Zurich", days: [null, [8, 18], [8, 18], [8, 18], [8, 18], [8, 16.5], null] as ([number, number] | null)[] }

function Contacts() {
  const [tries, setTries] = useState(0)
  return (
    <Page>
      <PageSection title="Talk to us">
        <ContactSection
          reply="before noon tomorrow"
          hours={hours}
          ways={[
            { label: "Call", value: "+41 44 555 01 20", href: "tel:+41445550120" },
            { label: "Mail", value: "hello@northwind.example", href: "mailto:hello@northwind.example" },
            { label: "Visit", value: "Limmatstrasse 12, Zurich", href: "https://example.com/map" },
          ]}
          onSend={async () => {
            await wait(900)
            setTries(tries + 1)
            if (tries === 1) throw new Error("demo")
          }}
        />
      </PageSection>
    </Page>
  )
}

const asked = [
  { question: "Do my customers need an account to pay?", answer: "No. They get a link, pay by card or bank, and see a receipt. It takes them about a minute." },
  { question: "Can I change plans later?", answer: "Yes, at any time. You pay the difference for the days that are left, and nothing is lost when you move down." },
  { question: "What happens to my invoices if I stop paying?", answer: "They stay yours. You can read and download them for a year." },
  { question: "Do you charge for people who only look?", answer: "No. Your accountant can read everything for free." },
  { question: "Which countries can I send invoices to?", answer: "All of them. Card payments work in 38 countries, and a bank transfer works everywhere." },
  { question: "How soon does the money reach my bank?", answer: "Two working days for cards, and the same day for bank payments made before 15:00." },
  { question: "Can I bring my old invoices with me?", answer: "Yes. Upload a spreadsheet and we match the columns with you." },
  { question: "Is there a contract?", answer: "No. Monthly plans end with the month, and yearly plans end with the year." },
]

function Asked() {
  return (
    <Page>
      <PageSection title="Questions">
        <Questions items={asked} />
      </PageSection>
    </Page>
  )
}

const customers = [
  { name: "Harbor & Pine", does: "sends 400 invoices a month to its furniture shops", mark: <path d="M12 3v18M5 9l7-6 7 6M5 16l7-6 7 6" /> },
  { name: "Lamna", does: "gets paid by 60 cafés before the bread arrives", mark: <path d="M4 18c0-8 4-13 8-13s8 5 8 13zM9 18c0-5 1-8 3-8s3 3 3 8" /> },
  { name: "Tailspin", does: "takes deposits for bikes that are still being built", mark: <path d="M12 21a9 9 0 1 1 9-9M12 16.5a4.5 4.5 0 1 1 4.5-4.5M12 12h9" /> },
  { name: "Fourth Coffee", does: "bills its offices by the kilo, on the last Friday", mark: <path d="M6 4v9h12M14 4v16" /> },
  { name: "Wetherby", does: "sends one bill for every truck that arrives", mark: <path d="M3 6l4.5 12L12 8l4.5 10L21 6" /> },
  { name: "Litware", does: "bills its clients by the hour, in four currencies", mark: <path d="M5 4v16h14M10 4v11h9" /> },
]

function Logos() {
  return (
    <div className="flex min-h-80 flex-col justify-center">
      <LogoStrip label="Who uses Northwind" names={customers} />
    </div>
  )
}

const today = new Date(2026, 11, 24, 15, 0)
const at = (day: number, hour: number, minute: number) => new Date(2026, 11, day, hour, minute)
let refused = false
const happened: Notice[] = [
  {
    id: "invite",
    from: "Maya Lindström",
    text: "invited you to the Lisbon office",
    at: at(24, 14, 20),
    unread: true,
    actions: [
      { label: "Accept", doneLabel: "You are in the Lisbon office", onSelect: () => wait(900) },
      { label: "Decline", doneLabel: "You said no", onSelect: () => wait(900) },
    ],
  },
  {
    id: "failed",
    from: "Contoso",
    text: "could not pay invoice 4824, because the card expired",
    at: at(24, 11, 5),
    unread: true,
    tone: "alert",
    actions: [
      {
        label: "Try the card again",
        doneLabel: "Paid, $840",
        onSelect: async () => {
          await wait(900)
          refused = !refused
          if (refused) throw new Error("demo")
        },
      },
    ],
  },
  { id: "paid", from: "Adventure Works", text: "paid invoice 4817, $7,420", at: at(24, 9, 12), unread: true },
  { id: "note", from: "Omar Haddad", text: "left a note on Fabrikam Labs", at: at(23, 17, 48), unread: true },
  { id: "photo", from: "Zoë Martínez", text: "changed the logo on your invoices", at: at(23, 10, 30) },
  { id: "sent", from: "Northwind", text: "sent 12 reminders for you", at: at(21, 8, 0) },
]

function Notices() {
  const [notices, setNotices] = useState(happened)
  const read = (ids: string[]) => setNotices((all) => all.map((n) => (ids.includes(n.id) ? { ...n, unread: false } : n)))
  return (
    <div className="mx-auto max-w-180">
      <NotificationList notices={notices} now={today} onRead={read} onOpen={() => {}} />
      <div className="mt-10 flex gap-1.5">
        {notices.length ? (
          <Button look="quiet" onClick={() => setNotices([])}>
            See it empty
          </Button>
        ) : (
          <Button look="quiet" onClick={() => setNotices(happened)}>
            Bring them back
          </Button>
        )}
      </div>
    </div>
  )
}

const plans = [
  { value: "solo", name: "Solo", price: "$10 a month", action: "Start with Solo" },
  { value: "team", name: "Team", price: "$24 a month", action: "Start with Team" },
  { value: "company", name: "Company", price: "Let's talk", action: "Talk to us" },
]
const groups = [
  {
    label: "Invoices",
    rows: [
      { label: "Invoices a month", values: ["30", "Unlimited", "Unlimited"] },
      { label: "Reminders", values: ["Sent for you", "Sent for you", "Sent for you"] },
      { label: "Your own logo", values: ["Yes", "Yes", "Yes"] },
      { label: "Late fees", values: ["No", "Added for you", "Added for you"] },
    ],
  },
  {
    label: "Getting paid",
    rows: [
      { label: "Cards", values: ["2.9%", "1.4%", "Your own rate"] },
      { label: "Bank payments", values: ["No", "Yes", "Yes"] },
      { label: "Money in your bank", values: ["Two days", "Two days", "Same day"] },
    ],
  },
  {
    label: "People",
    rows: [
      { label: "People on one account", values: ["One", "Ten", "As many as you like"] },
      { label: "Your accountant can read along", values: ["Free", "Free", "Free"] },
      { label: "Phone help", values: ["No", "Weekdays", "Any time"] },
    ],
  },
]

function Compared() {
  const [chose, setChose] = useState("")
  return (
    <div className="mx-auto max-w-280">
      <PlanComparison plans={plans} groups={groups} defaultValue="team" onChoose={(p) => setChose(`Chose ${p}.`)} />
      <p role="status" className={`mt-4 min-h-5 ${note}`}>
        {chose}
      </p>
    </div>
  )
}

const counts = [
  { value: "$41M", label: "paid through Northwind in 2026", story: "Every invoice sent from January 1 to today, counted on the day the money arrived." },
  { value: "4 days", label: "until an invoice is paid", story: "Half of all invoices are paid sooner than that. Without reminders it takes eleven days." },
  { value: "38", label: "countries with card payments", story: "Bank transfers work everywhere. Five more countries follow in spring." },
]

function Numbers() {
  return (
    <Page>
      <PageSection title="A year of getting paid">
        <NumbersBand numbers={counts} />
      </PageSection>
    </Page>
  )
}

const known = [
  { label: "Home", href: "/home" },
  { label: "Invoices", href: "/invoices" },
  { label: "Customers", href: "/customers" },
  { label: "Payments", href: "/payments" },
  { label: "Reports", href: "/reports" },
  { label: "Pricing", href: "/pricing" },
  { label: "Card and bank settings", href: "/settings/payments" },
  { label: "Team", href: "/settings/team" },
]

function Lost() {
  const [path, setPath] = useState("/invocies/4821")
  const [went, setWent] = useState("")
  return (
    <Navigate value={(href) => setWent(`Went to ${href}.`)}>
      <div className="mx-auto max-w-280 py-6">
        <NotFound key={path} path={path} pages={known} />
        <div className="mt-6 flex flex-wrap items-center gap-1.5 border-t border-on-ground/12 pt-6">
          {["/invocies/4821", "/custmoers", "/team-lunch"].map((p) => (
            <Button key={p} look="quiet" aria-pressed={p === path} onClick={() => setPath(p)}>
              {p}
            </Button>
          ))}
          <p role="status" className={`pl-3 ${note}`}>
            {went || "Try another wrong address."}
          </p>
        </div>
      </div>
    </Navigate>
  )
}

function Letters() {
  const [run, setRun] = useState(0)
  const [joined, setJoined] = useState(false)
  return (
    <div className="mx-auto flex min-h-120 max-w-280 flex-col justify-center gap-8">
      <Newsletter
        key={run}
        title="How small companies get paid on time"
        often="One mail on the first Tuesday of the month"
        last={{ subject: "Three shops that stopped chasing", date: "Dec 1" }}
        next="Jan 5"
        onJoin={async (email) => {
          await wait(900)
          if (email.startsWith("fail")) throw new Error("demo")
          setJoined(true)
        }}
      />
      <div className="min-h-12">
        {joined && (
          <Button
            look="quiet"
            onClick={() => {
              setJoined(false)
              setRun(run + 1)
            }}
          >
            Start over
          </Button>
        )}
      </div>
    </div>
  )
}

export const blocks: { id: string; name: string; Show: ComponentType; frame?: "wide" | "full" }[] = [
  { id: "page-header", name: "Page header", Show: Headers, frame: "wide" },
  { id: "comparison-table", name: "Comparison table", Show: Comparisons, frame: "wide" },
  { id: "contact-section", name: "Contact section", Show: Contacts, frame: "wide" },
  { id: "questions", name: "Questions", Show: Asked, frame: "wide" },
  { id: "logo-strip", name: "Logo strip", Show: Logos, frame: "wide" },
  { id: "notification-list", name: "Notification list", Show: Notices, frame: "wide" },
  { id: "plan-comparison", name: "Plan comparison", Show: Compared, frame: "wide" },
  { id: "numbers-band", name: "Numbers band", Show: Numbers, frame: "wide" },
  { id: "not-found", name: "Not found", Show: Lost, frame: "wide" },
  { id: "newsletter", name: "Newsletter", Show: Letters, frame: "wide" },
]
