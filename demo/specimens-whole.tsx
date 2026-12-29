import { useEffect, useRef, useState, type ComponentType } from "react"
import { Button } from "../registry/one-surface/button"
import { ChatBox, type ChatMessage } from "../registry/one-surface/chat-box"
import { ConfirmAction } from "../registry/one-surface/confirm-action"
import { DataList, DataRow } from "../registry/one-surface/data-row"
import { DetailPanel } from "../registry/one-surface/detail-panel"
import { Expandable } from "../registry/one-surface/expandable"
import { Hint, HintButton } from "../registry/one-surface/hint"
import { Closing, Footer, Hero, PageSection, Quote, Reasons } from "../registry/one-surface/landing"
import { LineChart } from "../registry/one-surface/line-chart"
import { Navigate } from "../registry/one-surface/link"
import { PageMessage } from "../registry/one-surface/page-message"
import { Avatar } from "../registry/one-surface/person"
import { Pricing, type Plan } from "../registry/one-surface/pricing"
import { Progress } from "../registry/one-surface/progress"
import { QuickForm } from "../registry/one-surface/quick-form"
import { RankedBars } from "../registry/one-surface/ranked-bars"
import { RunHistory } from "../registry/one-surface/run-history"
import { SettingRow, SettingsSection } from "../registry/one-surface/settings"
import { SignIn } from "../registry/one-surface/sign-in"
import { Switch } from "../registry/one-surface/switch"
import { TopBar } from "../registry/one-surface/top-bar"
import { UndoLine } from "../registry/one-surface/undo-line"

const column = "mx-auto flex max-w-108 flex-col gap-12"
const note = "text-[14px] leading-5 tracking-[-0.01em] text-on-ground-muted"
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

function Details() {
  return (
    <div className="mx-auto flex max-w-108 flex-col gap-1.5">
      <DetailPanel
        title="Northwind Traders"
        detail="Invoice 4821, due Dec 29"
        value="$1,240"
        facts={[
          { label: "Sent", value: "Dec 15" },
          { label: "Opened", value: "Twice, last on Dec 22" },
          { label: "Pays with", value: "Card ending 4417" },
        ]}
        actions={(close) => (
          <>
            <Button look="soft" onClick={close}>
              Download
            </Button>
            <Button className="flex-1" onClick={close}>
              Send reminder
            </Button>
          </>
        )}
      >
        They usually pay two days early. The last four invoices were on time.
      </DetailPanel>
      <DetailPanel title="Wilhelmina Castellanos-Oyelaran and Partners International" detail="Invoice 4820, twelve days late" value="$38,000" facts={[{ label: "Sent", value: "Nov 28" }]} />
      <DetailPanel title="Contoso" value="$15.50">
        Paid by bank transfer.
      </DetailPanel>
    </div>
  )
}

function Expandables() {
  return (
    <div className={column}>
      <div>
        <Expandable title="Can I change plans later?" defaultOpen>
          Yes, at any time. You pay the difference for the days that are left, and nothing is lost when you move down.
        </Expandable>
        <Expandable title="What happens to my invoices if I stop paying?">They stay yours. You can read and download them for a year.</Expandable>
        <Expandable title="Do you charge for people who only look?">No.</Expandable>
      </div>
      <div>
        <Expandable title="Reminders" summary="3 days before">
          <Switch label="Remind customers before the due date" defaultChecked />
        </Expandable>
        <Expandable title="Late fee" summary="None, and never charged automatically">
          Added to the next invoice.
        </Expandable>
      </div>
    </div>
  )
}

const glyph = (d: string) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
)

function Hints() {
  return (
    <div className={column}>
      <p className="text-[16px] leading-6 tracking-[-0.015em]">
        Your <Hint word="net revenue">What is left after refunds, fees, and tax.</Hint> grew by 12%, and <Hint word="churn">The share of customers who left this month.</Hint> stayed the same.
      </p>
      <div className="flex justify-between">
        <div className="flex gap-1.5">
          <HintButton label="Copy link">{glyph("M10 14a4 4 0 0 0 6 .5l3-3a4.2 4.2 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6-.5l-3 3a4.2 4.2 0 0 0 6 6l1-1")}</HintButton>
          <HintButton label="Download">{glyph("M12 4v11M7 11l5 5 5-5M5 20h14")}</HintButton>
          <HintButton label="Print">{glyph("M7 9V4h10v5M7 17H5a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-2M7 14h10v6H7z")}</HintButton>
        </div>
        <HintButton align="end" label="Full screen">
          {glyph("M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5")}
        </HintButton>
      </div>
    </div>
  )
}

function Messages() {
  const [round, setRound] = useState(0)
  return (
    <div key={round} className="mx-auto flex max-w-160 flex-col gap-1.5">
      <PageMessage tone="alert" title="Payments are paused" action={{ label: "Update card", onSelect: () => {} }}>
        Your card expired on Dec 20. Invoices still go out, but nobody can pay them.
      </PageMessage>
      <PageMessage tone="done" title="Your import finished" onClose={() => {}}>
        All 412 customers are in.
      </PageMessage>
      <PageMessage title="We're doing maintenance on Sunday" action={{ label: "See times", onSelect: () => {} }} onClose={() => {}}>
        Northwind will be read-only from 02:00 to 03:00.
      </PageMessage>
      <PageMessage title="You're looking at a copy" />
      <div className="mt-6">
        <Button look="quiet" onClick={() => setRound(round + 1)}>
          Show them again
        </Button>
      </div>
    </div>
  )
}

