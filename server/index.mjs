/** The server for an agent on this computer: claude mcp add one-surface -- node <full path>/server/index.mjs */
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js"
import { freeCommand } from "./commands.mjs"
import { readLibrary } from "./library.mjs"
import { openTools } from "./tools.mjs"

// The website doesn't hand out the code of Pro without a token, so those pieces have no command here. Their files are in the answer.
const makeServer = openTools({ ...(await readLibrary({ withPro: true })), install: freeCommand })
await makeServer().connect(new StdioServerTransport())
