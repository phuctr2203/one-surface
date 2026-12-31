export type Lch = { l: number; c: number; h: number }

const bend = (v: number) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)
const straighten = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)

function light({ l, c, h }: Lch) {
  const a = c * Math.cos((h * Math.PI) / 180)
  const b = c * Math.sin((h * Math.PI) / 180)
  const x = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const y = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const z = (l - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [4.0767416621 * x - 3.3077115913 * y + 0.2309699292 * z, -1.2684380046 * x + 2.6097574011 * y - 0.3413193965 * z, -0.0041960863 * x - 0.7034186147 * y + 1.707614701 * z]
}

/** As strong as asked, or as strong as a normal screen can show. */
export function within(color: Lch): Lch {
  let c = color.c
  while (c > 0 && light({ ...color, c }).some((v) => v < -0.0005 || v > 1.0005)) c -= 0.004
  return { ...color, c: Math.max(0, c) }
}

export const toHex = (color: Lch) =>
  `#${light(within(color))
    .map((v) => Math.round(bend(Math.min(1, Math.max(0, v))) * 255).toString(16).padStart(2, "0"))
    .join("")}`

const channels = (hex: string) => [1, 3, 5].map((i) => straighten(parseInt(hex.slice(i, i + 2), 16) / 255))

export function fromHex(hex: string): Lch {
  const [r, g, b] = channels(hex)
  const x = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const y = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const z = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const a = 1.9779984951 * x - 2.428592205 * y + 0.4505937099 * z
  const d = 0.0259040371 * x + 0.7827717662 * y - 0.808675766 * z
  return { l: 0.2104542553 * x + 0.793617785 * y - 0.0040720468 * z, c: Math.hypot(a, d), h: ((Math.atan2(d, a) * 180) / Math.PI + 360) % 360 }
}

/** Reads "abc" and "AABBCC", with or without the hash. */
export function readHex(text: string) {
  const s = text.trim().replace(/^#/, "").toLowerCase()
  if (/^[0-9a-f]{6}$/.test(s)) return `#${s}`
  if (/^[0-9a-f]{3}$/.test(s)) return `#${[...s].map((c) => c + c).join("")}`
}

/** The text color that reads best on it. */
export function textOn(hex: string) {
  const [r, g, b] = channels(hex)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? "var(--on-state)" : "white"
}

const hues: [number, string][] = [
  [12, "pink"],
  [42, "red"],
  [78, "orange"],
  [118, "yellow"],
  [168, "green"],
  [215, "teal"],
  [277, "blue"],
  [320, "violet"],
  [361, "pink"],
]

/** What a person would call it: "Deep blue". */
export function colorName(hex: string) {
  const { l, c, h } = fromHex(hex)
  // Next to white, even a little color can be seen.
  const gray = c < (l > 0.96 ? 0.01 : 0.02)
  if (l > 0.98 && gray) return "White"
  if (l < 0.12) return "Black"
  if (l > 0.93 && !gray && c < 0.06 && h > 65 && h < 112) return "Cream"
  const name = gray ? "gray" : hues.find(([end]) => h < end)![1]
  const depth = l > 0.9 ? "Pale " : l > 0.78 ? "Light " : l > 0.55 ? "" : l > 0.42 ? "Deep " : "Dark "
  const words = depth + name
  return words[0].toUpperCase() + words.slice(1)
}
