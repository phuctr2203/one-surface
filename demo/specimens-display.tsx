import { useEffect, useState, type ComponentType } from "react"
import { Button } from "../registry/one-surface/button"
import { CardStack } from "../registry/one-surface/card-stack"
import { Carousel } from "../registry/one-surface/carousel"
import { CodeBlock } from "../registry/one-surface/code-block"
import { Countdown } from "../registry/one-surface/countdown"
import { ExpandableText } from "../registry/one-surface/expandable-text"
import { ImageCompare } from "../registry/one-surface/image-compare"
import { JsonViewer } from "../registry/one-surface/json-viewer"
import { KeyCaps } from "../registry/one-surface/key-caps"
import { Avatar, Person } from "../registry/one-surface/person"
import { Picture } from "../registry/one-surface/picture"
import { Reactions } from "../registry/one-surface/reactions"
import { RollingNumber } from "../registry/one-surface/rolling-number"
import { SegmentedControl } from "../registry/one-surface/segmented-control"
import { TreeTable, type TreeRow } from "../registry/one-surface/tree-table"
import { TreeView, type TreeItem } from "../registry/one-surface/tree-view"

const column = "mx-auto flex max-w-108 flex-col gap-12"
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
const dollars = (n: number) => `$${n.toLocaleString("en-US")}`
const small = "text-[14px] leading-5 tracking-[-0.01em] text-on-ground-muted"
const title = "text-[16px] leading-6 font-medium tracking-[-0.02em]"

const crowd = [996, 998, 999, 1002, 1007, 1004, 1001, 999]

function Rolling() {
  const [tick, setTick] = useState(0)
  const [seats, setSeats] = useState("8")
  const [score, setScore] = useState(90)
  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 1800)
    return () => clearInterval(t)
  }, [])
  const price = Number(seats) * 12
  return (
    <div className={column}>
      <div>
        <p className={title}>Watching the launch now</p>
        <p className="mt-2 flex text-[96px]">
          <RollingNumber>{crowd[tick % crowd.length].toLocaleString("en-US")}</RollingNumber>
        </p>
      </div>
      <div className="flex flex-col items-start gap-4">
        <p className="flex flex-wrap items-end gap-x-2 text-[56px]">
          <RollingNumber>{dollars(price)}</RollingNumber>
          <span className={`pb-1 ${small}`}>a month, for {seats === "1" ? "1 person" : `${seats} people`}</span>
        </p>
        <SegmentedControl label="People" value={seats} onChange={setSeats} options={["1", "8", "25", "120"].map((v) => ({ value: v, label: v }))} />
      </div>
      <div className="flex flex-wrap items-end justify-between gap-4 border-t border-on-ground/12 pt-5">
        <div>
          <p className={small}>Zoë's score</p>
          <p className="mt-1 flex text-[40px]">
            <RollingNumber>{`${score} of 200`}</RollingNumber>
          </p>
        </div>
        <Button look="quiet" onClick={() => setScore((s) => (s >= 200 ? 0 : s + 10))}>
          {score >= 200 ? "Start again" : "Right answer"}
        </Button>
      </div>
    </div>
  )
}

const files: TreeItem[] = [
  {
    id: "contracts",
    label: "Contracts",
    items: [
      { id: "lease", label: "Lisbon office lease.pdf", detail: "1.8 MB" },
      {
        id: "customers",
        label: "Customers",
        items: [
          { id: "fabrikam", label: "Fabrikam Labs, renewal and price change 2027.pdf", detail: "640 KB" },
          { id: "globex", label: "Globex Logistics.pdf", detail: "512 KB" },
        ],
      },
    ],
  },
  {
    id: "reports",
    label: "Reports",
    items: [
      { id: "q3", label: "Third quarter.pdf", detail: "2.1 MB" },
      { id: "q4", label: "Fourth quarter.pdf", detail: "2.4 MB" },
    ],
  },
  {
    id: "photos",
    label: "Photos",
    detail: "On the server",
    load: () =>
      wait(900).then(() => [
        { id: "team", label: "Whole team.jpg", detail: "3.2 MB" },
        { id: "roof", label: "Roof terrace.jpg", detail: "2.8 MB" },
      ]),
  },
  { id: "prices", label: "Price list.xlsx", detail: "86 KB" },
]

