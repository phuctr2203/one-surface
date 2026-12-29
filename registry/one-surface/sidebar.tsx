import type { ReactNode } from "react"
import { NavList, type NavGroup } from "./nav-list"

type Props = {
  nav: NavGroup[]
  /** The href of the page being shown. */
  current: string
  /** The product name, or a menu to switch workspace. */
  top?: ReactNode
  /** Who is signed in. */
  bottom?: ReactNode
}

/** The main pages of an app, always in sight. Inside AppFrame it hides when there is no room. */
export function Sidebar({ nav, current, top, bottom }: Props) {
  return (
    <div className="sticky top-0 has-[[role=dialog]]:z-50 flex h-full max-h-svh w-60 flex-col border-r border-on-ground/12">
      {top && <div className="relative z-10 flex min-h-18 items-center px-3">{top}</div>}
      <nav aria-label="Main" className="min-h-0 flex-1 overflow-y-auto px-3 py-3 [scrollbar-width:none]">
        <NavList groups={nav} current={current} />
      </nav>
      {bottom && <div className="relative z-10 px-3 py-3">{bottom}</div>}
    </div>
  )
}
