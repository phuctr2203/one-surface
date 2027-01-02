// @ts-check
/**
 * Whole themes out of three answers: a tone, how strong it is, and what stands beside it. It is plain arithmetic in OKLCH, where the same lightness looks
 * equally light in every tone. So the lightness is always the same here, and with it how well everything can be read.
 * The website and the servers for agents all work with this file. Each brings its own functions for OKLCH: the website those of the color picker, and the servers a copy in plain JavaScript.
 */
import { contrast, textOf } from "./palette.mjs"

/** @typedef {import("./palette.mjs").Choice} Choice */
/** @typedef {import("./palette.mjs").Colors} Colors */

const STRENGTH = { quiet: 0.35, clear: 1, bold: 1.7 }
/** @typedef {keyof typeof STRENGTH} Strength */
export const STRENGTHS = /** @type {Strength[]} */ (Object.keys(STRENGTH))

/** Where the page stands on the color wheel, seen from the surfaces. */
const PAIRING = { one: 0, neighbor: 50, opposite: 180 }
/** @typedef {keyof typeof PAIRING} Pairing */
export const PAIRINGS = /** @type {Pairing[]} */ (Object.keys(PAIRING))

/** `tone` is a place on the color wheel, from 0 to 359, and null is gray. @typedef {{ tone: number | null, strength: Strength, pairing: Pairing }} Recipe */

export const TONES = [
  { name: "Red", tone: 25 },
  { name: "Orange", tone: 50 },
  { name: "Yellow", tone: 90 },
  { name: "Green", tone: 145 },
  { name: "Teal", tone: 190 },
  { name: "Blue", tone: 250 },
  { name: "Violet", tone: 300 },
  { name: "Pink", tone: 350 },
]

/** What apps of a kind often look like. Habits, not laws, and only a place to begin. @type {Record<string, { tone: number, strength: Strength }>} */
export const APPS = {
  "Money and banking": { tone: 250, strength: "quiet" },
  "Tools for work": { tone: 250, strength: "clear" },
  "Health and care": { tone: 190, strength: "clear" },
  "Food and cooking": { tone: 50, strength: "clear" },
  "Shop": { tone: 350, strength: "clear" },
  "Learning": { tone: 90, strength: "clear" },
  "Nature and travel": { tone: 145, strength: "clear" },
  "Sport and fitness": { tone: 25, strength: "bold" },
  "Music and games": { tone: 300, strength: "bold" },
  "News and writing": { tone: 50, strength: "quiet" },
}

/** What people see on the website before they have chosen anything. @type {Recipe} */
export const EXAMPLE = { tone: 190, strength: "clear", pairing: "one" }

/** The tone of the page. Beside gray there is no neighbor, so there it is a warm page and a cool one. @param {Recipe} recipe */
const pageOf = ({ tone, pairing }) => (tone !== null ? (tone + PAIRING[pairing]) % 360 : pairing === "one" ? null : pairing === "neighbor" ? 70 : 250)

/** How light and how strong each color is. Words have the same strength always, so they stay words. */
const LOOK = {
  dark: { ground: [0.21, 0.018], words: [0.96, 0.008], surface: [0.9, 0.06], ink: [0.18, 0.025] },
  light: { ground: [0.93, 0.016], words: [0.19, 0.02], surface: [0.295, 0.07], ink: [0.98, 0.012] },
}