let asked = 0
const archive: TreeItem = {
  id: "archive",
  label: "Archive",
  load: () =>
    wait(700).then(() => {
      asked++
      if (asked % 2) throw new Error("demo")
      return []
    }),
}

function Trees() {
  const [on, setOn] = useState("fabrikam")
  return (
    <div className="mx-auto min-h-110 max-w-108">
      <TreeView label="Files" items={[...files, archive]} value={on} onChange={setOn} />
    </div>
  )
}

const spending: TreeRow[] = [
  {
    id: "people",
    name: "People",
    parts: [
      { name: "Salaries", id: "salaries", amounts: [1284000, 1102000] },
      { name: "Health cover", id: "health", amounts: [96400, 84900] },
      { name: "Training", id: "training", amounts: [18250, 22100] },
    ],
  },
  {
    id: "office",
    name: "Offices",
    parts: [
      {
        id: "lisbon",
        name: "Lisbon",
        parts: [
          { name: "Rent", id: "l-rent", amounts: [168000, 168000] },
          { name: "Power and internet", id: "l-power", amounts: [21480, 19960] },
        ],
      },
      { name: "Geneva", id: "geneva", amounts: [142600, 98300] },
      { name: "Furniture", id: "furniture", amounts: [15140, 1150] },
    ],
  },
  {
    id: "tools",
    name: "Software",
    parts: [
      { name: "Servers", id: "servers", amounts: [74320, 58900] },
      { name: "Licenses", id: "licenses", amounts: [39980, 41200] },
    ],
  },
  { name: "Travel", id: "travel", amounts: [52730, 37410] },
]

function TreeTables() {
  return (
    <div className="mx-auto max-w-180">
      <TreeTable label="Spending in 2026" rows={spending} columns={[{ label: "This year", format: dollars }, { label: "Last year", format: dollars }]} total="All spending" defaultOpen={["office"]} />
    </div>
  )
}

const order = {
  order_id: "NW-4821",
  createdAt: "2026-12-18T09:42:00",
  paid: true,
  customer: {
    name: "Fabrikam Labs",
    vatId: "PT508441902",
    address: { street: "Rua da Prata 120", postal_code: "1100-420", city: "Lisbon", country: "Portugal" },
    people: [
      { name: "Maya Lindström", role: "Buys", email: "maya@fabrikam.example", phone: null },
      { name: "Omar Haddad", role: "Pays", email: "omar@fabrikam.example", phone: "+351 21 555 0142" },
      { name: "Zoë Martínez", role: "Receives", email: "zoe@fabrikam.example", phone: "+351 21 555 0177" },
    ],
  },
  lineItems: [
    { name: "Desk lamp", quantity: 12, unitPrice: 48, total: 576 },
    { name: "Oak shelf", quantity: 4, unitPrice: 139, total: 556 },
    { name: "Cable box", quantity: 30, unitPrice: 3.6, total: 108 },
  ],
  total: 1240,
  tags: ["rush", "export"],
  delivery_note: "Ring twice at the side door. The lift is out of order until the second week of January, so please bring two people.",
  invoiceUrl: "https://northwind.example/invoices/4821",
}

function Jsons() {
  return (
    <div className="mx-auto min-h-140 max-w-136">
      <JsonViewer label="Order NW-4821" data={order} root="order" defaultOpen={["order.customer"]} />
    </div>
  )
}

const before = `export function total(lines: Line[]) {
  let sum = 0
  for (const line of lines) {
    sum += line.price * line.quantity
  }
  return sum
}`

