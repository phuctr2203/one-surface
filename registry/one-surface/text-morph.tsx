import { Flight } from "./flight"

type Props = {
  /** What it says now. Change it, and the letters both texts share travel to their new place. */
  children: string
  className?: string
}

/** A label that turns into another one. For text on one line, in buttons and headings. */
export function TextMorph({ children, className }: Props) {
  return (
    <Flight by="letter" fit when={children} className={className}>
      {children}
    </Flight>
  )
}
