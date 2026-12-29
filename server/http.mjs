/**
 * The same server over the web. answer() takes a standard Request and gives back a Response, so any host that speaks those can run it.
 * It keeps nothing between two requests. The Worker calls it with the free pieces, or with all of them when a token opens Pro.
 */
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js"

/** review_code takes 200,000 letters, and a letter can be up to four bytes. */
const LARGEST = 1_000_000

export const refuse = (status, message, headers) => Response.json({ jsonrpc: "2.0", error: { code: -32000, message }, id: null }, { status, headers })

/** A web page of somebody else has no business here. Agents don't send an origin at all. */
const isForeign = (request) => {
  const origin = request.headers.get("origin")
  return !!origin && (!URL.canParse(origin) || new URL(origin).host !== (request.headers.get("host") ?? new URL(request.url).host))
}

export async function answer(request, makeServer) {
  // Without sessions there is nothing to listen to and nothing to end, so GET and DELETE have no meaning here.
  if (request.method !== "POST") return refuse(405, "Send a POST request with a JSON-RPC message.", { allow: "POST" })
  if (isForeign(request)) return refuse(403, "Requests from another website are not answered.")
  const server = makeServer()
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true, maxRequestBodySize: LARGEST })
  try {
    await server.connect(transport)
    return await transport.handleRequest(request)
  } catch (error) {
    console.error(error)
    return refuse(500, "Something went wrong here. Try again.")
  } finally {
    // The answer is complete by now, so nothing is cut off.
    await server.close()
  }
}
