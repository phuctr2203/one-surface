/** npm run mcp:http. The server over the web, to try on this computer. It never opens pro/, and it takes no token. The real one is in worker/. */
import { createServer } from "node:http"
import { Readable } from "node:stream"
import { pathToFileURL } from "node:url"
import { SITE } from "./account.mjs"
import { freeCommand } from "./commands.mjs"
import { answer, refuse } from "./http.mjs"
import { readLibrary } from "./library.mjs"
import { openTools } from "./tools.mjs"

const makeServer = openTools({ ...(await readLibrary({ withPro: false })), install: freeCommand, site: SITE })
export const handle = (request) => answer(request, makeServer)

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT ?? 4175)
  createServer(async (request, response) => {
    const url = new URL(request.url, `http://${request.headers.host ?? "localhost"}`)
    const hasBody = request.method !== "GET" && request.method !== "HEAD"
    const answer = url.pathname === "/mcp" ? await handle(new Request(url, { method: request.method, headers: request.headers, body: hasBody ? Readable.toWeb(request) : undefined, duplex: "half" })) : refuse(404, "The server is at /mcp.")
    response.writeHead(answer.status, Object.fromEntries(answer.headers))
    response.end(Buffer.from(await answer.arrayBuffer()))
  }).listen(port, "127.0.0.1", () => console.log(`The free pieces for AI agents: http://localhost:${port}/mcp`))
}
