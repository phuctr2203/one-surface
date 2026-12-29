import { readFile } from "node:fs/promises"

const at = (path) => new URL(`../${path}`, import.meta.url)

/**
 * The library from the files on this computer. The Worker has no files, so it brings the same three things along: build/worker.mjs makes them.
 * Without `withPro` nothing in pro/ is ever opened, so it can't be handed out by mistake.
 */
export async function readLibrary({ withPro }) {
  const free = JSON.parse(await readFile(at("registry/one-surface/catalog.json"), "utf8"))
  /** Pro lives in its own folder. Without it, the server offers the free pieces. */
  const pro = withPro ? JSON.parse(await readFile(at("pro/catalog.json"), "utf8").catch(() => "[]")) : []
  const paid = new Set(pro.flatMap((c) => c.files))
  return {
    catalog: [...free, ...pro.map((c) => ({ ...c, pro: true }))],
    /** Every file ends up in one folder, so Pro files point there too. */
    read: async (file) => (await readFile(at(`${paid.has(file) ? "pro/components" : "registry/one-surface"}/${file}`), "utf8")).replaceAll('"../../registry/', '"./'),
    /** What is written about a piece in registry/guides or pro/guides. The shared parts have nothing there. */
    guide: async (c) => JSON.parse(await readFile(at(`${c.pro ? "pro" : "registry/one-surface"}/guides/${c.name}.json`), "utf8").catch(() => "null")),
  }
}
