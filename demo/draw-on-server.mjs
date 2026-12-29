import { readdir } from "node:fs/promises"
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
await vite.close()
console.log(`Drawn on a server: ${drawn}, failed: ${bad.length}`)
for (const b of bad) console.log(`  ${b}`)
process.exit(bad.length ? 1 : 0)
