# Contributing

Thank you for looking.

- **Something is broken?** Open an issue. Say which piece, which browser, and what you pressed. The shortest code that shows it helps most.
- **An idea for a piece?** Open an issue before you build it, and say what people would use it for. The [design rules](registry/one-surface/RULES.md) say what fits here.
- **A fix?** Pull requests are welcome. These files are made from a larger project, so a change is taken over there first and comes back with the next update. You are named in that commit.

Before you send a change:

```sh
npm install
npm run dev        # the gallery, with every state in dark and light
npm run typecheck
npm test
```

Try it with only the keyboard, at the width of a phone, and in both themes. Press Tab once in the gallery and run `audit()` in the console of the browser: an empty list means that contrast, sizes, and names are fine.
