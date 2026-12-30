import { useState, type ComponentType, type ReactNode } from "react"
import { ActionMenu } from "../registry/one-surface/action-menu"
import { AppFrame } from "../registry/one-surface/app-frame"
import { Breadcrumbs } from "../registry/one-surface/breadcrumbs"
import { Button } from "../registry/one-surface/button"
import { CommandSearch, type Command } from "../registry/one-surface/command-search"
import { DataList, DataRow } from "../registry/one-surface/data-row"
import { HeadlineNumber } from "../registry/one-surface/headline-number"
import { Navigate } from "../registry/one-surface/link"
import type { NavGroup } from "../registry/one-surface/nav-list"
import { Pagination } from "../registry/one-surface/pagination"
import { Person } from "../registry/one-surface/person"
import { SegmentedControl } from "../registry/one-surface/segmented-control"
import { Sidebar } from "../registry/one-surface/sidebar"
import { Tabs } from "../registry/one-surface/tabs"
import { TextField } from "../registry/one-surface/text-field"
import { TopBar } from "../registry/one-surface/top-bar"

const column = "mx-auto flex max-w-108 flex-col gap-12"
const note = "text-[14px] leading-5 tracking-[-0.01em] text-on-ground-muted"

const icon = (d: string) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
)
const home = icon("M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z")
const page = icon("M7 3h7l5 5v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM10 13h5M10 17h5")
const people = icon("M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14.2a6.5 6.5 0 0 1 3.5 5.8")
const chart = icon("M5 20v-7M12 20V4M19 20v-10")
const gear = icon("M4 7h9M19 7h1M4 17h1M11 17h9M16 9.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM8 19.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z")

function TabSet() {
  return (
    <div className={`${column} gap-16!`}>
      <Tabs
        label="Customer"
        tabs={[
          {
            value: "invoices",
            label: "Invoices",
            count: 12,
            content: (
              <DataList label="Invoices">
                <DataRow title="Invoice 4821" detail="Due Dec 29" value="$1,240" />
                <DataRow title="Invoice 4790" detail="Paid Nov 30" value="$1,240" />
              </DataList>
            ),
          },
          { value: "notes", label: "Notes", count: 2, content: <TextField label="New note" hint="Type something, switch tabs, and come back." /> },
          { value: "details", label: "Details", content: <Person name="Felix Tran" detail="Pays by card, since 2023" /> },
          { value: "activity", label: "Activity", content: <p className="text-[16px] leading-6 tracking-[-0.015em]">Nothing happened this week.</p> },
        ]}
      />
      <Tabs
        label="Files"
        defaultValue="b"
        tabs={[
          { value: "a", label: "All", content: <p className={note}>Every file.</p> },
          { value: "b", label: "Mine", content: <p className={note}>Only yours.</p> },
        ]}
      />
    </div>
  )
}

function Segments() {
  return (
    <div className={column}>
      <div className="flex flex-col items-start gap-6">
        <SegmentedControl
          label="Period"
          defaultValue="week"
          options={[
            { value: "day", label: "Day" },
            { value: "week", label: "Week" },
            { value: "month", label: "Month" },
            { value: "year", label: "Year" },
          ]}
        />
        <SegmentedControl
          label="View"
          options={[
            { value: "list", label: "List" },
            { value: "calendar", label: "Calendar" },
          ]}
        />
      </div>
      <SegmentedControl
        block
        label="Billing"
        options={[
          { value: "month", label: "Monthly" },
          { value: "year", label: "Yearly, 20% off" },
        ]}
      />
    </div>
  )
}

const path = [
  { label: "Home", href: "/" },
  { label: "Customers", href: "/customers" },
  { label: "Northwind Traders", href: "/customers/northwind" },
  { label: "Contracts", href: "/customers/northwind/contracts" },
  { label: "2026", href: "/customers/northwind/contracts/2026" },
  { label: "Renewal", href: "/customers/northwind/contracts/2026/renewal" },
]

function Trails() {
  const [went, setWent] = useState("Press a page to go there")
  return (
    <Navigate value={(to) => setWent(`Went to ${to}`)}>
      <div className="flex flex-col gap-6">
        <Breadcrumbs path={path.slice(0, 3)} />
        <Breadcrumbs path={path} />
        <Breadcrumbs path={[...path.slice(0, 2), { label: "Wilhelmina Castellanos-Oyelaran and Partners International", href: "/x" }]} />
        <p className={`${note} wrap-anywhere`}>{went}</p>
      </div>
    </Navigate>
  )
}

function Pages() {
  const [a, setA] = useState(4)
  const [b, setB] = useState(118)
  const [c, setC] = useState(1)
  return (
    <div className={`${column} items-start`}>
      <Pagination label="Invoices" page={a} pages={12} onPage={setA} />
      <Pagination label="Orders" page={b} pages={240} onPage={setB} />
      <Pagination label="Notes" page={c} pages={2} onPage={setC} />
    </div>
  )
}