const after = `const LIMIT = 10

/** Ten or more of one thing cost 5% less. */
export function total(lines: Line[]) {
  let sum = 0
  for (const line of lines) {
    const rate = line.quantity >= LIMIT ? 0.95 : 1
    sum += line.price * line.quantity * rate
  }
  return Math.round(sum * 100) / 100
}`

const test = `import { expect, test } from "vitest"
import { total } from "./total"

test("ten or more cost less", () => {
  const lines = [{ price: 48, quantity: 12 }]
  expect(total(lines)).toBe(547.2)
})`

const route = `import { invoices } from "./data"
import { total } from "./total"

type Reply = { id: string; amount: number; due: string }

const DAY = 86_400_000
const DUE = 30 * DAY

export async function GET(request: Request) {
  const url = new URL(request.url)
  const id = url.searchParams.get("id")
  if (!id) return new Response("Send an invoice id.", { status: 400 })

  const invoice = await invoices.find(id)
  if (!invoice) return new Response("There is no such invoice.", { status: 404 })

  const reply: Reply = {
    id: invoice.id,
    amount: total(invoice.lines),
    due: new Date(+invoice.sent + DUE).toISOString(),
  }
  return Response.json(reply)
}

export async function DELETE(request: Request) {
  const { id } = await request.json()
  await invoices.remove(id)
  return new Response(null, { status: 204 })
}`

function Codes() {
  return (
    <div className="mx-auto flex max-w-160 flex-col gap-6">
      <CodeBlock
        files={[
          { name: "Before", code: before, lang: "tsx" },
          { name: "After", code: after, lang: "tsx", marks: "1,3,7-8" },
          { name: "total.test.ts", code: test },
        ]}
      />
      <CodeBlock numbers max={8} files={[{ name: "invoice-route.ts", code: route, marks: "4" }]} />
      <CodeBlock files={[{ name: "Terminal", code: "npm install\nnpm run dev" }]} />
    </div>
  )
}

const shortcuts = [
  ["Find an invoice", "mod+K"],
  ["Send it", "mod+Enter"],
  ["Next one", "J"],
  ["Mark as paid", "shift+P"],
  ["Every shortcut", "?"],
]

function Keys() {
  return (
    <div className={column}>
      <div>
        <p className="pb-5 text-[28px] leading-9 font-medium tracking-[-0.045em]">Try it now</p>
        <KeyCaps size="large" keys="shift+P" />
        <p className={`pt-4 ${small}`}>Hold Shift, then press P. That marks an invoice as paid.</p>
      </div>
      <ul>
        {shortcuts.map(([what, keys]) => (
          <li key={what} className="flex min-h-14 items-center justify-between gap-4 border-t border-on-ground/12 text-[16px] leading-6 tracking-[-0.015em] last:border-b">
            {what}
            <KeyCaps keys={keys} />
          </li>
        ))}
      </ul>
      <p className="text-[16px] leading-8 tracking-[-0.015em]">
        On a Mac, press <KeyCaps mac keys="mod+shift+up" /> to go to the top. Anywhere else, press <KeyCaps mac={false} keys="mod+shift+up" />.
      </p>
    </div>
  )
}

const wall = { fill: "none", stroke: "currentColor", strokeWidth: 7, strokeLinecap: "square" } as const
const thin = { fill: "none", stroke: "currentColor", strokeWidth: 2.5, strokeLinecap: "round", strokeLinejoin: "round" } as const

