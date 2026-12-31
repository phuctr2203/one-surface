import { readdir } from "node:fs/promises"
import { fileURLToPath } from "node:url"
import { createElement } from "react"
import { renderToString } from "react-dom/server"
import { createServer } from "vite"

/** Draws every demo without a browser, as Next.js would. A piece that reads the window too early fails here. */
const vite = await createServer({ configFile: false, cacheDir: "node_modules/.vite-draw", logLevel: "error", appType: "custom", server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } })
const bad = []
let drawn = 0
for (const dir of ["demo", "pro/demos"])
  for (const file of (await readdir(dir).catch(() => [])).filter((f) => /^specimens.*\.tsx$/.test(f))) {
    const lists = Object.values(await vite.ssrLoadModule(`/${dir}/${file}`)).filter(Array.isArray)
    for (const { id, Show } of lists.flat().filter((s) => s?.Show))
      try {
        renderToString(createElement(Show))
        drawn++
      } catch (e) {
        bad.push(`${id}: ${e.message}`)
      }
  }
/* The names in the color picker. White, black, and gray are only for colors that have no tint at all. */
const { ColorGrid } = await vite.ssrLoadModule(fileURLToPath(new URL("../registry/one-surface/color-picker.tsx", import.meta.url)))
const names = [...renderToString(createElement(ColorGrid, { label: "Color", onPick() {} })).matchAll(/aria-label="([^",]+), #(\w\w)(\w\w)(\w\w)"/g)]
if (!names.length) bad.push("color-picker: no color has a name")
for (const [, name, r, g, b] of names) if (/^(white|black|.*gray)$/i.test(name) !== (r === g && g === b) || (name === "White" && r !== "ff") || (name === "Black" && r !== "00")) bad.push(`color-picker: #${r}${g}${b} is called ${name}`)
await vite.close()
console.log(`Drawn on a server: ${drawn}, failed: ${bad.length}`)
for (const b of bad) console.log(`  ${b}`)
process.exit(bad.length ? 1 : 0)
