import { Spinner } from "./button"

const icons = {
  done: "M5 12.5l4.5 4.5L19 7.5",
  alert: "M6 6l12 12M18 6L6 18",
  paused: "M8 5v14M16 5v14",
  waiting: "M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z",
}

type Props = {
  state: keyof typeof icons | "busy"
  /** One word: "Paid", "Failed", "Paused". */
  children: string
}

/** The state of one thing, as an icon and a word. Only trouble gets a color on the word. */
export function StatusLabel({ state, children }: Props) {
  return (
    <span
      key={state + children}
      className={`inline-flex items-center gap-1.5 align-top text-[16px] leading-6 font-medium tracking-[-0.02em] whitespace-nowrap transition-[opacity,translate] duration-300 ease-out motion-reduce:transition-none starting:translate-y-1 starting:opacity-0 ${state === "alert" ? "text-on-ground-alert" : "text-on-ground-muted"}`}
    >
      {state === "busy" ? (
        <span className="-mx-0.5 scale-80">
          <Spinner />
        </span>
      ) : (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${state === "done" ? "text-on-ground-done" : ""}`} aria-hidden="true">
          <path d={icons[state]} />
        </svg>
      )}
      {children}
    </span>
  )
}
