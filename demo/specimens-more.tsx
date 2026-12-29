import { useState, type ComponentType } from "react"
import { DateRange, type Range } from "../registry/one-surface/date-range"
import { CodeField } from "../registry/one-surface/code-field"
import { FileUpload } from "../registry/one-surface/file-upload"
import { PasswordField } from "../registry/one-surface/password-field"
import { RadioGroup } from "../registry/one-surface/radio-group"
import { SearchSelect } from "../registry/one-surface/search-select"

import { dayFormat, readDay } from "../registry/one-surface/calendar"
import { DatePicker } from "../registry/one-surface/date-picker"
import { StepForm } from "../registry/one-surface/step-form"
import { TagField } from "../registry/one-surface/tag-field"
import { TextField } from "../registry/one-surface/text-field"

const column = "mx-auto flex max-w-96 flex-col gap-8"

const people = [
  { value: "felix", label: "Felix Tran", detail: "Design" },
  { value: "maya", label: "Maya Lindström", detail: "Engineering" },
  { value: "omar", label: "Omar Haddad", detail: "Finance" },
  { value: "zoe", label: "Zoë Martínez", detail: "Design" },
  { value: "elias", label: "Elias Brandt", detail: "Support" },
  { value: "fatima", label: "Fatima Zahra", detail: "Engineering" },
  { value: "jonas", label: "Jonas Meier", detail: "Sales" },
  { value: "thuy", label: "Thúy Đặng", detail: "Engineering" },
  { value: "wren", label: "Wren Castellanos-Oyelaran", detail: "Engineering" },
]

function SearchSelects() {
  const [owner, setOwner] = useState<string | undefined>("thuy")
  const [next, setNext] = useState<string>()
  return (
    <div className={column}>
      <SearchSelect label="Owner" searchLabel="Search people" options={people} value={owner} onChange={setOwner} hint="Gets a message when a job fails." />
      <SearchSelect label="Backup" searchLabel="Search people" placeholder="Choose a person" options={people} value={next} onChange={setNext} error={next ? undefined : "Choose someone, so failures aren't missed on days off."} />
      <SearchSelect label="Billing contact" options={people} value="omar" onChange={() => {}} disabled hint="Ask Omar to hand this over." />
    </div>
  )
}

function DateRanges() {
  const [trip, setTrip] = useState<Range | undefined>({ start: "2026-12-29", end: "2027-01-06" })
  const [leave, setLeave] = useState<Range | undefined>({ start: "2026-12-08", end: "2026-12-24" })
  const [report, setReport] = useState<Range>()
  return (
    <div className={column}>
      <DateRange label="Office closed" value={trip} onChange={setTrip} hint="Jobs still run on these days." />
      <DateRange label="Time off" value={leave} onChange={setLeave} />
      <DateRange label="Report covers" value={report} onChange={setReport} max="2026-12-24" error={report ? undefined : "Choose the days to include."} />
      <DateRange label="Contract" value={{ start: "2026-01-01", end: "2026-12-31" }} onChange={() => {}} disabled hint="Set by your contract." />
    </div>
  )
}

/** Pretends to send a file. Anything named "fails" stops halfway the first time. */
const tried = new Set<string>()
async function pretend(file: File, progress: (part: number) => void, signal: AbortSignal) {
  for (let i = 1; i <= 20; i++) {
    await new Promise((r) => setTimeout(r, 120))
    if (signal.aborted) return
    progress(i / 20)
    if (i === 11 && file.name.includes("fails") && !tried.has(file.name)) {
      tried.add(file.name)
      throw new Error("demo")
    }
  }
}

function FileUploads() {
  return (
    <div className={column}>
      <FileUpload label="Receipts" multiple accept="image/*,.pdf" kinds="an image or PDF" maxSize={10} onUpload={pretend} hint="Images or PDF, up to 10 MB each." />
      <FileUpload label="Logo" accept="image/*" onUpload={pretend} error="Add a logo, so invoices show who they're from." />
      <FileUpload label="Contract" onUpload={pretend} disabled hint="Only the owner can replace this." />
    </div>
  )
}

function CodeFields() {
  const [code, setCode] = useState("")
  const [wrong, setWrong] = useState("48213")
  return (
    <div className={column}>
      <CodeField label="Code from your email" value={code} onChange={setCode} hint={code.length === 6 ? "All six are in." : "It can take a minute to arrive."} />
      <CodeField label="Code from your app" value={wrong} onChange={setWrong} error={wrong.length < 6 ? "One digit is missing." : undefined} />
      <CodeField label="Door code" length={4} value="7302" onChange={() => {}} disabled hint="Changes every Monday." />
    </div>
  )
}

