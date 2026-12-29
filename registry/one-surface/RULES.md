# One surface: design rules

The idea: nothing opens on top. The thing you touch becomes the next thing.

## Always

1. **Grow, don't stack.** A menu, question, form, or picker grows from the control that was pressed. Never add a modal, popover, tooltip panel, or backdrop.
2. **Neighbours stay still.** The resting footprint is kept while the surface is grown. Page content must not shift.
3. **Carry one thing across.** Wrap the name, amount, or label that matters in `Shared` with the same id in both views. It should travel, usually getting larger as it becomes the subject.
4. **Finish where it started.** Work goes rest, open, busy, done, rest, all in the same surface. Don't report the result in a corner toast.
5. **One thing grown at a time.** Never put a `Surface` inside another `Surface`. Change its `view` instead.
6. **Always a way back.** Escape, pressing outside, and a visible control all return to rest. Only remove them while work is running.

## Useful first

7. **Show the evidence.** Put what the person needs to decide on the page before anything grows: recent history, next time, amount, trend, owner. A name and a status word are not enough. Prefer a small drawing of real data (bars, a line) over an adjective.
8. **One loud thing.** Only what needs attention now gets full contrast. If every row has a bright control, nothing stands out.
9. **Repeated controls are quiet.** In lists and tables, pass `quiet`, so controls sit back until touched. Use `tone="alert"` only for the rows that need action.
10. **Rows are dense.** Aim for 56 to 72px per row on desktop, with values lined up in columns so they can be compared. Stack them on phones.
11. **Combine a row's actions.** Give each row at most one instant button, one attention surface, and one options surface holding everything else, including delete as a second view.

## Look

12. **Two materials.** `ground` is the page. `surface` is anything you can act on, and `quiet` is a surface at rest that should not compete. Read-only content sits directly on the ground with no card around it. Inside a surface, keep 12px (`p-3`) between its edge and any button, field, or row, and 26px for text.
13. **Hierarchy comes from size.** Make the subject very large and the rest 14 to 16px. Use weights 400 and 500 only, in Geist (the link to load it is in `tokens.css`).
14. **Color means state.** `done`, `alert`, and `danger` are for state. There is no decorative accent color.
15. **No borrowed depth.** No shadows, gradients, glows, or glass. Contrast between ground and surface is enough, and `Surface` draws a thin ground-colored gap when it covers something.
16. **Use the tokens.** Never write a raw hex color in a screen.
17. **A whole pane can be the surface.** Put `data-flip` and `bg-ground text-on-ground` on it, and every component inside works as if it sat on the page.

## Both themes

- Every screen must work in dark and in light. Set `data-theme="light"` or `"dark"` on any element to switch everything inside it.
- State words on the page use `text-on-ground-done` and `text-on-ground-alert`. `text-done` and `text-alert` are unreadable on the light page, and are meant for fills.
- Destructive words inside a surface use `text-ink-danger`. `danger` is for fills.

## Buttons

- On the page: one `bright` button for the main action, `quiet` for the rest. Inside a surface: `solid` for the main action, `soft` or `plain` for the rest, `danger` to destroy.
- While work runs, pass `busy`. The button keeps its size and focus. When the work can say how far it is, show it with `Progress`.
- Related icon actions share one shape: `ButtonGroup`. Things that can each be on or off: `ToggleGroup`. One choice out of a few: `SegmentedControl`.
- One action with a few ways to do it: `SplitButton`. Different actions on one thing: `ActionMenu`.
- `RightClickMenu` and `SwipeRow` are shortcuts. The same actions must also be visible somewhere.
- Acting on several rows: `FloatingToolbar`, right after the list.
- `outline-none` also cancels the focus ring. Always pair it with `focus-visible:outline-solid`.

## Forms

- Fields are quiet until you are in them. Then the field becomes the surface, so don't add a focus ring or border.
- Checkbox when there is a save button. Switch when the change happens at once.
- Two or three choices: radio group. Four to ten: select field. More: search select.
- A number people nudge: number field. Roughly where in a range: slider. A day: date picker. A first and last day: date range.
- An error replaces the hint and says how to fix it.

## Showing data

- One headline number per page. Say the change in words, "12% more than November", with no arrow or percent badge.
- Data sits on the ground. Never put a number, chart, or table in a card.
- Charts are drawn in ink. The one that matters is bright and the rest are muted. Never color by category.
- No floating chart tooltips. The headline becomes the reading, as in `LineChart` and `BarChart`.
- Over time: line chart. Separate amounts: bar chart. Named things: ranked bars, never a pie.
- Up to three facts per item: data row. More: table. In order of time: timeline.
- First load: `Loading`. After that, keep the old content and fade it, as `Table` does with `busy`.
- Empty places say what will appear there, with one thing to do. No illustration.
- Photos: `Picture`, always with a `ratio`, so nothing jumps while they load. Faces: `Person`.

