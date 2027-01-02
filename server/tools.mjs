import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { review } from "./review.mjs"
import { openThemes, THEME_INPUT } from "./theme.mjs"

const list = (title, lines) => `${title}:\n${lines.map((l) => `- ${l}`).join("\n")}`
const reply = (text) => ({ content: [{ type: "text", text }] })
const readOnly = { readOnlyHint: true, openWorldHint: false }

const SMALL = new Set("a an and app by component for from in into is it like of on or out page pages people show that the their to up what where which who with your".split(" "))
const wordsOf = (text) => text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean).map((w) => (w.length > 3 ? w.replace(/(?<!s)s$/, "") : w))
/** 1 for the same word, less when one only begins like the other: "approve" and "approval". */
const fit = (word, w) => (w === word ? 1 : word.length > 3 && w.length > 3 && (w.startsWith(word) || word.startsWith(w) || (word.length > 5 && w.startsWith(word.slice(0, -1)))) ? 0.6 : 0)

/**
 * Finds what fits some words best. Which pieces have a word is noted once, before anybody asks,
 * because on the free plan of Cloudflare one answer may take 10 thousandths of a second.
 */
function makeSearch(catalog) {
  /** Every word in the library, and the places of the pieces that have it: in the name or a tag, or only in a sentence. */
  const known = new Map()
  const note = (word, at, kind) => {
    if (!known.has(word)) known.set(word, { strong: [], weak: [] })
    known.get(word)[kind].push(at)
  }
  const phrases = catalog.map((c, at) => {
    for (const w of new Set(wordsOf(`${c.name} ${c.tags.join(" ")}`))) note(w, at, "strong")
    for (const w of new Set(wordsOf(`${c.summary} ${c.use}`))) note(w, at, "weak")
    return c.tags.filter((t) => t.includes(" ")).map((t) => ` ${wordsOf(t).join(" ")} `)
  })
  return (query) => {
    const all = wordsOf(query)
    const telling = all.filter((w) => !SMALL.has(w))
    const score = new Float64Array(catalog.length)
    for (const word of new Set(telling.length ? telling : all)) {
      const best = new Float64Array(catalog.length)
      const having = new Set()
      for (const [w, { strong, weak }] of known) {
        const fits = fit(word, w)
        if (!fits) continue
        for (const at of strong) {
          best[at] = Math.max(best[at], 3 * fits)
          having.add(at)
        }
        for (const at of weak) {
          best[at] = Math.max(best[at], fits)
          if (fits === 1) having.add(at)
        }
      }
      // A word few pieces have tells more than one that many have.
      const worth = Math.log(1 + catalog.length / (5 + having.size))
      for (let at = 0; at < best.length; at++) score[at] += worth * best[at]
    }
    const said = ` ${all.join(" ")} `
    return catalog
      .map((c, at) => ({ c, score: (phrases[at].some((p) => said.includes(p)) ? score[at] * 1.5 : score[at]) * (c.kind === "core" ? 0.6 : 1) }))
      .filter((r) => r.score)
      .sort((a, b) => b.score - a.score)
  }
}

/** Up to here, sending the source of a piece is cheaper than having the agent open it. */
const SHORT = 12_000

/** Nothing here asks a person for data in the middle of a call, and the checker for that would be built anew for every request. */
const noForms = {
  getValidator() {
    throw new Error("This server never asks for a form.")
  },
}

/**
 * Takes the library, and gives back a function that makes a server for it: what is in the catalog can be found and read, and nothing else.
 * `install` says how a piece gets into a project, or nothing when there is no command for it.
 * `placeOf` is there when the agent can read the files itself, on the same computer. Then only a short piece is sent, and for the rest the places are enough.
 * `site` is the address of the website, and `enter` says how a person gives their token to this server, when it takes one.
 */