/** @param {{ colorName: (hex: string) => string, fromHex: (hex: string) => { l: number, c: number, h: number }, toHex: (color: { l: number, c: number, h: number }) => string }} oklch */
export function openMaker({ colorName, fromHex, toHex }) {
  /** The lightness that keeps the ring as far as possible from both the page and the surfaces. @param {number | null} tone @param {string} ground @param {string} surface */
  function ring(tone, ground, surface) {
    let best = { hex: "", by: 0 }
    for (let l = 0.35; l <= 0.85; l += 0.01) {
      const hex = toHex({ l, c: 0.19, h: tone ?? 262 })
      const by = Math.min(contrast(hex, ground), contrast(hex, surface))
      if (by > best.by) best = { hex, by }
    }
    return best.hex
  }

  /** @param {number[]} look @param {number | null} tone */
  const paint = ([l, c], tone, by = 1) => toHex({ l, c: tone === null ? 0 : c * by, h: tone ?? 0 })

  /** The tone colors the surfaces, and with a pairing the page behind them gets another one. @param {Recipe} recipe @returns {Choice} */
  function make(recipe) {
    const { tone } = recipe
    const page = pageOf(recipe)
    const by = STRENGTH[recipe.strength]
    /** @param {(typeof LOOK)["dark"]} look @returns {Colors} */
    const one = ({ ground: g, words, surface: s, ink }) => {
      const [ground, surface] = [paint(g, page, by), paint(s, tone, by)]
      return { ground, "on-ground": paint(words, page), surface, ink: paint(ink, tone), focus: ring(tone, ground, surface) }
    }
    return { dark: one(LOOK.dark), light: one(LOOK.light) }
  }

  /** The tone of a color somebody has already. One that is nearly gray has none. @param {string} hex */
  const toneOf = (hex) => {
    const { c, h } = fromHex(hex)
    return c < 0.02 ? null : Math.round(h) % 360
  }

  /** At this lightness no name says "pale" or "dark". @param {number | null} tone */
  const nameOf = (tone) => colorName(toHex({ l: 0.62, c: tone === null ? 0 : 0.14, h: tone ?? 0 }))

  /** The tone of the page, when it is another one than that of the surfaces: "pink". @param {Recipe} recipe */
  function besideOf(recipe) {
    const page = pageOf(recipe)
    return page === recipe.tone ? undefined : nameOf(page).toLowerCase()
  }
  /** "Violet, bold", or "Violet with pink, bold". `changed` is for one with single colors changed by hand. @param {Recipe} recipe */
  function titleOf(recipe, changed = false) {
    const beside = besideOf(recipe)
    return `${nameOf(recipe.tone)}${beside ? ` with ${beside}` : ""}, ${changed ? "changed" : recipe.strength}`
  }

  /**
   * The three answers behind a theme, found again from its colors alone. So a theme from a link, from the saved ones, or from another device shows what it is made of,
   * and nothing else has to be kept with it. `exact` is false when somebody changed single colors, and then it is the closest place to go on from.
   * @param {Choice} choice
   * @returns {{ recipe: Recipe, exact: boolean }}
   */
  function recipeOf(choice) {
    const [surface, other] = [choice.dark.surface, choice.light.surface]
    const given = surface ?? other ?? choice.dark.ground ?? choice.light.ground
    if (!given) return { recipe: EXAMPLE, exact: false }
    const { c, h } = fromHex(given)
    const near = c < 0.006 ? null : Math.round(h) % 360
    // With so little color in it, a six-digit code only tells the tone to a few degrees.
    const around = near === null ? [null] : Array.from({ length: 25 }, (_, i) => (near + (i % 2 ? (i + 1) / 2 : -i / 2) + 360) % 360)
    const text = textOf(choice)
    /** @type {Recipe | undefined} */
    let close
    for (const tone of [...TONES.map((t) => t.tone), null, ...around])
      for (const strength of STRENGTHS) {
        const by = STRENGTH[strength]
        const fits = [surface && surface === paint(LOOK.dark.surface, tone, by), other && other === paint(LOOK.light.surface, tone, by)]
        if (!fits.some(Boolean)) continue
        for (const pairing of PAIRINGS) {
          const recipe = { tone, strength, pairing }
          if (fits.every(Boolean) && textOf(make(recipe)) === text) return { recipe, exact: true }
          const page = pageOf(recipe)
          if (!close && (choice.dark.ground === paint(LOOK.dark.ground, page, by) || choice.light.ground === paint(LOOK.light.ground, page, by))) close = recipe
        }
        close ??= { tone, strength, pairing: "one" }
      }
    if (close) return { recipe: close, exact: false }
    const most = surface ? LOOK.dark.surface[1] : LOOK.light.surface[1]
    const strength = STRENGTHS.reduce((a, b) => (Math.abs(STRENGTH[b] - c / most) < Math.abs(STRENGTH[a] - c / most) ? b : a))
    return { recipe: { tone: near, strength, pairing: "one" }, exact: false }
  }

  return { make, toneOf, besideOf, titleOf, recipeOf }
}
