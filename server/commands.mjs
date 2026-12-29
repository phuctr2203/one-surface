/** The command that installs a piece from this repository. */
export const freeCommand = (c) => ({ run: `npx shadcn@latest add phuctr2203/one-surface/${c.name}`, note: "Or copy the files yourself." })
