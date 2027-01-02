// @ts-check
/**
 * What a theme is, and the CSS it becomes. The website and the servers for agents all work with this file, so the same theme gives the same lines everywhere.
 * It is plain JavaScript, because the servers start without a build. It knows none of our colors: readColors() finds them in tokens.css, and openPalette() takes them.
 */
import { CHOSEN } from "./theme-text.mjs"

/** @typedef {"dark" | "light"} Theme */
/** @typedef {Record<string, string>} Colors */
/** What somebody chose, for each theme. Only the main colors: the others follow from them. @typedef {Record<Theme, Colors>} Choice */
/** A color of tokens.css. `pane` is the one in a pane that is one large surface: data-flip. @typedef {{ name: string, dark: string, light: string, pane: { dark: string, light: string } }} Color */

/** @type {Theme[]} */
export const THEMES = ["dark", "light"]
/** @template T @param {(theme: Theme) => T} make @returns {Record<Theme, T>} */
const forBoth = (make) => ({ dark: make("dark"), light: make("light") })

/** @type {Choice} */
export const none = { dark: {}, light: {} }

/** The colors in the block that begins with this selector. @param {string} css @param {string} selector @returns {Colors} */
function colorsIn(css, selector) {
  const at = css.indexOf(`\n${selector} {`)
  if (at < 0) throw new Error(`tokens.css has no block for ${selector}`)
  return Object.fromEntries([...css.slice(at, css.indexOf("\n}", at)).matchAll(/--([\w-]+): (#[0-9a-f]{6});/g)].map((m) => [m[1], m[2]]))
}
/** The colors, from the file itself. @param {string} css @returns {Color[]} */
export function readColors(css) {
  const dark = colorsIn(css, ':root,\n[data-theme="dark"]')
  const light = { ...dark, ...colorsIn(css, '[data-theme="light"]') }
  const pane = { dark: { ...dark, ...colorsIn(css, "[data-flip]") }, light: { ...light, ...colorsIn(css, '[data-theme="light"] [data-flip]') } }
  return [...css.matchAll(/--color-([\w-]+): var\(--\1\);/g)].map(([, name]) => ({ name, dark: dark[name], light: light[name], pane: { dark: pane.dark[name], light: pane.light[name] } }))
}

/** @param {string} hex */
const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
/** A little of one color in another, `part` from 0 to 1. @param {string} into @param {string} some @param {number} part */
const mix = (into, some, part) => `#${channels(into).map((v, i) => Math.round(v + (channels(some)[i] - v) * part).toString(16).padStart(2, "0")).join("")}`

/** @param {string} hex */
const light = (hex) => {
  const [r, g, b] = channels(hex).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
/** How far two colors are apart, from 1 to 21, as WCAG measures it. @param {string} a @param {string} b */
export function contrast(a, b) {
  const [high, low] = [light(a), light(b)].sort((x, y) => y - x)
  return (high + 0.05) / (low + 0.05)
}

const names = new Set(CHOSEN)
/** Whatever comes from an address or out of the browser goes through here. Only our names and six-digit codes are left, always in the same order. @param {unknown} some @returns {Colors} */
const clean = (some) => {
  const given = /** @type {Colors} */ (some ?? {})
  return Object.fromEntries(CHOSEN.flatMap((name) => (Object.hasOwn(given, name) && typeof given[name] === "string" && /^#[0-9a-f]{6}$/.test(given[name]) ? [[name, given[name]]] : [])))
}
/** @param {Choice} c */
export const isNone = (c) => !Object.keys(c.dark).length && !Object.keys(c.light).length
/** @param {Partial<Choice> | undefined | null} c */
export const tidy = (c) => forBoth((theme) => clean(c?.[theme]))

/** As the end of an address: "?dark=ground-12202b.ink-0d1a23". The same colors always give the same words. @param {Choice} choice */
export function toQuery(choice) {
  const all = THEMES.flatMap((theme) => {
    const own = Object.entries(clean(choice[theme])).map(([k, v]) => `${k}-${v.slice(1)}`)
    return own.length ? [`${theme}=${own.join(".")}`] : []
  })
  return all.length ? `?${all.join("&")}` : ""
}
/** @param {string} query @returns {Choice | undefined} */
export function fromQuery(query) {
  const ask = new URLSearchParams(query)
  if (!ask.has("dark") && !ask.has("light")) return
  return tidy(forBoth((theme) => Object.fromEntries((ask.get(theme) ?? "").split(".").map((p) => [p.slice(0, -7), `#${p.slice(-6).toLowerCase()}`]).filter(([name]) => names.has(name)))))
}
/** How a theme is saved: the same words without the question mark. @param {Choice} choice */
export const textOf = (choice) => toQuery(choice).slice(1)
/** @param {string} text */
export const fromText = (text) => fromQuery(text) ?? none

/** Where somebody else sees a theme, with all pieces in it. `site` is the address of the website. @param {Choice} choice @param {string} site */
export const linkTo = (choice, site) => `${site}/${toQuery(choice)}#your-colors`

/** In a pane that is one large surface, the surface is the page, and the page is what a surface looks like in there. */
const TURNED = [["ground", "surface"], ["on-ground", "ink"], ["surface", "ground"], ["ink", "on-ground"], ["danger", "danger"], ["focus", "focus"]]

/** Works with the colors of tokens.css, in the order they have there. @param {Color[]} colors */
export function openPalette(colors) {
  const order = colors.map((c) => c.name)
  /** @type {Choice} */
  const ours = forBoth((theme) => Object.fromEntries(colors.map((c) => [c.name, c[theme]])))
  /** The same in a pane that is one large surface: data-flip in tokens.css. @type {Choice} */
  const oursInPane = forBoth((theme) => Object.fromEntries(colors.map((c) => [c.name, c.pane[theme]])))

  /** Every color, with a choice in it. The quiet ones keep the distance they have in ours, and state colors take the version that reads better there. @param {Colors} base @param {Colors} choice @returns {Colors} */
  function follow(base, choice) {
    const all = { ...base, ...choice }
    /** @param {string} name @param {string} on */
    const better = (name, on) => [ours.dark[name], ours.light[name]].sort((a, b) => contrast(b, on) - contrast(a, on))[0]
    /** @param {string} name @param {string} from @param {string} to */
    const share = (name, from, to) => {
      const [n, f, t] = [base[name], base[from], base[to]].map((c) => channels(c).reduce((x, v) => x + v, 0))
      return (n - f) / (t - f)
    }
    if (choice.ground || choice["on-ground"]) {
      for (const name of ["quiet", "on-ground-muted"]) all[name] = mix(all.ground, all["on-ground"], share(name, "ground", "on-ground"))
      for (const name of ["on-ground-done", "on-ground-alert"]) all[name] = better(name, all.ground)
    }
    if (choice.surface || choice.ink) {
      for (const name of ["sunken", "ink-muted"]) all[name] = mix(all.surface, all.ink, share(name, "surface", "ink"))
      all["ink-danger"] = better("ink-danger", all.surface)
    }
    return all
  }
  /** @param {Theme} theme @param {Colors} choice */
  const complete = (theme, choice) => follow(ours[theme], choice)
  /** @param {Theme} theme @param {Colors} choice */
  const completePane = (theme, choice) => follow(oursInPane[theme], Object.fromEntries(TURNED.flatMap(([to, from]) => (choice[from] ? [[to, choice[from]]] : []))))

  /** The blocks of a stylesheet with a choice in it, in the order of tokens.css. @param {Choice} choice */
  const blocks = (choice) => [
    { selector: ':root,\n[data-theme="dark"]', all: complete("dark", choice.dark), base: ours.dark },
    { selector: '[data-theme="light"]', all: complete("light", choice.light), base: ours.light },
    { selector: "[data-flip]", all: completePane("dark", choice.dark), base: oursInPane.dark },
    { selector: '[data-theme="light"] [data-flip]', all: completePane("light", choice.light), base: oursInPane.light },
  ]

  /** The lines for somebody's own stylesheet: only what is different from ours. @param {Choice} choice */
  function cssOf(choice) {
    const changed = blocks(choice).map(({ selector, all, base }) => ({ selector, all, names: order.filter((n) => all[n] !== base[n]) }))
    const [dark, light, ...panes] = changed
    // :root is a light page, too. What changes in the dark would reach it, so there the light one is said again, also when it is ours.
    light.names = order.filter((n) => light.names.includes(n) || dark.names.includes(n))
    // In tokens.css a pane takes this one from around it.
    for (const pane of panes) pane.names = pane.names.filter((n) => n !== "danger")
    return changed.flatMap(({ selector, all, names }) => (names.length ? [`${selector} {\n${names.map((n) => `  --${n}: ${all[n]};`).join("\n")}\n}`] : [])).join("\n\n")
  }
  /** The lines to copy. They say themselves where they go, because they are on their own from then on. @param {Choice} choice @param {string} site */
  const cssToCopy = (choice, site) => `/* Put this after the line that imports tokens.css. How it looks: ${linkTo(choice, site)} */\n${cssOf(choice)}\n`

  return { ours, complete, completePane, blocks, cssOf, cssToCopy }
}
