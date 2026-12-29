import { StrictMode, useEffect, useSyncExternalStore, type ComponentType, type ReactNode } from "react"
import { createRoot } from "react-dom/client"
import catalog from "../registry/one-surface/catalog.json"
import "./audit"
import "./main.css"

/** gallery.html?only=forms loads one demo file, which is quicker while building it. */
const only = new URLSearchParams(location.search).get("only")
const files = import.meta.glob<Record<string, unknown>>(["./specimens*.tsx"])
const loaded = await Promise.all(Object.keys(files).filter((f) => !only || f.includes(`specimens-${only}`)).map((f) => files[f]()))

type Specimen = { id: string; name: string; Show: ComponentType; frame?: "wide" | "full" }
const wide = ["table", "event-calendar", "breadcrumbs", "app-frame", "top-bar", "settings", "pricing", "landing"]
const place = (id: string) => catalog.findIndex((c) => c.name === id) + 1 || Infinity
const specimens = loaded
  .flatMap((file) => Object.values(file).filter((x): x is Specimen[] => Array.isArray(x)))
  .flat()
  .filter((s) => s.Show)
  .sort((a, b) => place(a.id) - place(b.id) || 0)

const listen = (f: () => void) => {
  addEventListener("hashchange", f)
  return () => removeEventListener("hashchange", f)
}

function Stage({ theme, children }: { theme: "dark" | "light"; children: ReactNode }) {
  return (
    <section data-stage="" data-theme={theme} aria-label={`${theme} theme`} className="min-w-0 bg-ground px-5 py-10 text-on-ground sm:px-8 lg:min-h-svh">
      {children}
    </section>
  )
}

function Gallery() {
  const id = useSyncExternalStore(listen, () => location.hash.slice(1)) || specimens[0].id
  const at = Math.max(0, specimens.findIndex((s) => s.id === id))
  const { Show, frame } = specimens[at]
  useEffect(() => {
    document.querySelector("nav [aria-current]")?.scrollIntoView({ block: "nearest", inline: "nearest" })
  }, [at])
  return (
    <div className="font-sans lg:grid lg:grid-cols-[200px_minmax(0,1fr)]">
      <nav aria-label="Components" className="flex h-16 items-center gap-1 overflow-x-auto border-on-ground/12 px-3 [scrollbar-width:none] max-lg:border-b lg:sticky lg:top-0 lg:h-svh lg:flex-col lg:items-stretch lg:overflow-y-auto lg:border-r lg:py-6">
        {specimens.map((s, i) => (
          <a
            key={s.id}
            href={`#${s.id}`}
            aria-current={i === at ? "page" : undefined}
            className="shrink-0 rounded-surface px-4 py-2.5 text-[15px] font-medium tracking-[-0.02em] text-on-ground-muted outline-none hover:text-on-ground focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-focus aria-[current]:bg-quiet aria-[current]:text-on-ground"
          >
            {s.name}
          </a>
        ))}
      </nav>
      <main key={id} className={`grid ${frame || wide.includes(specimens[at].id) ? "" : "lg:grid-cols-2"}`}>
        <Stage theme="dark">
          <Show />
        </Stage>
        <Stage theme="light">
          <Show />
        </Stage>
      </main>
    </div>
  )
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Gallery />
  </StrictMode>,
)
