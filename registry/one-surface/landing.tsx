import type { ReactNode } from "react"
import { Link } from "./link"
import { Person } from "./person"

const wrap = "@container mx-auto w-full max-w-360 px-[clamp(16px,3.125cqw,24px)]"
const huge = "font-medium text-balance wrap-anywhere"

type HeroProps = {
  /** What it does for people, in up to eight words. */
  title: string
  children: string
  /** One bright Button, and at most one quiet one. */
  actions: ReactNode
  /** A real, working piece of the product. Never a stock picture. */
  show?: ReactNode
}

/** The top of a public page. */
export function Hero({ title, children, actions, show }: HeroProps) {
  return (
    <section className={`${wrap} pt-20 pb-24`}>
      <h1 className={`${huge} max-w-[11em] text-[clamp(52px,11.5cqw,128px)] leading-[.92] tracking-[-0.065em]`}>{title}</h1>
      <div className="mt-8 flex flex-col gap-8 @3xl:flex-row @3xl:items-end @3xl:justify-between">
        <p className="max-w-116 text-[20px] leading-7 tracking-[-0.025em] text-pretty text-on-ground-muted">{children}</p>
        <div className="flex shrink-0 flex-wrap gap-1.5">{actions}</div>
      </div>
      {show && <div className="mt-20">{show}</div>}
    </section>
  )
}

/** Two to five things worth knowing, one under the other. */
export function Reasons({ title, items }: { title: string; items: { title: string; text: string; show?: ReactNode }[] }) {
  return (
    <section className={`${wrap} py-24`}>
      <h2 className={`${huge} max-w-[14em] text-[clamp(36px,6cqw,64px)] leading-none tracking-[-0.055em]`}>{title}</h2>
      <div className="mt-14">
        {items.map((i) => (
          <div key={i.title} className="grid gap-x-12 gap-y-6 border-t border-on-ground/12 py-10 @3xl:grid-cols-2">
            <div>
              <h3 className="text-[28px] leading-9 font-medium tracking-[-0.04em] text-balance">{i.title}</h3>
              <p className="mt-2 max-w-104 text-[16px] leading-6 tracking-[-0.015em] text-pretty text-on-ground-muted">{i.text}</p>
            </div>
            {i.show && <div className="min-w-0">{i.show}</div>}
          </div>
        ))}
      </div>
    </section>
  )
}

/** What one real customer said. Never write one yourself. */
export function Quote({ children, name, detail, photo }: { children: string; name: string; detail: string; photo?: string }) {
  return (
    <figure className={`${wrap} py-24`}>
      <blockquote className={`${huge} max-w-[20em] text-[clamp(28px,5cqw,52px)] leading-[1.08] tracking-[-0.05em]`}>“{children}”</blockquote>
      <figcaption className="mt-10">
        <Person name={name} detail={detail} photo={photo} />
      </figcaption>
    </figure>
  )
}

/** Any other part of the page with a title, such as Pricing or a stack of Expandable questions. */
export function PageSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={`${wrap} py-24`}>
      <h2 className={`${huge} text-[clamp(36px,6cqw,64px)] leading-none tracking-[-0.055em]`}>{title}</h2>
      <div className="mt-12">{children}</div>
    </section>
  )
}

/** The last thing on the page: the same action as at the top. */
export function Closing({ title, actions }: { title: string; actions: ReactNode }) {
  return (
    <section className={`${wrap} py-32`}>
      <p className={`${huge} max-w-[10em] text-[clamp(48px,10cqw,112px)] leading-[.92] tracking-[-0.065em]`}>{title}</p>
      <div className="mt-10 flex flex-wrap gap-1.5">{actions}</div>
    </section>
  )
}

export function Footer({ groups, note }: { groups: { label: string; links: { label: string; href: string }[] }[]; note: string }) {
  return (
    <footer className={`${wrap} pb-10`}>
      <div className="grid grid-cols-2 gap-8 border-t border-on-ground/12 pt-10 @3xl:grid-cols-4">
        {groups.map((g) => (
          <nav key={g.label} aria-label={g.label}>
            <p className="pb-1 text-[14px] leading-5 tracking-[-0.01em] text-on-ground-muted">{g.label}</p>
            {g.links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="-mx-1 flex h-11 items-center rounded-lg px-1 text-[16px] leading-6 tracking-[-0.015em] outline-none hover:underline hover:underline-offset-4 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus"
              >
                {l.label}
              </Link>
            ))}
          </nav>
        ))}
      </div>
      <p className="mt-12 text-[14px] leading-5 tracking-[-0.01em] text-on-ground-muted">{note}</p>
    </footer>
  )
}
