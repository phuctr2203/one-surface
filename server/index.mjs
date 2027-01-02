/** The server for an agent on this computer: claude mcp add one-surface -- node <full path>/server/index.mjs */
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js"
import { savedThemes, SITE } from "./account.mjs"
import { freeCommand } from "./commands.mjs"
import { readLibrary } from "./library.mjs"
import { openTools } from "./tools.mjs"

// The website doesn't hand out the code of Pro without a token, so those pieces have no command here. Their files are in the answer.
const makeServer = openTools({
  ...(await readLibrary({ withPro: true })),
  install: freeCommand,
  site: SITE,
  enter: "It goes into the settings of this server, as ONE_SURFACE_TOKEN. In Claude Code: claude mcp remove one-surface, then claude mcp add one-surface -e ONE_SURFACE_TOKEN=osui_... -- node <full path>/server/index.mjs",
})
await makeServer({ saved: savedThemes(process.env.ONE_SURFACE_TOKEN) }).connect(new StdioServerTransport())
