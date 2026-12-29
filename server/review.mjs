const checks = [
  [1, "error", /<(Dialog|AlertDialog|Modal|Popover|Sheet|Drawer|DropdownMenu|HoverCard|Tooltip)\b|createPortal|<dialog\b|showModal\(/, "Opens a separate layer. Use Surface, or a component built on it."],
  [1, "error", /\bfixed\b[^"'`]*\binset-0\b|\bbackdrop-/, "Looks like a backdrop. The page stays visible and usable."],
  [4, "error", /\btoast\s*[.(]|<Toaster\b|\bsonner\b/, "Reports in a corner toast. Show the result in the surface that did the work."],
  [13, "warning", /\bfont-(semibold|bold|extrabold|black)\b/, "Only weights 400 and 500. Use size for emphasis."],
  [14, "error", /\b(?:bg|text|from|via|to|border|ring|fill|stroke)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b/, "Uses a stock Tailwind color. Use ground, surface, ink, ink-muted, done, alert, or danger."],
  [15, "error", /\bbg-(?:linear|gradient|radial|conic)-|(?:linear|radial|conic)-gradient\(/, "Uses a gradient."],
  [15, "error", /\b(?:drop-)?shadow(?:-(?:2xs|xs|sm|md|lg|xl|2xl|\[))?(?=[\s"'`\]])|box-?shadow/i, "Uses a shadow."],
  [16, "warning", /#[0-9a-f]{6}\b|#[0-9a-f]{3}\b(?![\w-])/i, "Raw hex color. Use a token."],
  [19, "warning", /are you sure/i, "Say what will happen instead of asking \"Are you sure?\"."],
  [0, "error", /\boutline-none\b(?!.*focus-visible:outline-solid)(?=.*focus-visible:outline-\d)/, "outline-none cancels the focus ring. Add focus-visible:outline-solid."],
  [0, "warning", /\p{Extended_Pictographic}/u, "Emoji used in the interface. Use an SVG icon or a word."],
]

export function review(code) {
  const found = []
  code.split("\n").forEach((text, i) => {
    for (const [rule, level, pattern, message] of checks)
      if (pattern.test(text)) found.push({ line: i + 1, level, rule: rule || undefined, message, code: text.trim().slice(0, 120) })
  })

  let depth = 0
  for (const m of code.matchAll(/<(\/?)Surface\b/g)) {
    depth += m[1] ? -1 : 1
    if (depth > 1) {
      found.push({ line: code.slice(0, m.index).split("\n").length, level: "error", rule: 5, message: "A Surface inside another Surface. Change the outer one's view instead." })
      break
    }
  }
  if (/<Surface\b/.test(code) && !/<Shared\b/.test(code))
    found.push({ line: 1, level: "warning", rule: 3, message: "No Shared element, so nothing is carried between views." })
  if (/<Surface\b/.test(code) && !/onDismiss/.test(code))
    found.push({ line: 1, level: "error", rule: 6, message: "No onDismiss, so Escape and pressing outside do nothing." })

  if (/\.map\(/.test(code) && /<(Surface|ActionMenu|SelectField|ConfirmAction)\b/.test(code) && !/\bquiet\b/.test(code))
    found.push({ line: 1, level: "warning", rule: 9, message: "If these surfaces repeat in a list, pass quiet so they don't compete with what needs attention." })

  return found.sort((a, b) => a.line - b.line)
}
