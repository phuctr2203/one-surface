import type { ComponentType } from "react"
import { ActivityHeatmap } from "../registry/one-surface/activity-heatmap"
import { addDays, dayFormat, readDay } from "../registry/one-surface/calendar"
import { DataList, DataRow } from "../registry/one-surface/data-row"
import { Gauge } from "../registry/one-surface/gauge"
import { RidgeChart } from "../registry/one-surface/ridge-chart"
import { ShareBar } from "../registry/one-surface/share-bar"
import { SlopeChart } from "../registry/one-surface/slope-chart"
import { Sparkline } from "../registry/one-surface/sparkline"
import { SquareChart } from "../registry/one-surface/square-chart"
import { StackedArea } from "../registry/one-surface/stacked-area"
import { StreamChart } from "../registry/one-surface/stream-chart"
import { Treemap } from "../registry/one-surface/treemap"
import { UsageMeter } from "../registry/one-surface/usage-meter"
import { ZoomChart } from "../registry/one-surface/zoom-chart"

const column = "mx-auto flex max-w-108 flex-col gap-16"
const dollars = (n: number) => `$${n.toLocaleString("en-US")}`
const noise = (seed: number, i: number) => Math.abs(Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453) % 1

const dayName = (day: string) => dayFormat("en-US", { month: "short", day: "numeric" }).format(readDay(day))
const lastDay = "2026-12-24"
const year = Array.from({ length: 371 }, (_, i) => addDays(lastDay, i - 370)).flatMap((day, i) => {
  const weekday = readDay(day).getUTCDay()
  const rest = weekday === 0 || weekday === 6
  const away = i > 200 && i < 214
  const season = 0.55 + 0.45 * Math.sin(i / 34 - 1.2) + i / 900
  const push = i > 300 && i < 322
  if (away || (rest && !push && noise(3, i) > 0.12) || (!push && noise(7, i) < 0.08)) return []
  return [{ day, value: Math.max(1, Math.round((2 + noise(1, i) * 13) * season * (rest ? 0.5 : 1))) }]
})

function Activity() {
  return (
    <div className="flex flex-col gap-16">
      <ActivityHeatmap label="Invoices sent" days={year} />
      <div className="max-w-108">
        <ActivityHeatmap label="Backups, new project" days={[{ day: lastDay, value: 1 }]} note="The first one ran today" />
      </div>
    </div>
  )
}

const fortnight = (seed: number, base: number, sway: number, rise = 0) => Array.from({ length: 14 }, (_, i) => ({ label: `Dec ${11 + i}`, value: Math.round(base + rise * i + (noise(seed, i) - 0.5) * sway) }))
const sites = [
  { name: "northwind.example", detail: "Main shop", points: fortnight(2, 11200, 2600, 190) },
  { name: "Partner portal", detail: "Orders from resellers", points: fortnight(5, 4100, 1500, -120) },
  { name: "Trade show page", detail: "Open since Dec 11", points: fortnight(9, 300, 420, 46) },
]

function Sparks() {
  return (
    <div className={column}>
      <div className="text-[28px] leading-10.5 font-medium tracking-[-0.045em] text-pretty">
        Northwind took <Sparkline label="Paid per day, last 14 days" points={fortnight(4, 7300, 2400, 160)} format={dollars} note="today" /> and packed <Sparkline shape="bars" label="Orders packed per day" points={fortnight(3, 160, 110, 6)} note="orders" /> before lunch.
      </div>
      <DataList label="Visits">
        {sites.map((s) => (
          <DataRow key={s.name} title={s.name} detail={s.detail} value={<Sparkline end label={`Visits to ${s.name}`} points={s.points} />} />
        ))}
      </DataList>
      <div className="flex flex-col items-start gap-5 text-[16px] leading-6 tracking-[-0.02em]">
        <Sparkline shape="bars" label="Emails sent per day" points={fortnight(6, 420, 520)} note="emails today" />
        <Sparkline label="One day so far" points={[{ label: "Dec 24", value: 12 }]} note="signups" />
        <Sparkline label="Refunds" points={[]} />
      </div>
    </div>
  )
}

function Gauges() {
  const gb = (n: number) => `${n.toLocaleString("en-US")} GB`
  return (
    <div className="mx-auto grid max-w-150 gap-x-10 gap-y-14 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
      <Gauge label="Storage" value={412} limit={600} format={gb} note="Lasts until about March 9" />
      <Gauge label="Emails this month" value={4870} limit={5000} note="Full on December 26 at this pace" tone="bad" />
      <Gauge label="Orders to pack" value={612} limit={500} note="Two more people start at noon" />
      <Gauge label="Seats" value={0} limit={25} note="Invite someone to fill the first" />
    </div>
  )
}

const gigabytes = (n: number) => `${n.toLocaleString("en-US")} GB`