function PasswordFields() {
  const [now, setNow] = useState("correct horse")
  const [fresh, setFresh] = useState("")
  const [wrong, setWrong] = useState("hunter")
  return (
    <div className={column}>
      <PasswordField label="Password" value={now} onChange={setNow} />
      <PasswordField
        label="New password"
        autoComplete="new-password"
        value={fresh}
        onChange={setFresh}
        rules={[
          { label: "At least 12 characters", test: (v) => v.length >= 12 },
          { label: "Not the same as your email", test: (v) => v.length > 0 && v !== "felix@company.com" },
        ]}
      />
      <PasswordField label="Current password" value={wrong} onChange={setWrong} error="That doesn't match. Check for Caps Lock, or reset it by email." />
      <PasswordField label="Shared password" value="secret" onChange={() => {}} disabled hint="Managed by your company." />
    </div>
  )
}

function TagFields() {
  const [topics, setTopics] = useState(["invoices", "travel"])
  const [emails, setEmails] = useState<string[]>([])
  const [skills, setSkills] = useState(["Quarterly planning", "Hiring", "Copenhagen harbour office", "Budget"])
  return (
    <div className={column}>
      <TagField label="Topics" value={topics} onChange={setTopics} hint="Press Enter after each one." />
      <TagField
        label="Send copies to"
        placeholder="name@company.com"
        value={emails}
        onChange={setEmails}
        check={(v) => (/^\S+@\S+\.\S{2,}$/.test(v) ? undefined : "Use a full address, like name@company.com.")}
        error={emails.length ? undefined : "Add at least one address."}
      />
      <TagField label="Interests" value={skills} onChange={setSkills} max={5} hint="Up to five." />
      <TagField label="Regions" value={["Europe", "Asia"]} onChange={() => {}} disabled hint="Set by your plan." />
    </div>
  )
}

const plans = { solo: "Solo, $12 a month", team: "Team, $30 a month" }
let failNext = true

function StepForms() {
  const [name, setName] = useState("")
  const [missing, setMissing] = useState(false)
  const [plan, setPlan] = useState<keyof typeof plans>("team")
  const [day, setDay] = useState<string>()
  const [noDay, setNoDay] = useState(false)
  return (
    <div className="mx-auto max-w-96">
      <StepForm
        submitLabel="Create workspace"
        doneLabel="Workspace created"
        failedLabel="We couldn't reach the server. Your answers are still here."
        onSubmit={async () => {
          await new Promise((r) => setTimeout(r, 1000))
          failNext = !failNext
          if (!failNext) throw new Error("demo")
        }}
        steps={[
          {
            title: "Workspace",
            summary: name,
            check: () => {
              setMissing(!name.trim())
              return !!name.trim()
            },
            content: <TextField label="Name" value={name} onChange={(e) => setName(e.target.value)} hint="Usually your company's name." error={missing && !name.trim() ? "Give it a name, so teammates can find it." : undefined} />,
          },
          {
            title: "Plan",
            summary: plans[plan],
            content: (
              <RadioGroup
                label="Pay monthly"
                value={plan}
                onChange={(v) => setPlan(v as keyof typeof plans)}
                options={[
                  { value: "solo", label: "Solo", detail: "$12 a month, just you" },
                  { value: "team", label: "Team", detail: "$30 a month, up to ten people" },
                ]}
              />
            ),
          },
          {
            title: "Start",
            summary: day && dayFormat("en-US", { dateStyle: "medium" }).format(readDay(day)),
            check: () => {
              setNoDay(!day)
              return !!day
            },
            content: <DatePicker label="First day" value={day} onChange={setDay} min="2026-12-24" error={noDay && !day ? "Choose a day to begin." : undefined} hint="You won't pay before this day." />,
          },
        ]}
      />
    </div>
  )
}

export const more: { id: string; name: string; Show: ComponentType }[] = [
  { id: "search-select", name: "Search select", Show: SearchSelects },
  { id: "date-range", name: "Date range", Show: DateRanges },
  { id: "file-upload", name: "File upload", Show: FileUploads },
  { id: "code-field", name: "One-time code", Show: CodeFields },
  { id: "password-field", name: "Password field", Show: PasswordFields },
  { id: "tag-field", name: "Tag field", Show: TagFields },
  { id: "step-form", name: "Step form", Show: StepForms },
]
