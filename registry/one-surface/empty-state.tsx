import type { ReactNode } from "react"

type Props = {
  /** What is true, in a few words: "No invoices yet". */
  title: string
  /** What will appear here, or how to get out of this. One or two sentences. */
  children: string
  /** The one thing to do next: a Button or a QuickForm. */
  action?: ReactNode
  /** Smaller, for one part of a page. */
  small?: boolean
}

/** A place with nothing in it yet, or a search that found nothing. */
export function EmptyState({ title, children, action, small }: Props) {
  return (
    <div className="@container w-full">
      <p className={`font-medium text-balance wrap-anywhere ${small ? "text-[28px] leading-8 tracking-[-0.04em]" : "text-[clamp(40px,12cqw,72px)] leading-none tracking-[-0.06em]"}`}>{title}</p>
      <p className={`max-w-96 text-[16px] leading-6 tracking-[-0.015em] text-pretty text-on-ground-muted ${small ? "mt-2" : "mt-4"}`}>{children}</p>
      {action && <div className={small ? "mt-5" : "mt-8"}>{action}</div>}
    </div>
  )
}