/** One office floor, before and after the walls came down. */
const Floor = ({ open }: { open?: boolean }) => (
  <svg viewBox="0 0 640 368" role="img" aria-label={open ? "A plan of one open room with a round table, two long desks, and a kitchen" : "A plan of a corridor with seven small rooms"} className="block w-full bg-quiet pb-16 text-on-ground">
    <path d="M44 44h552v304h-216M300 348H44V44" {...wall} />
    {open ? (
      <>
        <path d="M440 44v84M440 200v24h156" {...wall} />
        <g className="text-on-ground-muted">
          <circle cx="160" cy="134" r="38" {...thin} />
          <path d="M160 74v8M160 186v8M100 134h8M212 134h8M118 92l5 5M197 171l5 5M202 92l-5 5M123 171l-5 5" {...thin} />
          <rect x="258" y="92" width="120" height="34" rx="6" {...thin} />
          <path d="M282 78h16M338 78h16M282 140h16M338 140h16" {...thin} />
          <rect x="84" y="250" width="180" height="40" rx="6" {...thin} />
          <path d="M108 236h16M166 236h16M224 236h16M108 304h16M166 304h16M224 304h16" {...thin} />
          <path d="M468 72h100v40h-100zM492 72v40M556 144v48h16v-48z" {...thin} />
          <circle cx="532" cy="288" r="22" {...thin} />
          <path d="M532 288l12-12M532 288l-13-9M532 288v16" {...thin} />
        </g>
      </>
    ) : (
      <>
        <path d="M44 172h48M136 172h92M272 172h92M408 172h92M544 172h52M180 44v128M316 44v128M452 44v128M44 224h64M152 224h108M340 224h80M464 224h132M212 224v124M428 224v124" {...wall} />
        <g className="text-on-ground-muted">
          <path d="M92 172a44 44 0 0 1 44-44M228 172a44 44 0 0 1 44-44M364 172a44 44 0 0 1 44-44M500 172a44 44 0 0 1 44-44" {...thin} />
          <path d="M66 66h52v26H66zM202 66h52v26h-52zM338 66h52v26h-52zM474 66h52v26h-52zM84 104h16M220 104h16M356 104h16M492 104h16" {...thin} />
          <path d="M68 298h60v28H68zM88 286h18M506 298h60v28h-60zM526 286h18M236 252v52h26v-52z" {...thin} />
        </g>
      </>
    )}
  </svg>
)

const plan = [38, 42, 47, 51, 56, 60, 66, 71, 77, 82, 88, 94]
const real = [35, 44, 41, 58, 63, 52, 49, 68, 84, 97, 104, 118]

const Bars = ({ values, label }: { values: number[]; label: string }) => (
  <svg viewBox="0 0 640 232" role="img" aria-label={label} className="block w-full bg-quiet pb-16 text-on-ground">
    <path d="M44 216h552" stroke="currentColor" strokeOpacity=".25" strokeWidth="2" />
    {values.map((v, i) => (
      <rect key={i} x={46 + i * 46.4} y={216 - v * 1.45} width="34" height={v * 1.45} rx="4" fill="currentColor" />
    ))}
  </svg>
)

function Compares() {
  return (
    <div className="mx-auto flex max-w-160 flex-col gap-10">
      <div>
        <p className={title}>The Lisbon office</p>
        <p className={`pt-1 pb-4 ${small}`}>Seven rooms became one, with 12 more desks.</p>
        <ImageCompare label="The Lisbon office" before={<Floor />} after={<Floor open />} start={42} />
      </div>
      <div>
        <p className={`pb-4 ${title}`}>New customers in 2026</p>
        <ImageCompare label="New customers in 2026" names={["Planned", "Real"]} before={<Bars values={plan} label="Planned: from 38 in January to 94 in December" />} after={<Bars values={real} label="Real: from 35 in January to 118 in December" />} />
      </div>
    </div>
  )
}

