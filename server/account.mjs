/** What the servers on a computer need from the website: its address, and the themes somebody saved there. Nothing is sent before an agent asks for a saved theme, and nothing at all without a token. */
import { isThemeText } from "./theme-text.mjs"

/** Where the website is. This is the one place to change when it moves. ONE_SURFACE_SITE takes its place, and the tests use that, so they never ask the real one. */
const HOME = "https://one-surface.tranhoangphuc2001.workers.dev"
export const SITE = read(process.env.ONE_SURFACE_SITE?.trim() || HOME)

function read(text) {
  const url = URL.canParse(text) ? new URL(text) : undefined
  const isHere = url && /^(localhost|127\.0\.0\.1)$/.test(url.hostname)
  // A token goes there, so it never goes unprotected.
  if (!url || (url.protocol !== "https:" && !isHere) || url.pathname !== "/" || url.search || url.hash) throw new Error("ONE_SURFACE_SITE has to be the start of an address, such as https://example.com, with nothing after the name.")
  return url.origin
}

/** How long an agent waits for the website. */
const PATIENCE = 5000
const INSTEAD = "Without the name it works with a theme link, or with a tone."

/**
 * Takes what stands in ONE_SURFACE_TOKEN, and gives back a function that asks for the themes, or nothing when there is no token.
 * The answer is { themes }, or { trouble } with a sentence for the agent. That sentence never repeats the token, nor what an error says, because both may hold it.
 */
export function savedThemes(given) {
  const token = given?.trim()
  if (!token) return
  return async () => {
    if (!/^osui_[A-Za-z0-9]{40}$/.test(token)) return { trouble: `What stands in ONE_SURFACE_TOKEN isn't a whole token. It begins with osui_, and 40 signs follow. ${SITE}/account makes a new one.` }
    try {
      const answer = await fetch(`${SITE}/api/themes`, { headers: { authorization: `Bearer ${token}` }, redirect: "error", signal: AbortSignal.timeout(PATIENCE) })
      if (answer.status === 401) return { trouble: `The website doesn't take the token in ONE_SURFACE_TOKEN. It is wrong, or was taken back. ${SITE}/account makes a new one.` }
      if (answer.status === 429) return { trouble: "The website was asked too often. Wait a minute, then ask again." }
      const { themes } = answer.ok ? await answer.json() : {}
      if (Array.isArray(themes)) return { themes: themes.filter((t) => isThemeText(t?.colors) && typeof t.name === "string") }
      return { trouble: `The website can't look up saved themes at the moment. Try again in a few minutes. ${INSTEAD}` }
    } catch {
      return { trouble: `The website didn't answer, so the saved themes can't be read. Is this computer online? ${INSTEAD}` }
    }
  }
}