const people = ["Felix Tran", "Maya Lindström", "Omar Haddad", "Zoë Martínez"]

function Undos() {
  const [asked, setAsked] = useState<string[]>([])
  const [gone, setGone] = useState<string[]>([])
  const [archived, setArchived] = useState(false)
  return (
    <div className={column}>
      <DataList label="Team">
        {people.map((p) => (
          <DataRow
            key={p}
            title={p}
            leading={<Avatar name={p} />}
            gone={gone.includes(p)}
            undo={
              asked.includes(p)
                ? { label: `Removed ${p}`, onUndo: () => setAsked((a) => a.filter((x) => x !== p)), onDone: () => setGone((g) => [...g, p]) }
                : undefined
            }
            actions={
              <Button look="quiet" aria-label={`Remove ${p}`} onClick={() => setAsked((a) => [...a, p])}>
                Remove
              </Button>
            }
          />
        ))}
      </DataList>
      {archived ? (
        <UndoLine label="Archived 3 conversations" onUndo={() => setArchived(false)} onDone={() => setArchived(false)} />
      ) : (
        <div>
          <Button look="quiet" onClick={() => setArchived(true)}>
            Archive 3 conversations
          </Button>
        </div>
      )}
    </div>
  )
}

function SignIns() {
  const [way, setWay] = useState("")
  return (
    <div className="mx-auto flex max-w-96 flex-col gap-20">
      <SignIn
        product="Northwind"
        onSendCode={async () => wait(800)}
        onCode={async (_, code) => {
          await wait(900)
          if (code !== "123456") return "That code isn't right. Try 123456."
          setWay("Signed in")
        }}
        others={[{ label: "Continue with Google", onSelect: () => setWay("Google chosen") }]}
      >
        {way || "New here? Ask your workspace owner for an invitation."}
      </SignIn>
      <SignIn
        product="Fabrikam"
        onPassword={async () => {
          await wait(800)
          return "The email or password isn't right."
        }}
      />
    </div>
  )
}

function Settings() {
  return (
    <div className="mx-auto max-w-240">
      <SettingsSection title="Workspace" detail="What customers see on invoices and emails.">
        <SettingRow label="Name" detail="Northwind Traders">
          <QuickForm quiet align="end" label="Rename" field="New name" placeholder="Northwind Traders" submitLabel="Rename" doneLabel="Renamed" onSubmit={() => wait(800)} />
        </SettingRow>
        <SettingRow label="Address" detail="Bahnhofstrasse 12, 8001 Zurich">
          <Button look="quiet">Change</Button>
        </SettingRow>
      </SettingsSection>
      <SettingsSection title="Emails" detail="Changes are saved as you make them.">
        <Switch label="When an invoice is paid" defaultChecked />
        <Switch label="When a payment fails" detail="Sent to everyone who can fix it" defaultChecked />
        <Switch label="A summary every Monday" />
      </SettingsSection>
      <SettingsSection title="Leaving" detail="You can download everything first.">
        <SettingRow label="Delete workspace" detail="Removes 14 reports for 6 people">
          <ConfirmAction quiet align="end" label="Delete workspace" consequence="This removes 14 reports for everyone. You can't undo it." doneLabel="Workspace deleted" onConfirm={() => wait(1200)} />
        </SettingRow>
      </SettingsSection>
    </div>
  )
}

const answer = "Three invoices are late, for $41,700 in total.\n\nFabrikam Labs owes the most: $38,000, now twelve days late. They have opened the invoice four times, so a short call may work better than another email."

function Chats() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [busy, setBusy] = useState(false)
  const timer = useRef<ReturnType<typeof setInterval>>(undefined)
  const count = useRef(0)
  const stop = () => {
    clearInterval(timer.current)
    setBusy(false)
    setMessages((m) => m.map((x) => (x.state === "writing" ? { ...x, state: undefined } : x)))
  }
  useEffect(() => () => clearInterval(timer.current), [])

  const reply = () => {
    const id = `m${count.current++}`
    let at = 0
    setBusy(true)
    setMessages((m) => [...m, { id, from: "them", text: "", state: "writing" }])
    timer.current = setInterval(() => {
      at += 6
      setMessages((m) => m.map((x) => (x.id === id ? { ...x, text: answer.slice(0, at) } : x)))
      if (at >= answer.length) stop()
    }, 50)
  }

  return (
    <div className="mx-auto h-160 max-w-140">
      <ChatBox
        title="What do you want to know?"
        placeholder="Ask about your invoices"
        starters={["Who is late?", "How did December go?", "Fail to send this"]}
        messages={messages}
        busy={busy}
        onStop={stop}
        onSend={(text) => {
          const failed = text.startsWith("Fail")
          setMessages((m) => [...m, { id: `m${count.current++}`, from: "me", text, state: failed ? "failed" : undefined }])
          if (!failed) reply()
        }}
        onRetry={(m) => {
          setMessages((all) => all.map((x) => (x.id === m.id ? { ...x, state: undefined } : x)))
          reply()
        }}
      />
    </div>
  )
}

