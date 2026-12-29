/** Checks the notes about each piece: every listed one has them, they keep to their form, and they only name pieces that exist. */
import { readdir, readFile } from "node:fs/promises"
import { pathToFileURL } from "node:url"

const at = (path) => new URL(`../${path}`, import.meta.url)
const read = async (path) => JSON.parse(await readFile(at(path), "utf8"))
export const free = await read("registry/one-surface/catalog.json")
export const pro = await read("pro/catalog.json").catch(() => [])

const KEYS = /^((Shift|Ctrl|Alt) )*(Tab|Enter|Space|Escape|Delete|Backspace|Home|End|Page up|Page down|Arrow keys|Arrow (left|right|up|down)|Letters|Numbers|F10|Menu|Click|[A-Z0-9/?.,+-])$/
const PARTS = { when: [2, 3], not: [1, 3], keys: [0, 9], readers: [1, 4], motion: [1, 4], small: [1, 3], agents: [2, 5], related: [2, 4] }
const HYPE = /\b(seamless|robust|leverag|delight|powerful|effortless|intuitive|elegant|cutting-edge|utili[sz]e|ensure)/i

/** What is wrong with the notes about one piece, in words. */
export function wrongs(name, guide) {
  const out = []
  const own = pro.find((c) => c.name === name)
  // The free part has to work without Pro, so it never points there.
  const known = new Set((own ? [...free, ...pro] : free).filter((c) => c.group).map((c) => c.name))
  if (!known.has(name)) return [`no listed piece is called ${name}`]
  for (const key of Object.keys(guide)) if (!PARTS[key]) out.push(`unknown part "${key}"`)
  for (const [part, [least, most]] of Object.entries(PARTS)) {
    const list = guide[part]
    if (!Array.isArray(list)) {
      out.push(`${part} is missing`)
      continue
    }
    if (list.length < least || list.length > most) out.push(`${part} has ${list.length} entries, and needs ${least} to ${most}`)
    for (const entry of list) {
      const text = part === "not" ? entry.text : part === "keys" ? entry.does : entry
      if (typeof text !== "string" || !text.trim()) {
        out.push(`${part} has an entry without words`)
        continue
      }
      if (part === "related") {
        if (!known.has(text) || text === name) out.push(`related names "${text}", which is not another listed ${own ? "" : "free "}piece`)
        continue
      }
      if (text.length > 230) out.push(`${part} is too long (${text.length}): ${text.slice(0, 40)}`)
      if (!/[.!?"`]$/.test(text)) out.push(`${part} doesn't end like a sentence: ${text.slice(-40)}`)
      if (/[—–;…“”‘’]/.test(text)) out.push(`${part} has a dash, semicolon, or curly quote: ${text.slice(0, 60)}`)
      if ((text.match(/`/g) ?? []).length % 2) out.push(`${part} has an open code mark: ${text.slice(0, 60)}`)
      if (HYPE.test(text)) out.push(`${part} sounds like an advertisement: ${text.slice(0, 60)}`)
      if (part === "not" && entry.use !== undefined && (!known.has(entry.use) || entry.use === name)) out.push(`not points to "${entry.use}", which is not another listed ${own ? "" : "free "}piece`)
      if (part === "keys") {
        if (!entry.keys?.length) out.push("keys has an entry without a key")
        for (const k of entry.keys ?? []) if (!KEYS.test(k)) out.push(`"${k}" is not how keys are written here`)
      }
    }
  }
  return out
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let bad = 0
  let count = 0
  for (const [folder, list] of [["registry/one-surface", free], ["pro", pro]]) {
    const names = list.filter((c) => c.group).map((c) => c.name)
    const there = (await readdir(at(`${folder}/guides/`)).catch(() => [])).map((f) => f.replace(/\.json$/, ""))
    const say = (name, what) => console.log(`${folder}/guides/${name}.json: ${what}`, ++bad ? "" : "")
    for (const name of names) if (!there.includes(name)) say(name, "is missing")
    for (const name of there) {
      count++
      if (!names.includes(name)) say(name, "belongs to no listed piece")
      else for (const w of wrongs(name, await read(`${folder}/guides/${name}.json`))) say(name, w)
    }
  }
  console.log(`Notes checked: ${count}, problems: ${bad}`)
  process.exit(bad ? 1 : 0)
}