## Getting around

- Four or more main pages: `AppFrame` with `Sidebar` and `TopBar`. Fewer: `TopBar` with `links`. Give both the same `nav`, so phones reach every page.
- Give your router once, with `<Navigate value={router.push}>`. Every link then uses it. Beside it, `<Prepare value={router.prefetch}>` fetches a page when someone is about to go there.
- Parts of one page: tabs. Ways to see the same data: segmented control. Never stack two rows of either.
- Only one `CommandSearch` per page. It is a field in the bar, never a box over the page.
- Menus have no drawer and no dark layer behind them.

## Opening and telling

- One thing out of a list: `DetailPanel`. No drawer, side sheet, or dialog.
- The result of a button belongs in the button. Something the whole page should know: `PageMessage`, one at a time. Never a floating toast.
- Something people can take back: do it at once and leave an `UndoLine` in its place. Ask first, with `ConfirmAction`, only when it can't be undone.
- Never put something people need inside a `Hint` or an `Expandable`.

## Whole pages

- A public page shows the product working. No stock pictures, invented quotes, invented numbers, or rows of customer logos.
- `Hero`, two or three sections, `Closing`, `Footer`. The first and last button do the same thing.
- Plans: `Pricing`, with one button for all of them.

## Words

18. **Name the action the same way throughout.** "Delete workspace" stays "Delete workspace" in the question, and becomes "Workspace deleted" when done.
19. **Say what will happen, in one sentence.** Don't ask "Are you sure?".
20. **Errors say what to do.** Keep what the person typed.

## When something goes wrong

- Say only what is known. After a lost connection nobody knows whether it arrived: "No answer came back, so it may not be saved. Try again."
- For payments and anything final, say it may have gone through, and to look before trying again.
- A lost connection is not a wrong field. Don't mark what the person typed.
- If something waits ("goes out as soon as the file is read"), also say when that fails. Never leave a promise standing.
- Put the message where the person is, with `role="alert"` and a way to try again.

## AI features

- People stay in charge. Show exactly what will be sent or changed before it happens, let them edit it, and ask twice for what can't be undone.
- Say where a claim comes from, and lead to the exact words. Mark what has no source. Never show an invented confidence number.
- An answer that arrives bit by bit must not move what is being read. It can be stopped, and what is there stays.
- Never turn an AI's text into HTML. Read it as text, and allow only http, https, and mail links.
- No sparkles, robots, glows, purple gradients, or typing dots. An AI feature looks like the rest of the product.

## Keyboard, touch, and time

- When the pressed thing goes away, focus goes to what took its place, and never back to the page. `useKeepFocus` does that for a box of controls. A `Surface` does it by itself.
- Screen readers miss a message that arrives together with its `role="status"`. Put `ref={told}` on a message that appears. Keep `role="status"` for one that is always there and only changes its words, and `role="alert"` for errors.
- Text in a field is at least 16px on touch screens, or an iPhone zooms in. Use `pointer-coarse:text-[16px]` where it is smaller.
- `field-sizing-content` is missing in Safari before 26.2 and Firefox before 152. A field that grows with it must be able to scroll there.
- Hints must be true for a finger too: "Press a dot", not "Hover over a dot".
- A piece that fills the page brings its own edge space, at least 16px on phones.
- Pass `today` or `now` to pieces that take them. The server's clock and time zone are not the person's.

## Working with the code

- Safari may put a comma on the next line when it follows a button, a field, or a chip. Wrap the two in `<span className="whitespace-nowrap">`, and give the first one `whitespace-normal`.
- An element with `@container` must not change its own side padding with a container query. Firefox can then keep the wrong layout. Use `px-[clamp(16px,3.125cqw,24px)]`.
- To override a built-in class through `className`, add `!`, as in `px-3!`. Without it the built-in class may win.
- When animating a list row in or out, clip it only while it moves. A clipped row cuts off the surface that grows from it.
- When an item is removed along with its surface, focus moves to the nearest control by itself.
- Make `Intl` formatters once, outside the component. Making them on every pointer move makes charts stall.

## When not to use a surface

- Long forms, or anything with more than about five fields: use a page, or `StepForm` when the questions come in order.
- Going to another page: use `Link`. Only a menu that holds links may grow.
- Content people must compare with the page behind it: put it in the page.