const drawing = (view: string, inside: string) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}">${inside}</svg>`)}`
const lake = drawing(
  "0 0 600 400",
  `<path fill="rgb(243 196 164)" d="M0 0h600v400H0z"/><circle cx="412" cy="150" r="44" fill="rgb(253 238 210)"/><path fill="rgb(196 132 122)" d="M0 214l92-70 58 42 96-104 88 92 60-38 86 74 120-56v106H0z"/><path fill="rgb(253 238 210)" d="M246 82l37 39-17 8-18-14-24 24-14-18z"/><path fill="rgb(126 84 104)" d="M0 236q120-44 236-10t364-18v52H0z"/><path fill="rgb(92 74 108)" d="M0 256h600v144H0z"/><g fill="rgb(253 238 210)"><rect x="356" y="272" width="112" height="6" rx="3"/><rect x="372" y="294" width="80" height="6" rx="3"/><rect x="386" y="316" width="52" height="6" rx="3"/><path d="M176 290l34-78v78zM216 290v-62l28 62z"/></g><path fill="rgb(48 38 62)" d="M160 298h100q-10 20-24 20h-54q-14 0-22-20zM0 400v-34q60-30 128-10t140 44z"/>`,
)
/** The same in a handful of squares, as your server would send it along. */
const tinyLake = drawing("0 0 12 8", `<path fill="rgb(243 196 164)" d="M0 0h12v8H0z"/><path fill="rgb(253 238 210)" d="M8 2h1v2H8z"/><path fill="rgb(196 132 122)" d="M0 4h3V3h1V2h2v1h1v1h5v1H0z"/><path fill="rgb(92 74 108)" d="M0 5h12v3H0z"/><path fill="rgb(168 144 158)" d="M4 4h1v2H4zM8 5h1v1H8z"/><path fill="rgb(48 38 62)" d="M3 6h2v1H3zM0 7h4v1H0z"/>`)
const zoe = drawing("0 0 80 80", `<path fill="rgb(168 186 190)" d="M0 0h80v80H0z"/><circle cx="40" cy="33" r="15" fill="rgb(122 84 64)"/><path fill="rgb(150 74 60)" d="M10 80a30 26 0 0 1 60 0z"/>`)

function Photos() {
  const [round, setRound] = useState(0)
  const [sent, setSent] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setSent(true), 1800)
    return () => clearTimeout(timer)
  }, [round])
  const src = sent ? lake : undefined
  return (
    <div className="mx-auto flex max-w-160 flex-col gap-8">
      <div>
        <Picture key={round} src={src} small={tinyLake} ratio={3 / 2} alt="A sailing boat on a lake at sunrise, with mountains behind it" />
        <div className="flex flex-wrap items-center justify-between gap-4 pt-4">
          <Person key={round} name="Zoë Martínez" photo={sent ? zoe : undefined} detail="Took it on Tuesday at seven" />
          <Button
            look="quiet"
            onClick={() => {
              setRound(round + 1)
              setSent(false)
            }}
          >
            Load them again
          </Button>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Picture key={round} src={src} ratio={1} alt="The same lake, cut to a square" />
          <p className={`pt-3 ${small}`}>Without a small version</p>
        </div>
        <div>
          <Picture src="/missing.png" ratio={1} alt="Two people on a pier, looking at the boat" />
          <p className={`pt-3 ${small}`}>This one never comes</p>
        </div>
      </div>
    </div>
  )
}

const places = [
  { name: "Lisbon", facts: "42 people, open since 2019", d: "M30 176h260M58 176v-58h44v58M102 176V84h52v92M154 176v-70h46v70M200 176v-46h56v46M74 134h12M74 152h12M118 102h20M118 122h20M118 142h20M168 124h18M168 142h18M216 148h24M128 84V62M238 62a18 18 0 1 0 0-.1" },
  { name: "Geneva", facts: "28 people, open since 2021", d: "M30 176h260M46 190h70M140 190h108M152 176V42M152 42c6-8 16-4 22 8 14 28 22 72 24 126M166 62c8 28 12 62 13 96M30 150l40-34 34 26 24-18M206 138l34-30 50 42" },
  { name: "Porto", facts: "19 people, open since 2023", d: "M30 88h260M46 176c0-50 50-84 114-84s114 34 114 84M30 176h260M86 88v24M122 88v9M160 88v4M198 88v9M234 88v24M60 88v44M260 88v44M46 190h60M200 190h80M66 64h30v24M224 52h26v36M224 52l13-16 13 16" },
  { name: "Zermatt", facts: "4 people, winters only", d: "M30 176h260M50 176l72-104 12 10 22-46 34 64 14-10 66 86M112 86l16 14 12-10 14 16 16-14M60 60h.1M84 44h.1M232 54h.1M262 74h.1M210 34h.1" },
  { name: "Bergen", facts: "11 people, open since March", d: "M30 176h260M48 176V96l17-18 17 18v80M82 176V104h34v72M116 176V90l18-20 18 20v86M152 176v-66h32v66M184 176V94l17-18 17 18v82M218 176v-62h38v62M60 112h10M60 132h10M94 122h10M128 108h12M128 130h12M162 128h12M196 112h10M196 134h10M230 132h14M40 190h50M120 190h90" },
]