function Usage() {
  return (
    <div className={column}>
      <UsageMeter
        label="Team storage"
        limit={200}
        format={gigabytes}
        note="Full around February 12 at this pace"
        parts={[
          { name: "Photos", value: 84, parts: [{ name: "Product shoots", value: 46 }, { name: "Trade fairs", value: 27 }, { name: "Team", value: 11 }] },
          { name: "Backups", value: 46, parts: [{ name: "Shop", value: 31 }, { name: "Website", value: 15 }], detail: "Backups older than 30 days are removed by themselves." },
          { name: "Mail", value: 25, parts: [{ name: "Files people sent", value: 19 }, { name: "Messages", value: 6 }] },
          { name: "Deleted files", value: 6, detail: "Kept until January 3, then gone. Empty the bin to get the space back now." },
        ]}
      />
      <UsageMeter
        label="Emails this month"
        limit={5000}
        note="New ones wait until January 1"
        tone="bad"
        parts={[
          { name: "Invoices", value: 3180 },
          { name: "Reminders", value: 2040 },
        ]}
      />
    </div>
  )
}

function Shares() {
  return (
    <div className={column}>
      <ShareBar
        label="How people found Northwind"
        note="Most come from search"
        format={(n) => `${n.toLocaleString("en-US")} people`}
        parts={[
          { name: "Search", value: 5880 },
          { name: "Friends", value: 3120 },
          { name: "Email", value: 1680 },
          { name: "Trade fairs", value: 840 },
          { name: "Print", value: 360 },
          { name: "Other", value: 120 },
        ]}
      />
      <ShareBar
        ordered
        label="How long replies take"
        headline="71%"
        note="Answered within the hour, up from 64%"
        tone="good"
        format={(n) => `${n} messages`}
        parts={[
          { name: "In minutes", value: 164 },
          { name: "In an hour", value: 120 },
          { name: "Same day", value: 84 },
          { name: "Later", value: 32 },
        ]}
      />
      <ShareBar label="Payments by card" parts={[{ name: "Visa", value: 12 }]} format={(n) => `${n} payments`} />
    </div>
  )
}

const shortDollars = (n: number) => (n >= 1000 ? `$${n / 1000}K` : `$${n}`)
const sales = Array.from({ length: 358 }, (_, i) => {
  const day = addDays("2026-01-01", i)
  const weekday = readDay(day).getUTCDay()
  const climb = 4200 + i * 13 + Math.sin(i / 29) * 900
  const fair = 5200 * Math.exp(-(((i - 128) / 5) ** 2)) + 7400 * Math.exp(-(((i - 330) / 7) ** 2))
  return { label: dayName(day), value: Math.round(climb * (weekday === 0 ? 0.55 : weekday === 6 ? 0.75 : 1) + fair + noise(8, i) * 1300) }
})

function Zooming() {
  return <ZoomChart label="Paid by day, 2026" points={sales} format={(n) => dollars(Math.round(n))} tick={shortDollars} />
}

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

function Stacks() {
  return (
    <div className={column}>
      <StackedArea
        label="Orders by where they came from"
        labels={months}
        headline="11,782"
        note="This year, 2,140 more than last year"
        tone="good"
        parts={[
          { name: "Shop", values: [420, 432, 410, 445, 460, 438, 452, 470, 466, 480, 512, 540] },
          { name: "Partners", values: [180, 204, 260, 248, 190, 172, 210, 268, 310, 290, 240, 228] },
          { name: "Phone", values: [210, 200, 196, 170, 164, 150, 141, 128, 120, 112, 104, 96] },
          { name: "Fairs", values: [40, 60, 220, 310, 90, 50, 44, 70, 260, 340, 120, 62] },
        ]}
      />
      <StackedArea label="Hours worked" labels={["Dec 24"]} parts={[{ name: "Felix", values: [6] }, { name: "Maya", values: [4] }]} format={(n) => `${n} h`} />
    </div>
  )
}

function Slopes() {
  return (
    <div className={column}>
      <SlopeChart
        label="Sales by country"
        names={["2025", "2026"]}
        format={dollars}
        highlight="Vietnam"
        rows={[
          { name: "Switzerland", before: 78200, after: 82400 },
          { name: "Vietnam", before: 31900, after: 61250 },
          { name: "Germany", before: 52300, after: 48900 },
          { name: "France", before: 41100, after: 43700 },
          { name: "Italy", before: 38600, after: 29400 },
          { name: "Austria", before: 27800, after: 28100 },
          { name: "Japan", before: 26400, after: 9800 },
          { name: "Portugal", before: 11200, after: 21900 },
        ]}
      />
      <SlopeChart label="Reply time" names={["November", "December"]} format={(n) => `${n} min`} rows={[{ name: "Support", before: 14, after: 9 }]} />
    </div>
  )
}

