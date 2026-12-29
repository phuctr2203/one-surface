import { useEffect, useRef, useState, type ComponentType } from "react"
import { Button } from "../registry/one-surface/button"
import { IconMorph } from "../registry/one-surface/icon-morph"
import { RollingWords } from "../registry/one-surface/rolling-words"
import { ShimmerText } from "../registry/one-surface/shimmer-text"
import { TextMorph } from "../registry/one-surface/text-morph"
import { TextReveal } from "../registry/one-surface/text-reveal"
import { TitleOnScroll } from "../registry/one-surface/title-on-scroll"
import { WaveText } from "../registry/one-surface/wave-text"
import { WordSwap } from "../registry/one-surface/word-swap"

const column = "@container mx-auto flex w-full max-w-160 flex-col items-start gap-8"
const huge = "w-full font-medium text-balance text-[clamp(44px,15cqw,88px)] leading-[.95] tracking-[-0.06em]"
const text = "max-w-116 text-[20px] leading-7 tracking-[-0.025em] text-pretty text-on-ground-muted"

function Swaps() {
  const [run, setRun] = useState(0)
  return (
    <div className={column}>
      <h1 className={huge}>
        <WordSwap key={run} before="Invoices for" words={["studios", "bakeries", "builders", "anyone"]} />
      </h1>
      <p className={text}>Northwind sends them, reminds people politely, and tells you who needs a call.</p>
      <Button look="quiet" onClick={() => setRun(run + 1)}>
        Play again
      </Button>
    </div>
  )
}

function Morphs() {
  const [saved, setSaved] = useState(false)
  const [follows, setFollows] = useState(false)
  const [copied, setCopied] = useState(false)
  const [paid, setPaid] = useState(false)
  return (
    <div className={column}>
      <div className="flex flex-wrap gap-2">
        <Button look="bright" onClick={() => setSaved(!saved)}>
          <TextMorph>{saved ? "Saved" : "Save"}</TextMorph>
        </Button>
        <Button look="quiet" aria-pressed={follows} onClick={() => setFollows(!follows)}>
          <TextMorph>{follows ? "Following" : "Follow"}</TextMorph>
        </Button>
        <Button look="quiet" onClick={() => setCopied(!copied)}>
          <TextMorph>{copied ? "Link copied" : "Copy link"}</TextMorph>
        </Button>
      </div>
      <div>
        <h2 className="text-[clamp(36px,11cqw,64px)] leading-none font-medium tracking-[-0.055em]">
          <TextMorph>{paid ? "2 bills were paid" : "2 bills are late"}</TextMorph>
        </h2>
        <p className={`mt-3 ${text}`}>Fabrikam Labs and Globex Logistics, $40,860 together.</p>
      </div>
      <Button look="quiet" onClick={() => setPaid(!paid)}>
        <TextMorph>{paid ? "Mark as late" : "Mark as paid"}</TextMorph>
      </Button>
    </div>
  )
}

function Reveals() {
  const [run, setRun] = useState(0)
  return (
    <div key={run} className={column}>
      <TextReveal as="h2" className={huge}>
        Every invoice tells you what happened to it
      </TextReveal>
      <TextReveal className={text}>Sent on Monday, opened twice, paid on Thursday by card. You read one line and know if you have to do something.</TextReveal>
      <Button look="quiet" onClick={() => setRun(run + 1)}>
        Show again
      </Button>
    </div>
  )
}

const work = [
  { doing: "Reading 14 invoices", result: "Two invoices are late" },
  { doing: "Writing a reminder", result: "Reminder written in 3 seconds" },
]

function Shimmers() {
  const [at, setAt] = useState(0)
  const [working, setWorking] = useState(true)
  const { doing, result } = work[at % work.length]

  useEffect(() => {
    if (!working) return
    const timer = setTimeout(() => setWorking(false), 4500)
    return () => clearTimeout(timer)
  }, [working, at])

  return (
    <div className={`${column} gap-5!`}>
      <p className="text-[clamp(28px,8.5cqw,44px)] leading-tight font-medium tracking-[-0.045em]">
        <ShimmerText working={working}>{working ? doing : result}</ShimmerText>
      </p>
      <Button
        look="quiet"
        disabled={working}
        onClick={() => {
          setAt(at + 1)
          setWorking(true)
        }}
      >
        {at % 2 ? "Look again" : "Write a reminder"}
      </Button>
    </div>
  )
}

function Rolls() {
  return (
    <div className={column}>
      <div className="w-full border-y border-on-ground/12 py-6">
        <RollingWords label="Today at Northwind" facts={["12 invoices were paid today", "3 invoices were opened today", "2 invoices are late today", "Omar Haddad paid $7,420 today"]} />
      </div>
      <p className={text}>Point at the line and it waits for you. The ring shows how long is left.</p>
    </div>
  )
}

