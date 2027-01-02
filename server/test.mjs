import assert from "node:assert/strict"
import { readdir, readFile } from "node:fs/promises"
import { fileURLToPath } from "node:url"
import { Client } from "@modelcontextprotocol/sdk/client/index.js"
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js"
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js"
import { SITE } from "./account.mjs"
import { freeCommand } from "./commands.mjs"
import { handle } from "./try-http.mjs"
import { review } from "./review.mjs"
import { compareOklch, tryOnThisComputer, tryWithoutToken } from "./theme-test.mjs"

const client = new Client({ name: "test", version: "0" })
await client.connect(new StdioClientTransport({ command: process.execPath, args: [fileURLToPath(new URL("./index.mjs", import.meta.url))] }))
const call = async (name, args = {}) => {
  const r = await client.callTool({ name, arguments: args })
  return { error: !!r.isError, text: r.content[0].text }
}

assert.deepEqual((await client.listTools()).tools.map((t) => t.name).sort(), ["get_component", "get_design_rules", "get_theme", "review_code", "search_components"])
assert.match((await call("get_design_rules")).text, /Grow, don't stack/)

const first = async (query) => (await call("search_components", { query })).text.split(" ")[0]
assert.equal(await first("delete confirmation"), "confirm-action")
assert.equal(await first("pick a role from a dropdown in a form"), "select-field")
assert.equal(await first("invite by email"), "quick-form")
assert.equal(await first("approval queue"), "collect-payments")
assert.match((await call("search_components", { query: "zzzz" })).text, /Nothing matches/)

assert.equal(await first("toggle a setting"), "switch")
assert.equal(await first("multiline message"), "text-area")
assert.equal(await first("due date calendar"), "date-picker")
assert.equal(await first("quantity stepper"), "number-field")
assert.equal(await first("volume range"), "slider")
assert.equal(await first("booking from to"), "date-range")
assert.equal(await first("upload a document"), "file-upload")
assert.equal(await first("two-factor code"), "code-field")
assert.equal(await first("onboarding wizard steps"), "step-form")
assert.equal(await first("autocomplete people"), "search-select")
assert.equal(await first("kpi metric"), "headline-number")
assert.equal(await first("command palette"), "command-search")
assert.equal(await first("hamburger navbar"), "top-bar")
assert.equal(await first("app shell layout"), "app-frame")
assert.equal(await first("next previous paging"), "pagination")
assert.equal(await first("toggle period view"), "segmented-control")
assert.equal(await first("pie breakdown"), "ranked-bars")
assert.equal(await first("skeleton placeholder"), "loading")
assert.equal(await first("activity feed"), "timeline")
assert.equal(await first("sort columns"), "table")
assert.equal(await first("user avatar"), "person")
assert.equal(await first("drawer sheet"), "detail-panel")
assert.equal(await first("accordion faq"), "expandable")
assert.equal(await first("tooltip"), "hint")
assert.equal(await first("alert banner"), "page-message")
assert.equal(await first("toast snackbar"), "undo-line")
assert.equal(await first("login page"), "sign-in")
assert.equal(await first("account preferences"), "settings")
assert.equal(await first("chat with ai"), "chat-box")
assert.equal(await first("subscription tiers"), "pricing")
assert.equal(await first("marketing hero"), "landing")

const pro = await readdir(new URL("../pro/components/", import.meta.url)).catch(() => [])
if (pro.length) {
  assert.equal(await first("chatbot page like chatgpt"), "ai-chat")
  assert.equal(await first("prompt input with attachments"), "ai-message-box")
  assert.equal(await first("speech to text"), "dictation-button")
  assert.equal(await first("redact personal information"), "hide-private-data")
  assert.equal(await first("gantt chart"), "project-timeline")
  assert.equal(await first("pivot table"), "pivot-builder")
  assert.equal(await first("import csv"), "import-wizard")
  assert.equal(await first("cancel subscription"), "cancel-flow")
  assert.equal(await first("team permissions matrix"), "roles-and-permissions")
}
const answer = (await call("search_components", { query: "invoice" })).text
assert.ok(answer.length < 6000 && (answer.match(/Use for:/g) ?? []).length <= 8, "a search answer is too long for an agent")

const load = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), "utf8").catch(() => "[]"))
const free = new Set((await load("../registry/one-surface/catalog.json")).map((c) => c.name))
const catalog = [...(await load("../registry/one-surface/catalog.json")), ...(await load("../pro/catalog.json"))]
const names = new Set(catalog.map((c) => c.name))
assert.equal(names.size, catalog.length, "two pieces share a name")
for (const c of catalog) {
  for (const n of c.needs) assert.ok(names.has(n), `${c.name} needs ${n}`)
  const sent = (await call("get_component", { name: c.name })).text
  for (const [, dep] of sent.matchAll(/from "\.\/([\w-]+)"/g)) assert.ok(new RegExp(`=== ${dep}\\.tsx? ===`).test(sent), `${c.name} is sent without ${dep}`)
  assert.doesNotMatch(sent, /from "\.\.\//, `${c.name} points outside its folder`)
  const command = freeCommand({ name: c.name }).run
  assert.equal(sent.includes(command), free.has(c.name), `${c.name}: only free pieces have an install command`)
}

const got = (await call("get_component", { name: "confirm-action" })).text
for (const f of ["confirm-action.tsx", "surface.tsx", "button.tsx", "use-task.ts", "tokens.css"]) assert.ok(got.includes(`=== ${f} ===`), f)
assert.ok(!(await call("get_component", { name: "confirm-action", have: ["surface", "tokens"] })).text.includes("=== surface.tsx ==="))
assert.ok((await call("get_component", { name: "nope" })).error)
assert.match(got, /Not for:\n- .+ Take [\w-]+\.\n[^]*Notes:\n- [^]*Example:/, "the notes are not sent")
assert.doesNotMatch((await call("get_component", { name: "surface" })).text, /^(Not for|Notes):/m, "a shared part has no notes")

const slop = `<Dialog><div className="bg-gradient-to-r from-purple-500 to-blue-500 shadow-xl"><h2 className="font-bold">🚀 Are you sure?</h2></div></Dialog>`
const rules = new Set(review(slop).map((f) => f.rule))
for (const r of [1, 13, 14, 15, 19, undefined]) assert.ok(rules.has(r), `rule ${r}`)
assert.match((await call("review_code", { code: slop })).text, /rule 1/)

assert.ok(review('<button className="outline-none focus-visible:outline-2">Go</button>').some((f) => /focus ring/.test(f.message ?? f.text ?? JSON.stringify(f))))

for (const path of ["../registry/one-surface/", "../pro/components/", "../registry/scheduled-jobs/"]) {
  const dir = new URL(path, import.meta.url)
  const files = (await readdir(dir).catch(() => [])).filter((f) => f.endsWith(".tsx") && !["surface.tsx", "button.tsx"].includes(f))
  for (const f of files) assert.deepEqual(review(await readFile(new URL(f, dir), "utf8")).filter((x) => x.level === "error"), [], f)
}

await client.close()

/* Colors that somebody wants. */
assert.match(client.getInstructions(), /call get_theme/)
await compareOklch()
await tryOnThisComputer("./index.mjs")

// The same over the web, without a real network: the client's requests go straight into the handler.
const web = new Client({ name: "test", version: "0" })
const address = "https://one-surface.test/mcp"
const statuses = []
await web.connect(
  new StreamableHTTPClientTransport(new URL(address), {
    fetch: async (url, init) => {
      const answer = await handle(new Request(url, init))
      statuses.push(`${init?.method ?? "GET"} ${answer.status}`)
      return answer
    },
  }),
)
const ask = async (name, args = {}) => {
  const r = await web.callTool({ name, arguments: args })
  return { error: !!r.isError, text: r.content[0].text }
}
assert.deepEqual((await web.listTools()).tools.map((t) => t.name).sort(), ["get_component", "get_design_rules", "get_theme", "review_code", "search_components"])
assert.match((await ask("get_design_rules")).text, /Grow, don't stack/)
assert.equal((await ask("search_components", { query: "delete confirmation" })).text.split(" ")[0], "confirm-action")
assert.ok((await ask("get_component", { name: "confirm-action" })).text.includes(freeCommand({ name: "confirm-action" }).run))
assert.match((await ask("review_code", { code: slop })).text, /rule 1/)
await tryWithoutToken((asked) => ask("get_theme", asked), SITE)
assert.match((await ask("get_theme", { name: "Bakery app" })).text, /This server knows no accounts[^]*Copy the link/)
assert.doesNotMatch((await ask("get_theme")).text, /token/)

// Nothing of Pro leaves this way: not a name in the lists, not a piece when asked for by name.
const all = (await ask("search_components")).text.split(/[:,\s]+/)
for (const c of catalog) assert.equal(all.includes(c.name), free.has(c.name), `${c.name} in the list over the web`)
for (const { name } of catalog.filter((c) => !free.has(c.name))) assert.ok((await ask("get_component", { name })).error, `${name} was handed out over the web`)
for (const query of ["ai chat", "gantt chart", "pivot table", "inbox"]) assert.doesNotMatch((await ask("search_components", { query })).text, /, Pro\)/)
assert.ok(statuses.includes("GET 405"), "a client that asks for a stream is told there is none")
await web.close()

// Each request stands alone: a second client, no session, no first greeting.
const post = (body, headers = {}) => handle(new Request(address, { method: "POST", headers: { "content-type": "application/json", accept: "application/json, text/event-stream", ...headers }, body, duplex: "half" }))
const listing = await post(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }))
assert.equal(listing.status, 200)
assert.equal((await listing.json()).result.tools.length, 5)
assert.equal(listing.headers.get("mcp-session-id"), null)
for (const method of ["GET", "DELETE", "PUT", "OPTIONS"]) {
  const answer = await handle(new Request(address, { method }))
  assert.deepEqual([answer.status, answer.headers.get("allow")], [405, "POST"], method)
}
assert.equal((await post("not json")).status, 400)
assert.equal((await post("x".repeat(1_100_000))).status, 413)
// The same without saying how long it is.
const endless = new ReadableStream({ pull: (c) => c.enqueue(new Uint8Array(100_000)) })
assert.equal((await post(endless)).status, 413)
assert.equal((await post("{}", { origin: "https://elsewhere.example" })).status, 403)
assert.equal((await post(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }), { origin: "https://one-surface.test" })).status, 200)

console.log("MCP server, on this computer and over the web: all checks passed")