function Offices() {
  return (
    <div className="mx-auto max-w-140">
      <Carousel
        label="Offices"
        start={1}
        items={places.map((p) => ({
          name: p.name,
          content: (
            <div className="flex h-full flex-col rounded-surface bg-quiet px-6.5 pt-6 pb-4">
              <p className="text-[28px] leading-9 font-medium tracking-[-0.045em]">{p.name}</p>
              <p className={small}>{p.facts}</p>
              <svg viewBox="0 0 320 210" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="mt-auto block w-full pt-4" aria-hidden="true">
                <path d={p.d} />
              </svg>
            </div>
          ),
        }))}
      />
    </div>
  )
}

const mail = [
  { id: "m1", from: "Maya Lindström", when: "9:42", text: "The lamps arrived a day early, and all twelve work. Thank you for calling ahead." },
  { id: "m2", from: "Someone new", when: "9:40", text: "Earn 4,000 a week from home. Reply with your card number to start today." },
  { id: "m3", from: "Omar Haddad", when: "Yesterday", text: "One shelf has a scratch on the left side. Can you send another, or take 20 off the price?" },
  { id: "m4", from: "Zoë Martínez", when: "Yesterday", text: "Is the oak lighter than in the picture?" },
  { id: "m5", from: "Pedro Alves", when: "Monday", text: "We moved to Rua da Prata 120. Please send the invoices there from now on." },
]

function Piles() {
  const [shown, setShown] = useState<string[]>([])
  const [hidden, setHidden] = useState<string[]>([])
  return (
    <div className="mx-auto max-w-104">
      <CardStack
        label="Reviews to check"
        items={mail}
        id={(m) => m.id}
        show={(m) => (
          <>
            <p className="flex items-baseline justify-between gap-4">
              <span className="truncate text-[16px] leading-6 font-medium tracking-[-0.02em]">{m.from}</span>
              <span className="shrink-0 text-[14px] leading-5 tracking-[-0.01em] text-ink-muted">{m.when}</span>
            </p>
            <p className="pt-3 text-[24px] leading-8 font-medium tracking-[-0.04em] text-pretty">{m.text}</p>
          </>
        )}
        left={{ label: "Hide", tone: "danger", onSend: (m) => setHidden([...hidden, m.id]) }}
        right={{ label: "Show", tone: "done", onSend: (m) => setShown([...shown, m.id]) }}
        onBack={(m) => {
          setShown(shown.filter((x) => x !== m.id))
          setHidden(hidden.filter((x) => x !== m.id))
        }}
        done={`All checked. ${shown.length} on your page, ${hidden.length} hidden.`}
      />
    </div>
  )
}

const HOUR = 3_600_000

