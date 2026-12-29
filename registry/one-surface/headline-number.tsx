import type { ReactNode } from "react"
import { RollingNumber } from "./rolling-number"

export { RollingNumber } from "./rolling-number"

type Props = {
  label: string
  /** The number as it should read, such as "$245,306". */
  value: string
  /** How it changed, in words: "12% more than last week". */
  change?: string
  /** Whether the change is good news. Omit when it is neither. */
  good?: boolean
  /** Largest text size in pixels. Shrinks to fit its container. */
  size?: number
  children?: ReactNode
}

/** The one number a page is about. Use a smaller size for two to four side by side. */
export function HeadlineNumber({ label, value, change, good, size = 104, children }: Props) {
  return (
    <div className="@container w-full min-w-0">
      <p className="text-[16px] leading-6 font-medium tracking-[-0.02em]">{label}</p>
      <p className="mt-2 flex" style={{ fontSize: `min(${size}px, ${Math.floor(160 / value.length)}cqw)` }}>
        <RollingNumber>{value}</RollingNumber>
      </p>
      {change && (
        <p className={`mt-3 flex items-center gap-1.5 text-[16px] leading-6 tracking-[-0.015em] ${good === undefined ? "text-on-ground-muted" : good ? "text-on-ground-done" : "text-on-ground-alert"}`}>
          {change}
        </p>
      )}
      {children}
    </div>
  )
}
