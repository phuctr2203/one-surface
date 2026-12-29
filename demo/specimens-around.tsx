import { useEffect, useRef, useState, type ComponentType } from "react"
import { AnnouncementBar } from "../registry/one-surface/announcement-bar"
import { Button } from "../registry/one-surface/button"
import { CookieChoice } from "../registry/one-surface/cookie-choice"
import { GrowingCard } from "../registry/one-surface/growing-card"
import { Navigate } from "../registry/one-surface/link"
import { OfflineNotice } from "../registry/one-surface/offline-notice"
import { PageOutline } from "../registry/one-surface/page-outline"
import { Person } from "../registry/one-surface/person"
import { PhoneTabBar } from "../registry/one-surface/phone-tab-bar"
import { ReorderList } from "../registry/one-surface/reorder-list"
import { ResizablePanels } from "../registry/one-surface/resizable-panels"
import { ScrollArea } from "../registry/one-surface/scroll-area"
import { SetupChecklist } from "../registry/one-surface/setup-checklist"
import { Steps } from "../registry/one-surface/steps"
import { TextField } from "../registry/one-surface/text-field"
import { UnsavedChangesBar } from "../registry/one-surface/unsaved-changes-bar"
import { UserMenu } from "../registry/one-surface/user-menu"

const column = "mx-auto flex max-w-108 flex-col gap-8"
const text = "text-[16px] leading-6 tracking-[-0.015em]"
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
const small = "text-[14px] leading-5 tracking-[-0.01em] text-on-ground-muted"
const big = "text-[32px] leading-9 font-medium tracking-[-0.045em]"