export function openTools({ catalog, read, guide: guideOf, install, placeOf, site, enter }) {
  const commandOf = (c) => {
    const command = install(c)
    if (placeOf) return [`Copy it into the project: ${command.run}\nRun this in the root of the project. It copies the piece and every file it needs, exactly, into src/components/one-surface (or components/one-surface), with "use client" where Next.js needs it, and says what is left to do. Several names at once work, too. Never type the files yourself.`]
    return command ? [`Install: ${command.run}\nIt puts the files below in components/one-surface, with "use client" where Next.js needs it. ${command.note}`] : []
  }

  const byName = new Map(catalog.map((c) => [c.name, c]))
  const search = makeSearch(catalog)
  const themeFor = openThemes({ read, site, enter })

  /** `saved` asks for the themes in the account of whoever is asking. Without a token there is none. */
  return function makeServer({ saved } = {}) {
    const server = new McpServer(
      { name: "one-surface", version: "0.1.0" },
      {
        jsonSchemaValidator: noForms,
        instructions:
          "One surface is a React and Tailwind 4 library where controls grow into menus, forms, and confirmations instead of opening dialogs. Before building UI: call get_design_rules once, then search_components, then get_component and run its install command or copy its files. After writing UI: call review_code and fix every error. When a person names a theme of theirs, sends a theme link, or says which colors they want: call get_theme and put its CSS right after tokens.css, instead of choosing colors yourself.",
      },
    )

    server.registerTool(
      "get_design_rules",
      { description: "The design rules. Read these before writing any interface code.", annotations: readOnly },
      async () => reply(await read("RULES.md")),
    )

    server.registerTool(
      "search_components",
      {
        description: "Find components by what the interface needs to do, such as 'delete confirmation' or 'pick a role'. Leave query empty to list every name.",
        inputSchema: { query: z.string().max(500).default("") },
        annotations: readOnly,
      },
      async ({ query }) => {
        if (!query.trim()) {
          const groups = Map.groupBy(catalog, (c) => c.group ?? "Shared parts")
          return reply([...groups].map(([group, list]) => `${group}: ${list.map((c) => c.name).join(", ")}`).join("\n\n"))
        }
        const scored = search(query)
        if (!scored.length) return reply(`Nothing matches "${query}". Available: ${catalog.map((c) => c.name).join(", ")}. To build something new, start from "surface".`)
        const best = scored.slice(0, 8).map(({ c }) => `${c.name} (${c.kind}${c.pro ? ", Pro" : ""})\n${c.summary}\nUse for: ${c.use}`)
        const more = scored.slice(8, 28).map(({ c }) => c.name)
        return reply([...best, ...(more.length ? [`Less likely: ${more.join(", ")}`] : [])].join("\n\n"))
      },
    )

    server.registerTool(
      "get_component",
      {
        description: placeOf
          ? "How to use a component: a command that copies it into the project with everything it needs, an example, when not to use it, what to watch for, and where its source can be read."
          : "Source code for a component and everything it depends on, with notes on when not to use it and what to watch for. Free ones come with a command that installs them. Copied by hand, the files go into one folder, such as src/components/one-surface.",
        inputSchema: {
          name: z.enum(catalog.map((c) => c.name)),
          have: z.array(z.string()).default([]).describe("Components already copied, to leave out"),
        },
        annotations: readOnly,
      },
      async ({ name, have }) => {
        const picked = new Map()
        const add = (n) => {
          if (picked.has(n)) return
          const c = byName.get(n)
          picked.set(n, c)
          c.needs.forEach(add)
        }
        add(name)
        const own = picked.get(name)
        const guide = await guideOf(own)
        const parts = [`Use for: ${own.use}`, ...commandOf(own)]
        if (guide) parts.push(list("Not for", guide.not.map((x) => (x.use ? `${x.text} Take ${x.use}.` : x.text))), list("Notes", guide.agents))
        parts.push(`Example:\n${own.example}`)
        if (placeOf) {
          const code = await Promise.all(own.files.map(async (f) => [f, await read(f)]))
          const isShort = code.reduce((n, [, text]) => n + text.length, 0) <= SHORT
          if (isShort) for (const [f, text] of code) parts.push(`=== ${f} ===\n${text}`)
          else parts.push(`Its source is long. Read it for its props, or when you want to change something:\n${own.files.map(placeOf).join("\n")}`)
          const others = [...picked].filter(([n]) => n !== name && !have.includes(n)).flatMap(([, c]) => c.files)
          if (others.length) parts.push(`The command brings these along: ${others.join(", ")}`)
          return reply(parts.join("\n\n"))
        }
        for (const [n, c] of picked) if (n === name || !have.includes(n)) for (const f of c.files) parts.push(`=== ${f} ===\n${await read(f)}`)
        return reply(parts.join("\n\n"))
      },
    )

    server.registerTool(
      "get_theme",
      {
        description:
          "The colors a person wants, as finished CSS for the whole library. Call it when they name a theme they saved, send a theme link, or say a color, a mood, or what kind of app they build. Give a link, or a name, or any of tone, strength, pairing, and app. Without anything it says what can be asked, and lists their saved themes when there is a token.",
        inputSchema: THEME_INPUT,
        annotations: readOnly,
      },
      (asked) => themeFor(asked, saved),
    )

    server.registerTool(
      "review_code",
      {
        description: "Check interface code against the design rules. It matches patterns line by line, so it catches common slips and cannot judge layout or taste.",
        inputSchema: { code: z.string().max(200_000) },
        annotations: readOnly,
      },
      async ({ code }) => {
        const found = review(code)
        if (!found.length) return reply("No rule violations found. Still check by eye: does one thing lead, and does something travel between views?")
        return reply(found.map((f) => `Line ${f.line} [${f.level}${f.rule ? `, rule ${f.rule}` : ""}] ${f.message}${f.code ? `\n    ${f.code}` : ""}`).join("\n"))
      },
    )

    return server
  }
}