const plans: Plan[] = [
  { value: "solo", name: "Solo", detail: "For one person", price: { month: 12, year: 10 }, features: ["30 invoices a month", "Card payments", "Reminders"], action: "Start with Solo" },
  { value: "team", name: "Team", detail: "For up to ten people", price: { month: 30, year: 24 }, features: ["Unlimited invoices", "Card and bank payments", "Reports and late fees", "Roles for your accountant"], action: "Start with Team" },
  { value: "company", name: "Company", detail: "For many teams", features: ["Everything in Team", "Your own contract", "A person to call"], action: "Talk to us" },
]

function Prices() {
  const [chose, setChose] = useState("Nothing chosen yet")
  return (
    <div className="mx-auto max-w-240">
      <Pricing plans={plans} defaultValue="team" yearLabel="Yearly, 20% off" onChoose={(p, period) => setChose(`Chose ${p}, by ${period}`)} />
      <p className={`mt-4 ${note}`}>{chose}</p>
    </div>
  )
}

const days = Array.from({ length: 24 }, (_, i) => ({ label: `Dec ${i + 1}`, value: Math.round(6800 + i * 270 + Math.sin(1 + i * 0.9) * 900 + Math.sin(3 + i * 2.3) * 700) }))
const dollars = (n: number) => `$${n.toLocaleString("en-US")}`

function Landings() {
  const [at, setAt] = useState("/")
  const actions = (
    <>
      <Button look="bright">Send your first invoice</Button>
      <Button look="quiet">See a demo</Button>
    </>
  )
  return (
    <Navigate value={setAt}>
      <div className="@container/page">
        <TopBar brand="Northwind" links current={at} nav={[{ items: [{ label: "Product", href: "/product" }, { label: "Pricing", href: "/pricing" }, { label: "Help", href: "/help" }] }]} actions={<Button look="bright">Try it</Button>} />
        <Hero title="Get paid without asking twice" actions={actions} show={<LineChart label="Paid by day" points={days} headline="$236,418" note="12% more than November" tone="good" format={dollars} tick={(n) => `$${n / 1000}K`} />}>
          Northwind sends your invoices, reminds people politely, and tells you who needs a call.
        </Hero>
        <Reasons
          title="Less chasing, more knowing"
          items={[
            { title: "Reminders that sound like you", text: "Write one, once. It goes out before the due date and stops the moment someone pays.", show: <Progress label="Reminders sent" value={0.8} detail="32 of 40 this week" /> },
            { title: "See trouble early", text: "Every failed payment shows up with its reason and what to do about it.", show: <RunHistory label="Payments" runs={Array.from({ length: 20 }, (_, i) => ({ id: i, ok: i !== 13, size: 20 + ((i * 7) % 13), label: i === 13 ? "Card expired, Dec 18" : `Paid, Dec ${i + 4}` }))} /> },
            { title: "Know who to call", text: "The largest late payment is always at the top.", show: <RankedBars label="Late payments" format={dollars} rows={[{ name: "Fabrikam Labs", value: 38000 }, { name: "Globex Logistics", value: 2860 }, { name: "Contoso", value: 840 }]} /> },
          ]}
        />
        <Quote name="Felix Tran" detail="Sample customer">
          I stopped keeping a list of who owes us money. It keeps itself.
        </Quote>
        <PageSection title="One price per team">
          <Pricing plans={plans} defaultValue="team" yearLabel="Yearly, 20% off" onChoose={() => {}} />
        </PageSection>
        <PageSection title="Questions">
          <Expandable title="Can I change plans later?">Yes, at any time.</Expandable>
          <Expandable title="Do my customers need an account?">No. They get a link and pay.</Expandable>
        </PageSection>
        <Closing title="Send one today" actions={actions} />
        <Footer
          note="Northwind is a made-up company."
          groups={[
            { label: "Product", links: [{ label: "Invoices", href: "/invoices" }, { label: "Pricing", href: "/pricing" }] },
            { label: "Company", links: [{ label: "About", href: "/about" }, { label: "Contact", href: "/contact" }] },
          ]}
        />
      </div>
    </Navigate>
  )
}

export const whole: { id: string; name: string; Show: ComponentType }[] = [
  { id: "detail-panel", name: "Detail panel", Show: Details },
  { id: "expandable", name: "Expandable", Show: Expandables },
  { id: "hint", name: "Hint", Show: Hints },
  { id: "page-message", name: "Page message", Show: Messages },
  { id: "undo-line", name: "Undo line", Show: Undos },
  { id: "sign-in", name: "Sign in", Show: SignIns },
  { id: "settings", name: "Settings page", Show: Settings },
  { id: "chat-box", name: "Chat box", Show: Chats },
  { id: "pricing", name: "Pricing", Show: Prices },
  { id: "landing", name: "Landing page", Show: Landings },
]
