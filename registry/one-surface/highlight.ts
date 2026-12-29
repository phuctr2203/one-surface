export type Lang = "tsx" | "css" | "json" | "md" | "sh"
type Kind = "note" | "text" | "word" | "name" | "option" | "value"
export type Part = [text: string, kind?: Kind]

const hole = (inner: string) => `\\$\\{(?:[^{}\`]|\\{[^{}]*\\}|${inner})*\\}`
const template = (inner: string) => `\`(?:[^\\\\$\`]|\\\\[^]|\\$(?!\\{)|${hole(inner)})*\``
const nested = template(template("(?!)"))
const holes = new RegExp(`(${hole(nested)})`)

/** Named here and not in the patterns, because TypeScript only allows names in there from ES2018 on, and Next.js starts with ES2017. */
const join = (...rules: [name: Kind | "plain", rule: RegExp | string][]) => new RegExp(rules.map(([name, r]) => `(?<${name}>${typeof r === "string" ? r : r.source})`).join("|"), "gm")

const string = /"(?:[^"\\\n]|\\.)*"/
const pattern = /(?<=[(=,]\s*)\/(?![\s*/>])(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\\n])+\/[gimsuy]*/

const rules: Record<Lang, RegExp> = {
  tsx: join(
    ["note", /\/\*[^]*?\*\/|\/\/[^\n]*/],
    ["text", `${string.source}|${template(nested)}|${pattern.source}`],
    // Words between tags are for people to read, so nothing in them is colored.
    ["plain", /(?<=[^=\s]>|^\s*>)[^<>{}=;()]+(?=<\/|\{|<[A-Za-z])|(?<=\})[^<>{}=;()"`]+(?=<\/)/],
    ["option", /(?<![\w.])[\w-]+(?==["{])|(?<![\w.?] ?)[A-Za-z_]\w*(?=\??: )|(?<=^\s+)[a-z]\w*$/],
    ["word", /\b(?:import|export|from|default|const|let|function|return|if|else|for|of|in|while|break|continue|switch|case|new|typeof|keyof|instanceof|async|await|type|extends|as|satisfies|try|catch|finally|throw)\b/],
    ["value", /\b(?:true|false|null|undefined|string|number|boolean|unknown|void|never|\d[\d_.]*)\b/],
    ["name", /(?<=<\/?)[A-Za-z][\w.]*|\b[A-Z]\w*/],
  ),
  css: join(
    ["note", /\/\*[^]*?\*\//],
    ["text", string],
    ["word", /@[\w-]+/],
    ["option", /(?<![\w-])[\w-]+(?=:\s)/],
    ["value", /#[\da-fA-F]{3,8}\b|(?<![\w-])-?\d[\d.]*(?:px|ms|s|%|em|rem)?/],
  ),
  json: join(["option", /"(?:[^"\\\n]|\\.)*"(?=\s*:)/], ["text", string], ["value", /\b(?:true|false|null)\b|-?\d[\d.eE+-]*/]),
  md: join(["name", /^#+ .*$/], ["text", /`[^`\n]+`/], ["word", /^\s*(?:-|\d+\.)(?= )/]),
  sh: join(["option", /<[^>\n]+>/], ["name", /(?<=^\s*|-- )[a-z]\w*/]),
}

/** Splits code into parts, each with what it is, so the page can color them. */
export function highlight(code: string, lang: Lang): Part[] {
  const parts: Part[] = []
  let from = 0
  for (const m of code.matchAll(rules[lang])) {
    if (m.index > from) parts.push([code.slice(from, m.index)])
    from = m.index + m[0].length
    const kind = Object.entries(m.groups!).find(([, v]) => v !== undefined)![0]
    if (kind === "plain") parts.push([m[0]])
    else if (lang === "tsx" && m[0][0] === "`")
      m[0].split(holes).forEach((t, i) => {
        if (i % 2) parts.push(["${", "word"], ...highlight(t.slice(2, -1), lang), ["}", "word"])
        else if (t) parts.push([t, "text"])
      })
    else parts.push([m[0], kind as Kind])
  }
  if (from < code.length) parts.push([code.slice(from)])
  return parts
}