const hours = Array.from({ length: 17 }, (_, i) => `${i + 7}:00`)
const bump = (h: number, at: number, size: number, wide: number) => size * Math.exp(-(((h - at) / wide) ** 2))
const week = [
  { name: "Monday", lunch: 26, evening: 18, late: 18 },
  { name: "Tuesday", lunch: 30, evening: 22, late: 18.4 },
  { name: "Wednesday", lunch: 34, evening: 30, late: 18.8 },
  { name: "Thursday", lunch: 32, evening: 44, late: 19 },
  { name: "Friday", lunch: 38, evening: 71, late: 19.4 },
  { name: "Saturday", lunch: 58, evening: 63, late: 20 },
  { name: "Sunday", lunch: 49, evening: 20, late: 18 },
].map((d) => ({ name: d.name, values: hours.map((_, i) => Math.round(bump(i + 7, 12.1 + noise(d.evening, 2) * 0.7, d.lunch, 1.7) + bump(i + 7, d.late, d.evening, 2) + noise(d.lunch, i) * 3)) }))

function Ridges() {
  return (
    <div className={column}>
      <RidgeChart label="Guests in the café" labels={hours} groups={week} />
    </div>
  )
}

function Streams() {
  return (
    <StreamChart
      label="What people ask support about"
      labels={months}
      format={(n) => `${n.toLocaleString("en-US")} messages`}
      parts={[
        { name: "Returns", values: [320, 280, 190, 150, 160, 170, 180, 170, 160, 190, 260, 340] },
        { name: "Delivery", values: [410, 360, 330, 300, 280, 260, 250, 290, 340, 420, 560, 690] },
        { name: "Invoices", values: [210, 230, 300, 340, 280, 240, 220, 230, 270, 260, 240, 230] },
        { name: "Sign in", values: [90, 95, 110, 260, 390, 300, 180, 120, 100, 90, 85, 80] },
        { name: "Prices", values: [120, 110, 100, 95, 100, 130, 210, 260, 230, 170, 130, 110] },
        { name: "Other", values: [40, 44, 38, 42, 40, 36, 38, 41, 44, 40, 42, 45] },
      ]}
    />
  )
}

function Squares() {
  return (
    <div className="mx-auto flex max-w-150 flex-col gap-16">
      <SquareChart
        label="When invoices are paid"
        of="customers"
        highlight="pay late"
        parts={[
          { name: "pay the same day", value: 1840 },
          { name: "pay on time", value: 3090 },
          { name: "pay late", value: 1070 },
          { name: "never pay", value: 40 },
        ]}
      />
      <SquareChart
        people
        label="Who opens the newsletter"
        of="readers"
        parts={[
          { name: "read it on a phone", value: 61 },
          { name: "read it on a computer", value: 14 },
          { name: "don't open it", value: 25 },
        ]}
      />
    </div>
  )
}

const drive = [
  {
    name: "Photos",
    value: 84,
    parts: [
      { name: "Product shoots", value: 46, parts: [{ name: "Winter 2026", value: 19 }, { name: "Autumn 2026", value: 14 }, { name: "Summer 2026", value: 8 }, { name: "Older", value: 5 }] },
      { name: "Trade fairs", value: 21 },
      { name: "Team", value: 11 },
      { name: "Logos", value: 4 },
      { name: "Scans", value: 2 },
    ],
  },
  { name: "Backups", value: 46, parts: [{ name: "Shop", value: 27 }, { name: "Website", value: 13 }, { name: "Accounts", value: 6 }] },
  { name: "Mail", value: 25, parts: [{ name: "Sent files", value: 16 }, { name: "Messages", value: 6 }, { name: "Drafts", value: 3 }] },
  { name: "Films", value: 19, parts: [{ name: "Launch film", value: 12 }, { name: "How to", value: 7 }] },
  { name: "Designs", value: 13 },
  { name: "Invoices", value: 7 },
  { name: "Contracts", value: 3 },
  { name: "Notes", value: 2 },
  { name: "Exports", value: 1 },
]

function Maps() {
  return (
    <div className="flex flex-col gap-16">
      <Treemap label="Team drive" parts={drive} format={gigabytes} />
    </div>
  )
}

export const charts: { id: string; name: string; Show: ComponentType; frame?: "wide" | "full" }[] = [
  { id: "activity-heatmap", name: "Activity heatmap", Show: Activity, frame: "wide" },
  { id: "sparkline", name: "Sparkline", Show: Sparks },
  { id: "gauge", name: "Gauge", Show: Gauges },
  { id: "usage-meter", name: "Usage meter", Show: Usage },
  { id: "share-bar", name: "Share bar", Show: Shares },
  { id: "zoom-chart", name: "Zoom chart", Show: Zooming, frame: "wide" },
  { id: "stacked-area", name: "Stacked area", Show: Stacks },
  { id: "slope-chart", name: "Slope chart", Show: Slopes },
  { id: "ridge-chart", name: "Ridge chart", Show: Ridges },
  { id: "stream-chart", name: "Stream chart", Show: Streams, frame: "wide" },
  { id: "square-chart", name: "Square chart", Show: Squares },
  { id: "treemap", name: "Treemap", Show: Maps, frame: "wide" },
]