const Icon = ({ d, size = 22 }: { d: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" className="block shrink-0" aria-hidden="true">
    <path d={d} />
  </svg>
)

const checkout = [
  { label: "Your cart", short: "Cart", title: "3 things, $184", detail: "Two desk lamps and a pack of paper." },
  { label: "Delivery", title: "Where should it go?", detail: "Felix Tran, Rue du Lac 12, Lausanne. It arrives on Monday, December 28." },
  { label: "Payment", title: "Pay by card", detail: "The Visa ending in 4242. You pay when we send it." },
  { label: "Look it over", short: "Review", title: "Ready to order", detail: "Everything in one place, before you pay $184." },
]

function StepsDemo() {
  const [at, setAt] = useState(1)
  const now = checkout[at]
  return (
    <div className="mx-auto max-w-200">
      <Steps label="Checkout" steps={checkout} at={at} onBack={setAt} doneLabel="Order placed" />
      <div className="min-h-32 px-5 pt-8 pb-6">
        <p className={big}>{now ? now.title : "Thank you, Felix"}</p>
        <p className={`${text} pt-2 text-pretty text-on-ground-muted`}>{now ? now.detail : "We sent the receipt to felix@northwind.example."}</p>
      </div>
      <Button look={now ? "bright" : "quiet"} onClick={() => setAt(now ? at + 1 : 0)}>
        {!now ? "Start again" : at === 3 ? "Place order" : "Continue"}
      </Button>
    </div>
  )
}

const team = ["Felix Tran", "Maya Lindström", "Omar Haddad", "Zoë Martínez", "Ines Rocha", "Jonas Weber", "Priya Nair", "Tom Okafor", "Lena Fischer", "Marco Conti", "Aiko Sato", "Nora Dahl", "Samir Aziz", "Elif Kaya", "Paul Meyer", "Rosa Vidal"]
const jobs = ["Owner", "Design", "Finance", "Support", "Engineering"]

function Scrolls() {
  return (
    <div className={column}>
      <div>
        <p className={`${big} pb-4`}>Northwind team</p>
        <ScrollArea label="Team" height={336} noun={["person", "people"]}>
          {team.map((name, i) => (
            <div key={name} className="flex h-16 items-center">
              <Person name={name} detail={i ? jobs[1 + (i % 4)] : jobs[0]} />
            </div>
          ))}
        </ScrollArea>
      </div>
    </div>
  )
}

const tabs = [
  { label: "Home", href: "/home", icon: <Icon d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z" /> },
  { label: "Invoices", href: "/invoices", icon: <Icon d="M7 3h7l5 5v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM10 13h5M10 17h5" /> },
  { label: "Search", href: "/search", icon: <Icon d="M16.5 16.5L21 21M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0z" /> },
  { label: "Inbox", href: "/inbox", count: 3, icon: <Icon d="M4 13.5h4.5l1.5 2.5h4l1.5-2.5H20M6 5h12l3 8.5V18a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18v-4.5z" /> },
  { label: "You", href: "/you", icon: <Icon d="M12 11.5a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5a7.5 7.5 0 0 1 15 0" /> },
]
const bills = ["Northwind Traders", "Fabrikam Labs", "Globex Logistics", "Contoso", "Adventure Works", "Wetherby Freight", "Tailspin Toys", "Litware", "Proseware", "Alpine Ski House", "Fourth Coffee", "Trey Research"]

function TabBars() {
  const [at, setAt] = useState("/invoices")
  return (
    <div className="mx-auto h-150 max-w-90 overflow-hidden rounded-[40px] border border-on-ground/20">
      <Navigate value={setAt}>
        <div role="region" aria-label="Phone" tabIndex={0} className="h-full overflow-y-auto outline-none [scrollbar-width:none] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus">
          <div className="min-h-full px-6.5 pt-11 pb-4">
            <p className={`${big} pb-6`}>{tabs.find((t) => t.href === at)!.label}</p>
            <ul>
              {bills.map((b, i) => (
                <li key={b} className={`flex h-16 items-center justify-between gap-4 border-t border-on-ground/12 ${text}`}>
                  <span className="truncate font-medium">{b}</span>
                  <span className="tabular-nums">${(1240 - i * 85).toLocaleString("en-US")}</span>
                </li>
              ))}
            </ul>
            <p className={`${small} border-t border-on-ground/12 pt-4`}>12 invoices, all sent in December.</p>
          </div>
          <PhoneTabBar items={tabs} current={at} />
        </div>
      </Navigate>
    </div>
  )
}

const places = [
  { value: "northwind", label: "Northwind", detail: "16 people" },
  { value: "lakeside", label: "Lakeside Studio", detail: "4 people" },
  { value: "home", label: "Just me", detail: "Private" },
]
const pages = [
  { label: "Profile", href: "/profile" },
  { label: "Billing", href: "/billing" },
]

function UserMenus() {
  const [here, setHere] = useState("northwind")
  const shared = { name: "Felix Tran", email: "felix@northwind.example", items: pages, workspaces: places, workspace: here, onSwitch: setHere, onSignOut: () => wait(1200) }
  return (
    <Navigate value={() => {}}>
    <div className="mx-auto flex h-150 max-w-108 flex-col justify-between">
      <div className="flex h-18 items-center justify-between border-b border-on-ground/12">
        <span className="text-[20px] leading-7 font-medium tracking-[-0.04em]">{places.find((p) => p.value === here)!.label}</span>
        <UserMenu {...shared} compact align="end" />
      </div>
      <div className="w-64 max-w-full">
        <UserMenu {...shared} side="up" />
      </div>
    </div>
    </Navigate>
  )
}

const guide = [
  { id: "before", label: "Before you start", body: ["You need the address of your old shop and about ten minutes. Nothing changes for your customers until the last step, so you can stop at any point and come back.", "Ask Omar Haddad for the export if you don't have access to the old shop yourself."] },
  { id: "products", label: "Bring your products", body: ["Upload the file you exported. We match the columns for you and show the first ten rows, so you can see that names and prices ended up in the right place."] },
  { id: "photos", label: "Photos", body: ["Photos come along if their links still work. The ones that don't are listed at the end, with the product they belong to."] },
  { id: "customers", label: "Customers and orders", body: ["Orders from the last two years are kept. Older ones stay in the export file, which we store for you in case you need it.", "Customers don't get an email when you move them. They sign in with the address they always used, and choose a new password the first time.", "Notes your team wrote about a customer come along too. Only people at Northwind can read them."] },
  { id: "payments", label: "Payments", body: ["Connect your bank before you switch. The first payout takes three working days, and after that they arrive every morning."] },
  { id: "switch", label: "Switch over", body: ["Point your address to the new shop. It takes up to an hour until everyone sees it. Until then, both shops take orders and nothing is lost.", "Keep the old shop for a month. If something is missing, you can still look it up there."] },
]

function Outlines() {
  return (
    <div role="region" aria-label="Guide" tabIndex={0} className="mx-auto h-130 max-w-240 overflow-y-auto outline-none [scrollbar-color:var(--quiet)_transparent] [scrollbar-width:thin] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-solid focus-visible:outline-focus">
      <PageOutline items={guide}>
        <h2 className="pt-4 text-[40px] leading-11 font-medium tracking-[-0.055em] text-balance @3xl/outline:pt-0">Moving your shop to Northwind</h2>
        {guide.map((g) => (
          <section key={g.id} id={g.id} className="pt-10">
            <h3 className="text-[24px] leading-8 font-medium tracking-[-0.04em]">{g.label}</h3>
            {g.body.map((b) => (
              <p key={b} className={`${text} max-w-140 pt-3 text-pretty text-on-ground-muted`}>
                {b}
              </p>
            ))}
          </section>
        ))}
        <div className="h-24" />
      </PageOutline>
    </div>
  )
}

const threads = [
  { from: "Maya Lindström", what: "The lamps arrived, one is chipped", time: "14:20", fresh: true },
  { from: "Fabrikam Labs", what: "Can we pay in two parts?", time: "11:05", fresh: true },
  { from: "Omar Haddad", what: "Numbers for the December report", time: "09:40", fresh: true },
  { from: "Zoë Martínez", what: "Photos from the Lisbon office", time: "Wed" },
  { from: "Contoso", what: "New delivery address", time: "Tue" },
]
const facts = [
  ["Orders", "4"],
  ["Spent", "$612"],
  ["Since", "March 2024"],
  ["Last order", "December 18"],
]

function Panels() {
  return (
    <div className="mx-auto max-w-280">
      <ResizablePanels
        label="Messages"
        height={460}
        panels={[
          {
            title: "Inbox",
            summary: "3 unread",
            size: 7,
            min: 220,
            content: (
              <ul>
                {threads.map((t) => (
                  <li key={t.from} className="flex h-17 items-center gap-4 border-t border-on-ground/12">
                    <span className="min-w-0 flex-1">
                      <span className={`block truncate ${text} ${t.fresh ? "font-medium" : "text-on-ground-muted"}`}>{t.from}</span>
                      <span className="block truncate text-[14px] leading-5 text-on-ground-muted">{t.what}</span>
                    </span>
                    <span className="shrink-0 text-[14px] leading-5 text-on-ground-muted tabular-nums">{t.time}</span>
                  </li>
                ))}
              </ul>
            ),
          },
          {
            title: "Maya Lindström",
            size: 11,
            min: 260,
            content: (
              <div className="border-t border-on-ground/12 pt-6">
                <div className="max-w-140">
                <p className="text-[28px] leading-8 font-medium tracking-[-0.045em] text-balance">The lamps arrived, one is chipped</p>
                <p className={`${text} pt-4 text-pretty`}>Hello, both desk lamps came this morning. One has a chip near the base, so it doesn't stand straight. The other one is perfect.</p>
                <p className={`${text} pt-3 text-pretty`}>Could you send a new base? I can bring the old one to the shop on Monday.</p>
                <p className={`${text} pt-3`}>Maya</p>
                </div>
              </div>
            ),
          },
          {
            title: "Customer",
            summary: "4 orders",
            size: 6,
            min: 200,
            content: (
              <dl>
                {facts.map(([k, v]) => (
                  <div key={k} className={`flex min-h-12 items-center justify-between gap-4 border-t border-on-ground/12 ${text}`}>
                    <dt className="text-on-ground-muted">{k}</dt>
                    <dd className="text-right tabular-nums">{v}</dd>
                  </div>
                ))}
              </dl>
            ),
          },
        ]}
      />
    </div>
  )
}

function Announcements() {
  const [round, setRound] = useState(0)
  const [gone, setGone] = useState(false)
  return (
    <div className="mx-auto min-h-140 max-w-280">
      <AnnouncementBar key={round} title="Reminders now send themselves" action={{ label: "Turn them on", href: "#announcement-bar" }} onClose={() => setGone(true)}>
        When an invoice is three days late, we send a friendly note for you and tell you when it is paid. You can read every note before it goes out, and stop them for one customer or for all.
      </AnnouncementBar>
      <div className="flex h-18 items-center justify-between gap-4 px-5">
        <span className="text-[20px] leading-7 font-medium tracking-[-0.04em]">Northwind</span>
        {gone && (
          <Button
            look="quiet"
            onClick={() => {
              setGone(false)
              setRound(round + 1)
            }}
          >
            Show the news again
          </Button>
        )}
      </div>
      <div className="px-5 pt-32">
        <p className="max-w-160 text-[56px] leading-[60px] font-medium tracking-[-0.06em] text-balance">Invoices that get paid</p>
        <p className={`${text} max-w-100 pt-5 text-pretty text-on-ground-muted`}>Send them in a minute, see who has paid, and stop writing reminders by hand.</p>
      </div>
    </div>
  )
}

function Cookies() {
  const [round, setRound] = useState(0)
  return (
    <div role="region" aria-label="Website" tabIndex={0} className="-mx-3 h-150 max-w-286 overflow-y-auto px-3 outline-none [scrollbar-width:none] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-solid focus-visible:outline-focus">
      <div className="pt-6">
        <p className="max-w-160 text-[56px] leading-[60px] font-medium tracking-[-0.06em] text-balance">Desk lamps that last</p>
        <p className={`${text} max-w-100 pt-5 text-pretty text-on-ground-muted`}>Made in Lausanne, repaired for free, and sent to you within three days.</p>
        <ul className="pt-16 pb-16">
          {["The small one, $64", "The tall one, $92", "The one for the wall, $78", "Spare bulbs, $9", "A new cable, $14", "Repairs, free"].map((l) => (
            <li key={l} className="flex h-17 items-center border-t border-on-ground/12 text-[20px] leading-7 tracking-[-0.03em]">
              {l}
            </li>
          ))}
        </ul>
        <div className={`${small} flex items-center justify-between gap-4 border-t border-on-ground/12 pt-6 pb-4`}>
          Northwind, Rue du Lac 12, Lausanne
          <Button
            look="quiet"
            onClick={() => {
              localStorage.removeItem("demo-cookies")
              setRound(round + 1)
            }}
          >
            Ask again
          </Button>
        </div>
      </div>
      <CookieChoice
        key={round}
        rememberAs="demo-cookies"
        onChoose={() => {}}
        kinds={[
          { value: "count", label: "Counting visits", detail: "We see how many people read a page, not who they are." },
          { value: "likes", label: "Remembering what you like", detail: "The lamps you looked at come first next time." },
        ]}
      />
    </div>
  )
}

const jobsToDo = [
  { value: "bank", label: "Connect your bank", detail: "So you can see who has paid. It takes about two minutes.", action: "Connect" },
  { value: "logo", label: "Add your logo", detail: "It goes on every invoice, at the top left.", action: "Choose a picture" },
  { value: "invoice", label: "Send your first invoice", detail: "Send it to yourself first if you want to see how it looks.", action: "Write it" },
  { value: "team", label: "Invite your team", detail: "Maya and Omar already asked for access.", action: "Invite" },
]

function Checklists() {
  const [done, setDone] = useState(["bank"])
  const [round, setRound] = useState(0)
  const [gone, setGone] = useState(false)
  return (
    <div className={`${column} min-h-110`}>
      <SetupChecklist
        key={round}
        title="Set up Northwind"
        tasks={jobsToDo}
        done={done}
        onDo={async (v) => {
          await wait(700)
          setDone((d) => [...d, v])
        }}
        doneLabel="Northwind is ready"
        onGone={() => setGone(true)}
      />
      {gone && (
        <Button
          look="quiet"
          className="self-start"
          onClick={() => {
            setDone([])
            setGone(false)
            setRound(round + 1)
          }}
        >
          Start over
        </Button>
      )}
    </div>
  )
}

const opened = [3, 2, 2, 4, 6, 11, 20, 38, 64, 112, 84, 60, 46, 38, 42, 44, 36, 30, 26, 22, 24, 26, 18, 10]
const pictures = {
  nine: (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" fill="currentColor" aria-hidden="true">
      {opened.map((h, i) => (
        <rect key={i} x={44 + i * 13} y={230 - h * 1.4} width="7" height={h * 1.4} rx="3.5" opacity={i === 9 ? 1 : 0.28} />
      ))}
      <rect x="44" y="242" width="306" height="2" rx="1" opacity=".28" />
    </svg>
  ),
  map: (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" fill="currentColor" aria-hidden="true">
      {Array.from({ length: 108 }, (_, i) => (
        <circle key={i} cx={22 + (i % 12) * 32.4} cy={22 + Math.floor(i / 12) * 32} r="2" opacity=".3" />
      ))}
      <path d="M119 118L281 86L216 214z" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="119" cy="118" r="26" />
      <circle cx="281" cy="86" r="16" />
      <circle cx="216" cy="214" r="38" />
    </svg>
  ),
  quiet: (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" fill="currentColor" aria-hidden="true">
      {[150, 210, 120, 180, 96, 164].map((w, i) => (
        <rect key={i} x="60" y={46 + i * 32 + (i > 2 ? 38 : 0)} width={w} height="6" rx="3" opacity=".28" />
      ))}
      <rect x="60" y="134" width="280" height="26" rx="13" />
    </svg>
  ),
}

function Cards() {
  return (
    <div className="mx-auto min-h-170 max-w-240">
      <p className={`${big} pb-6`}>From the team</p>
      <div className="grid gap-3 sm:grid-cols-3">
        <GrowingCard title="Why invoices go out at nine" detail="December 21" picture={pictures.nine} actions={(close) => <Button onClick={close}>Pick my hour</Button>}>
          <p>We looked at when people open their invoices. At nine in the morning it is one in seven of the whole day, more than at any other hour.</p>
          <p className="pt-3">So that is when we send them, in the time zone of the person who pays. You can still pick another hour for each customer.</p>
        </GrowingCard>
        <GrowingCard title="Three warehouses, one map" detail="December 14" align="center" picture={pictures.map}>
          <p>Lausanne, Porto and Malmö used to have a list each. Now they share one map, and an order leaves from the closest place that has everything in stock.</p>
          <p className="pt-3">The bigger the circle, the more leaves from there in a day.</p>
        </GrowingCard>
        <GrowingCard title="An inbox with one loud line" detail="December 7" align="end" picture={pictures.quiet}>
          <p>Most messages can wait. The one that can't is the only bright line in the list, and there is never more than one.</p>
          <p className="pt-3">When you have answered it, the next one takes its place.</p>
        </GrowingCard>
      </div>
    </div>
  )
}

const company = { name: "Northwind", email: "felix@northwind.example", street: "Rue du Lac 12, Lausanne" }

function Unsaved() {
  const [saved, setSaved] = useState(company)
  const [now, setNow] = useState(company)
  const wrong = now.email.includes("@") ? undefined : "Add the part after the @, like northwind.example."
  const set = (k: keyof typeof company) => ({ value: now[k], onChange: (e: { target: { value: string } }) => setNow({ ...now, [k]: e.target.value }) })
  return (
    <form noValidate aria-label="Company" onSubmit={(e) => e.preventDefault()} className={`${column} gap-6!`}>
      <p className={`${big} px-5`}>Company</p>
      <TextField label="Name" {...set("name")} />
      <TextField label="Email for invoices" type="email" error={wrong} {...set("email")} />
      <TextField label="Address" {...set("street")} />
      <UnsavedChangesBar
        changes={(Object.keys(now) as (keyof typeof company)[]).filter((k) => now[k] !== saved[k]).length}
        errors={wrong ? 1 : 0}
        onUndo={() => setNow(saved)}
        onSave={async () => {
          await wait(900)
          setSaved(now)
        }}
      />
    </form>
  )
}

function Offline() {
  const [offline, setOffline] = useState(true)
  const [waiting, setWaiting] = useState(3)
  useEffect(() => {
    if (offline || !waiting) return
    const timer = setTimeout(() => setWaiting(waiting - 1), 650)
    return () => clearTimeout(timer)
  }, [offline, waiting])
  return (
    <div className={column}>
      <OfflineNotice works="You can keep reading and writing." offline={offline || undefined} waiting={waiting} />
      <div className="flex flex-wrap gap-2">
        <Button look="quiet" onClick={() => setOffline(!offline)}>
          {offline ? "Bring the connection back" : "Lose the connection"}
        </Button>
        {offline && (
          <Button look="quiet" onClick={() => setWaiting(waiting + 1)}>
            Write a note
          </Button>
        )}
      </div>
      <ServerAway />
    </div>
  )
}

/** The pretend server answers every third time. */
function ServerAway() {
  const [away, setAway] = useState(true)
  const asked = useRef(0)
  const ask = async () => {
    await wait(900)
    if (++asked.current % 3) throw new Error("No answer")
    setAway(false)
  }
  return (
    <div>
      <OfflineNotice works="You can keep reading what is open." offline={away} onTry={ask} />
      {!away && (
        <Button look="quiet" className="mt-3" onClick={() => setAway(true)}>
          Lose the server
        </Button>
      )}
    </div>
  )
}

function Reorders() {
  const [items, setItems] = useState([
    { id: "rent", label: "Rent", detail: "$2,400, due January 1" },
    { id: "wages", label: "Wages", detail: "$18,200, due December 30" },
    { id: "lamps", label: "Lakeside Studio", detail: "$640, due January 8" },
    { id: "tax", label: "Taxes", detail: "$3,150, due January 15" },
    { id: "net", label: "Internet and phones", detail: "$180, due January 20" },
  ])
  return (
    <div className={`${column} gap-4!`}>
      <p className={big}>What to pay first</p>
      <ReorderList label="What to pay first" items={items} onReorder={(ids) => setItems(ids.map((id) => items.find((i) => i.id === id)!))} />
    </div>
  )
}

export const around: { id: string; name: string; Show: ComponentType; frame?: "wide" | "full" }[] = [
  { id: "steps", name: "Steps", Show: StepsDemo },
  { id: "user-menu", name: "User menu", Show: UserMenus },
  { id: "resizable-panels", name: "Resizable panels", Show: Panels, frame: "wide" },
  { id: "scroll-area", name: "Scroll area", Show: Scrolls },
  { id: "phone-tab-bar", name: "Phone tab bar", Show: TabBars },
  { id: "page-outline", name: "Page outline", Show: Outlines, frame: "wide" },
  { id: "announcement-bar", name: "Announcement bar", Show: Announcements, frame: "wide" },
  { id: "cookie-choice", name: "Cookie choice", Show: Cookies, frame: "wide" },
  { id: "setup-checklist", name: "Setup checklist", Show: Checklists },
  { id: "growing-card", name: "Growing card", Show: Cards, frame: "wide" },
  { id: "unsaved-changes-bar", name: "Unsaved changes bar", Show: Unsaved },
  { id: "offline-notice", name: "Offline notice", Show: Offline },
  { id: "reorder-list", name: "Reorder list", Show: Reorders },
]