function Countdowns() {
  const [from] = useState(() => Date.now())
  const [again, setAgain] = useState(() => Date.now() + 8000)
  return (
    <div className="mx-auto flex max-w-108 flex-col gap-3">
      <Countdown size={64} label="Team lunch" to={from + 73 * HOUR}>
        <Button>See the menu</Button>
      </Countdown>
      <Countdown size={64} label="Train to Geneva" to={from + 4.2 * HOUR + 30_000}>
        <Button>Show ticket</Button>
      </Countdown>
      <Countdown size={96} label="Price check" to={from + 59_000}>
        <Button>Start</Button>
      </Countdown>
      <Countdown key={again} size={96} label="Board call" to={again}>
        <Button onClick={() => setAgain(Date.now() + 8000)}>Join</Button>
      </Countdown>
    </div>
  )
}

const notes: { from: string; text: string; given: Record<string, string[]>; mine: string[] }[] = [
  { from: "Maya Lindström", text: "The Lisbon lease is signed. We can move the desks on January 11.", given: { agree: ["Omar Haddad", "Zoë Martínez"], love: ["Pedro Alves"], bravo: ["Omar Haddad", "Pedro Alves", "Zoë Martínez", "Ines Costa"] }, mine: ["agree"] },
  { from: "Omar Haddad", text: "Who can take the new shelves to the third floor on Monday?", given: {}, mine: [] },
]

function Answers() {
  return (
    <ul className="mx-auto flex min-h-110 max-w-108 flex-col gap-10">
      {notes.map((n) => (
        <li key={n.from} className="flex gap-3">
          <Avatar name={n.from} />
          <div className="min-w-0 flex-1">
            <p className={title}>{n.from}</p>
            <p className="pt-0.5 pb-3 text-[16px] leading-6 tracking-[-0.015em] text-pretty">{n.text}</p>
            <Reactions given={n.given} defaultMine={n.mine} />
          </div>
        </li>
      ))}
    </ul>
  )
}

const story =
  "We started in a kitchen in Lisbon with one lamp and a borrowed drill. Felix drew the first shelf on the back of a train ticket, and Maya sold it before it was built. The second one took a week, because the wood was wet and nobody had told us to wait.\n\nTwelve years later we make lamps, shelves, and boxes for cables. Every piece is still made by one person from start to end, and that person signs the underside. If something breaks, you can call them. Most people never do, but a few call to say hello."

const review = "Twelve desks, forty lamps, and not one scratch. They came at seven, moved everything through a window because the lift was broken, and were gone before the first person sat down. I have moved four offices in my life and this is the only one I would do again. Ask for Omar."

function Texts() {
  return (
    <div className={column}>
      <div>
        <p className="pb-4 text-[28px] leading-9 font-medium tracking-[-0.045em]">About Northwind</p>
        <ExpandableText lines={5}>{story}</ExpandableText>
      </div>
      <div className="border-t border-on-ground/12 pt-8">
        <ExpandableText lines={3} className="text-[24px] leading-8 font-medium tracking-[-0.04em]">
          {review}
        </ExpandableText>
        <p className={`pt-4 ${small}`}>Zoë Martínez, Contoso</p>
      </div>
    </div>
  )
}

export const display: { id: string; name: string; Show: ComponentType; frame?: "wide" | "full" }[] = [
  { id: "rolling-number", name: "Rolling number", Show: Rolling },
  { id: "tree-view", name: "Tree view", Show: Trees },
  { id: "tree-table", name: "Tree table", Show: TreeTables, frame: "wide" },
  { id: "json-viewer", name: "JSON viewer", Show: Jsons },
  { id: "code-block", name: "Code block", Show: Codes },
  { id: "key-caps", name: "Key caps", Show: Keys },
  { id: "image-compare", name: "Image compare", Show: Compares },
  { id: "picture", name: "Picture", Show: Photos },
  { id: "carousel", name: "Carousel", Show: Offices },
  { id: "card-stack", name: "Card stack", Show: Piles },
  { id: "countdown", name: "Countdown", Show: Countdowns },
  { id: "reactions", name: "Reactions", Show: Answers },
  { id: "expandable-text", name: "Expandable text", Show: Texts },
]
