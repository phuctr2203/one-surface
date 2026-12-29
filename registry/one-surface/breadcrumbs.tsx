"use client"

import { Fragment, useState } from "react"
import { arrowKeys, ROW, Trigger } from "./button"
import { Link } from "./link"
import { Surface } from "./surface"

export type Crumb = { label: string; href: string }

type Props = {
  /** From the top down. The last one is this page. */
  path: Crumb[]
  /** Longer paths fold their middle into one button. */
  max?: number
}

const CRUMB = "flex h-11 min-w-11 items-center text-[16px] leading-6 tracking-[-0.02em] whitespace-nowrap"
const LINK = `${CRUMB} justify-center rounded-lg px-1 text-on-ground-muted transition-colors duration-150 outline-none hover:text-on-ground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus`

const slash = (
  <span aria-hidden="true" className="px-1 text-on-ground-muted">
    /
  </span>
)

/** Where this page sits. When narrow, it becomes a way back to the page above. */
export function Breadcrumbs({ path, max = 4 }: Props) {
  const [open, setOpen] = useState(false)
  const above = path.slice(0, -1)
  const here = path.at(-1)
  const parent = above.at(-1)
  const folds = path.length > max
  const middle = folds ? above.slice(1, -1) : []
  const shown = folds ? [above[0], parent!] : above

  return (
    <nav aria-label="Where you are" className="@container w-full min-w-0">
      <ol className="-ml-1 hidden min-w-0 items-center @xs:flex">
        {shown.map((c, i) => (
          <Fragment key={c.href}>
            <li className="flex items-center">
              <Link href={c.href} className={LINK}>
                {c.label}
              </Link>
              {slash}
            </li>
            {folds && i === 0 && (
              <li className="flex items-center">
                <Surface quiet view={open ? "path" : "rest"} label="Pages in between" onDismiss={() => setOpen(false)}>
                  {open ? (
                    <div className="w-75 max-w-full p-3" onKeyDown={arrowKeys}>
                      {middle.map((m, n) => (
                        <Link key={m.href} href={m.href} data-autofocus={n ? undefined : ""} onClick={() => setOpen(false)} className={ROW}>
                          <span className="truncate">{m.label}</span>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <Trigger icon aria-haspopup="dialog" aria-label={`Show ${middle.length} pages in between`} className="h-11!" onClick={() => setOpen(true)}>
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <circle cx="5" cy="12" r="2" />
                        <circle cx="12" cy="12" r="2" />
                        <circle cx="19" cy="12" r="2" />
                      </svg>
                    </Trigger>
                  )}
                </Surface>
                <span className="pl-1">{slash}</span>
              </li>
            )}
          </Fragment>
        ))}
        {here && (
          <li aria-current="page" title={here.label} className={`${CRUMB} block! min-w-0 truncate px-1 leading-11! font-medium`}>
            {here.label}
          </li>
        )}
      </ol>
      {parent && (
        <Link href={parent.href} className={`${LINK} -ml-1 w-fit max-w-full gap-1.5 pr-2 @xs:hidden`}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" />
          </svg>
          <span className="truncate @max-[7rem]:sr-only">{parent.label}</span>
        </Link>
      )}
    </nav>
  )
}