const commandsFor = (say: (s: string) => void): Command[] =>
  [
    { id: "invoices", label: "Invoices", group: "Pages", icon: page, detail: "3 waiting" },
    { id: "customers", label: "Customers", group: "Pages", icon: people },
    { id: "reports", label: "Reports", group: "Pages", icon: chart },
    { id: "new", label: "Write an invoice", group: "Actions", icon: page },
    { id: "invite", label: "Invite someone", group: "Actions", icon: people },
    { id: "theme", label: "Switch to light", group: "Actions", icon: gear },
    { id: "northwind", label: "Northwind Traders", group: "Customers", detail: "Zurich" },
    { id: "thuy", label: "Thúy Đặng", group: "Customers", detail: "Hanoi" },
    { id: "wil", label: "Wilhelmina Castellanos-Oyelaran and Partners International Holdings", group: "Customers", detail: "Lisbon" },
  ].map((c) => ({ ...c, onSelect: () => say(`Chose ${c.label}`) }))

function Commands() {
  const [said, setSaid] = useState("Press the field, or Ctrl K")
  const commands = commandsFor(setSaid)
  return (
    <div className={column}>
      <div className="flex justify-center">
        <CommandSearch align="center" commands={commands} />
      </div>
      <div className="flex items-center justify-between">
        <p className={`${note} min-w-0`}>{said}</p>
        <CommandSearch icon align="end" label="Search this page" commands={commands} />
      </div>
    </div>
  )
}

const nav: NavGroup[] = [
  {
    items: [
      { label: "Home", href: "/", icon: home },
      { label: "Invoices", href: "/invoices", icon: page, count: 3 },
      { label: "Customers", href: "/customers", icon: people },
      { label: "Reports", icon: chart, items: [{ label: "Revenue", href: "/reports/revenue" }, { label: "Late payments", href: "/reports/late", count: 14 }] },
    ],
  },
  { label: "Workspace", items: [{ label: "Settings", href: "/settings", icon: gear }] },
]

/** A long menu, with groups that open and close. */
const long: NavGroup[] = [
  { items: [{ label: "Start here", href: "/help" }] },
  { label: "Guides", folds: true, items: [{ label: "Invoices", items: [{ label: "Send one", href: "/help/send" }, { label: "Take one back", href: "/help/back" }] }, { label: "Payments", href: "/help/payments" }] },
  { label: "For developers", folds: true, items: [{ label: "Keys", href: "/help/keys" }, { label: "Webhooks", href: "/help/webhooks" }] },
]

function Frame({ children }: { children: (at: string) => ReactNode }) {
  const [at, setAt] = useState("/invoices")
  return <Navigate value={setAt}>{children(at)}</Navigate>
}

const side = (at: string) => (
  <Sidebar
    nav={nav}
    current={at}
    top={<ActionMenu quiet label="Northwind" actions={[{ label: "Fabrikam Labs", onSelect: () => {} }, { label: "New workspace", onSelect: () => {} }]} />}
    bottom={<Person name="Felix Tran" detail="Owner" />}
  />
)

function Sidebars() {
  return (
    <Frame>
      {(at) => (
        <div className="flex min-h-150">
          {side(at)}
          <div className="max-sm:hidden">
            <Sidebar nav={long} current={at} />
          </div>
          <p className={`${note} p-6 max-lg:hidden`}>Showing {at}</p>
        </div>
      )}
    </Frame>
  )
}

function AppFrames() {
  return (
    <Frame>
      {(at) => (
        <AppFrame
          className="min-h-180!"
          sidebar={side(at)}
          bar={
            <TopBar
              nav={nav}
              current={at}
              actions={
                <>
                  <CommandSearch icon align="end" commands={commandsFor(() => {})} />
                  <Button look="bright">New invoice</Button>
                </>
              }
            >
              <Breadcrumbs path={[{ label: "Northwind", href: "/" }, { label: "Page", href: at }]} />
            </TopBar>
          }
        >
          <HeadlineNumber label={at} value="$45,306" change="3 invoices are waiting" />
        </AppFrame>
      )}
    </Frame>
  )
}

const site: NavGroup[] = [{ items: [{ label: "Product", href: "/product" }, { label: "Pricing", href: "/pricing" }, { label: "Customers", href: "/stories" }, { label: "Help", href: "/help" }] }]

function TopBars() {
  const [at, setAt] = useState("/pricing")
  return (
    <Navigate value={setAt}>
      <TopBar
        brand="Northwind"
        links
        nav={site}
        current={at}
        actions={
          <>
            <Button look="quiet" className="max-sm:hidden">
              Sign in
            </Button>
            <Button look="bright">Try it</Button>
          </>
        }
      />
      <div className="h-24" />
    </Navigate>
  )
}

export const navigation: { id: string; name: string; Show: ComponentType }[] = [
  { id: "tabs", name: "Tabs", Show: TabSet },
  { id: "segmented-control", name: "Segmented control", Show: Segments },
  { id: "breadcrumbs", name: "Breadcrumbs", Show: Trails },
  { id: "pagination", name: "Pagination", Show: Pages },
  { id: "command-search", name: "Command search", Show: Commands },
  { id: "sidebar", name: "Sidebar", Show: Sidebars },
  { id: "top-bar", name: "Top bar", Show: TopBars },
  { id: "app-frame", name: "App frame", Show: AppFrames },
]