function Waves() {
  return (
    <div className={`${column} pt-10`}>
      <h1 className="text-[clamp(52px,17cqw,128px)] leading-[.95] font-medium tracking-[-0.06em]">
        <WaveText>Pull on a thread</WaveText>
      </h1>
      <p className={text}>Move over the letters. They are tied to each other, so one lifts the next.</p>
    </div>
  )
}

function Icons() {
  const [open, setOpen] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [added, setAdded] = useState(false)
  const [sent, setSent] = useState(false)
  const [loud, setLoud] = useState(true)
  const [finding, setFinding] = useState(false)
  return (
    <div className={column}>
      <button
        type="button"
        aria-label={playing ? "Pause" : "Play"}
        onClick={() => setPlaying(!playing)}
        className="grid size-44 cursor-pointer place-items-center rounded-full bg-surface text-ink outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-solid focus-visible:outline-focus"
      >
        <IconMorph icon={playing ? "pause" : "play"} size={96} />
      </button>
      <div className="flex flex-wrap gap-2">
        <Button look="quiet" icon aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)}>
          <IconMorph icon={open ? "close" : "menu"} />
        </Button>
        <Button look="quiet" icon aria-label={finding ? "Close search" : "Search"} onClick={() => setFinding(!finding)}>
          <IconMorph icon={finding ? "close" : "search"} />
        </Button>
        <Button look="quiet" icon aria-label={loud ? "Turn sound off" : "Turn sound on"} onClick={() => setLoud(!loud)}>
          <IconMorph icon={loud ? "sound" : "muted"} />
        </Button>
        <Button look="quiet" onClick={() => setAdded(!added)}>
          <IconMorph icon={added ? "check" : "plus"} />
          <TextMorph>{added ? "Added" : "Add"}</TextMorph>
        </Button>
        <Button look="bright" onClick={() => setSent(!sent)}>
          <TextMorph>{sent ? "Sent" : "Send"}</TextMorph>
          <IconMorph icon={sent ? "check" : "arrow"} />
        </Button>
      </div>
    </div>
  )
}

const bills = [
  ["Fabrikam Labs", "12 days late", "$38,000"],
  ["Globex Logistics", "3 days late", "$2,860"],
  ["Contoso", "Due Dec 29", "$840"],
  ["Adventure Works", "Due Dec 30", "$7,420"],
  ["Wetherby Freight", "Due Jan 4", "$1,120"],
  ["Lamna Bakery", "Due Jan 8", "$460"],
  ["Tailspin Cycles", "Paid Dec 22", "$2,310"],
  ["Proseware", "Paid Dec 21", "$5,180"],
  ["Litware Studio", "Paid Dec 19", "$980"],
  ["Woodgrove Clinic", "Paid Dec 18", "$3,640"],
]

function Titles() {
  const box = useRef<HTMLDivElement>(null)
  return (
    <div ref={box} role="region" tabIndex={0} aria-label="Invoices" className="mx-auto h-140 max-w-160 overflow-y-auto outline-none [scrollbar-width:none] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-solid focus-visible:outline-focus">
      <TitleOnScroll
        title="Invoices"
        detail="2 late, 4 waiting, 4 paid"
        start={
          <Button look="quiet" icon aria-label="Back to Home">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </Button>
        }
        actions={<Button look="bright">New invoice</Button>}
      >
        <ul className="mt-10 border-t border-on-ground/12">
          {bills.map(([name, when, amount]) => (
            <li key={name} className="flex h-18 items-center justify-between gap-4 border-b border-on-ground/12">
              <span className="min-w-0">
                <span className="block truncate text-[16px] leading-6 font-medium tracking-[-0.02em]">{name}</span>
                <span className={`block text-[14px] leading-5 tracking-[-0.01em] ${when.endsWith("late") ? "text-on-ground-alert" : "text-on-ground-muted"}`}>{when}</span>
              </span>
              <span className="text-[16px] leading-6 tracking-[-0.015em] tabular-nums">{amount}</span>
            </li>
          ))}
        </ul>
      </TitleOnScroll>
    </div>
  )
}

export const words: { id: string; name: string; Show: ComponentType }[] = [
  { id: "word-swap", name: "Word swap", Show: Swaps },
  { id: "text-morph", name: "Text morph", Show: Morphs },
  { id: "text-reveal", name: "Text reveal", Show: Reveals },
  { id: "shimmer-text", name: "Shimmer text", Show: Shimmers },
  { id: "rolling-words", name: "Rolling words", Show: Rolls },
  { id: "wave-text", name: "Wave text", Show: Waves },
  { id: "icon-morph", name: "Icon morph", Show: Icons },
  { id: "title-on-scroll", name: "Title on scroll", Show: Titles },
]
