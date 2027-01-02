// @ts-check
/** What a theme may look like as text, and its name. The website, its database, and the servers for agents all ask the same. */

/** The colors people choose. Every other one is made out of these. In this order they stand in a link, in the browser, and in the database. */
export const CHOSEN = ["ground", "on-ground", "surface", "ink", "danger", "focus"]

const own = CHOSEN.map((name) => `(${name}-[0-9a-f]{6}\\.)?`).join("")
const FORM = new RegExp(`^(dark=(?=[a-z])${own})?((^|&)light=(?=[a-z])${own})?$`)
/**
 * A theme as it stands in a link, without the question mark: "dark=ground-12202b.ink-0d1a23&light=surface-17384a". Each color once, in that order, and nothing else. The database asks the same in is_theme().
 * @param {unknown} text
 * @returns {text is string}
 */
export const isThemeText = (text) => typeof text === "string" && !!text && FORM.test(`${text.replaceAll("&", ".&")}.`)

export const LONGEST = 40
/** Without what nobody can see: line breaks, control characters, and half of an emoji, which the database would refuse. @param {string} name */
export const cleanName = (name) => name.replace(/[\s\p{Cc}\p{Cs}]+/gu, " ").trim()
/**
 * The database counts an emoji as one sign, and so does this.
 * @param {unknown} name
 * @returns {name is string}
 */
export const isName = (name) => typeof name === "string" && !!name && cleanName(name) === name && [...name].length <= LONGEST
