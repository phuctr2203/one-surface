# One surface

![One surface. Nothing opens on top. A button that has grown into its own question.](.github/one-surface.png)

React 19 and Tailwind 4 components where nothing opens on top. The button you press grows into its menu, its form, or its question, and then back.

138 components and blocks and one template, in dark and light. You get files, not a package, and they are yours to change.

![A few of the pieces, in dark](.github/pieces.png)

## Install

```sh
npx shadcn@latest add phuctr2203/one-surface/button
```

Replace `button` with the name of a piece from [the list](#every-piece). The files land in `components/one-surface`, with everything they need. The command asks for no setup, adds no packages, and changes nothing else in your project.

The first time, add two things:

1. The colors, once in your main stylesheet, right after Tailwind. In Next.js the path begins with two dots, `../components/...`.

   ```css
   @import "tailwindcss";
   @import "./components/one-surface/tokens.css";

   body {
     background: var(--ground);
     color: var(--on-ground);
   }
   ```

2. The font, in the head of your page.

   ```html
   <link href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500&display=swap" rel="stylesheet" />
   ```

Want to look first? `npx shadcn@latest view phuctr2203/one-surface/button` prints what would be installed.

## Use it

```tsx
import { ConfirmAction } from "./components/one-surface/confirm-action"

<ConfirmAction
  label="Delete workspace"
  consequence="This removes 14 reports for everyone."
  doneLabel="Workspace deleted"
  onConfirm={() => api.remove(id)}
/>
```

Dark is the default. Put `data-theme="light"` or `data-theme="dark"` on the page, or on any part of it.

It lives next to shadcn/ui without a clash: other names for the colors, and a folder of its own.

## See them all

```sh
git clone https://github.com/phuctr2203/one-surface
cd one-surface
npm install
npm run dev
```

This opens a gallery with every piece in all its states, dark and light side by side.

## For AI agents

The repository brings a small MCP server. It gives your agent [the design rules](registry/one-surface/RULES.md), finds the right piece, hands over its code with notes, gives it the colors you want, and checks the code it writes. After `npm install`:

```sh
claude mcp add one-surface -- node <full path>/server/index.mjs
```

| Tool | What it does |
|---|---|
| `get_design_rules` | What good looks like, read before writing anything |
| `search_components` | Finds a piece by what the screen needs to do |
| `get_component` | The code, with every file it needs, and notes on when to take something else |
| `get_theme` | The colors you want, as finished CSS that goes right after `tokens.css` |
| `review_code` | Checks finished code against the rules |

For colors, say "Make it orange and calm", or "Use this theme" with a link from the website. With an account there, you can also say "Use my theme Bakery app". For that the server needs a token from your account page. It sends the token to the website and nowhere else, and only when your agent asks for a saved theme:

```sh
claude mcp add one-surface -e ONE_SURFACE_TOKEN=osui_... -- node <full path>/server/index.mjs
```

## Every piece

Each name leads to the code. The notes about it, such as its keys and what a screen reader says, are in [`registry/one-surface/guides`](registry/one-surface/guides).

### Actions

- [Button](registry/one-surface/button.tsx), `button`: The main action, and quieter ones beside it.
- [Action menu](registry/one-surface/action-menu.tsx), `action-menu`: A button that grows into a short list of actions.
- [Confirm action](registry/one-surface/confirm-action.tsx), `confirm-action`: A button that asks its own question, does the work, and reports back.
- [Quick form](registry/one-surface/quick-form.tsx), `quick-form`: A button that grows into a one-field form, with fixing hints and saved input on failure.
- [Collect payments](registry/one-surface/collect-payments.tsx), `collect-payments`: A button that grows into a list, then one payment, then its receipt.
- [Copy button](registry/one-surface/copy-button.tsx), `copy-button`: Copies, then says so in its own place (CopyButton), and a link or key that is its own copy button (CopyValue).
- [Button group](registry/one-surface/button-group.tsx), `button-group`: Two to five related actions in one shape.
- [Toggle group](registry/one-surface/toggle-group.tsx), `toggle-group`: Things that can each be on or off.
- [Split button](registry/one-surface/split-button.tsx), `split-button`: One action with a few ways to do it.
- [Hold to confirm](registry/one-surface/hold-to-confirm.tsx), `hold-to-confirm`: Hold to do it at once.
- [Theme switch](registry/one-surface/theme-switch.tsx), `theme-switch`: One button for dark and light.
- [Right-click menu](registry/one-surface/right-click-menu.tsx), `right-click-menu`: An item that grows into its own actions on right-click, a long press, or the menu key.
- [Floating toolbar](registry/one-surface/floating-toolbar.tsx), `floating-toolbar`: Says how long a list is.
- [Swipe row](registry/one-surface/swipe-row.tsx), `swipe-row`: A row you pull aside.

### Forms

- [Text field](registry/one-surface/text-field.tsx), `text-field`: One line of text.
- [Text area](registry/one-surface/text-area.tsx), `text-area`: Several lines of text.
- [Number field](registry/one-surface/number-field.tsx), `number-field`: A number to type or nudge, with plus and minus buttons, limits, and a unit.
- [Password field](registry/one-surface/password-field.tsx), `password-field`: A password you can show, with a Caps Lock notice and rules that tick off.
- [Code field](registry/one-surface/code-field.tsx), `code-field`: Boxes for a one-time code.
- [Select field](registry/one-surface/select-field.tsx), `select-field`: A form field that becomes its own list of options.
- [Search select](registry/one-surface/search-select.tsx), `search-select`: A field that becomes a search box over its own list.
- [Tag field](registry/one-surface/tag-field.tsx), `tag-field`: Short words or addresses that collect in the field.
- [Checkbox](registry/one-surface/checkbox.tsx), `checkbox`: A box to tick, with an optional detail line, error, and mixed state for groups.
- [Radio group](registry/one-surface/radio-group.tsx), `radio-group`: Two to six choices, all visible.
- [Switch](registry/one-surface/switch.tsx), `switch`: An on or off setting with an optional detail line.
- [Slider](registry/one-surface/slider.tsx), `slider`: A thick bar to pull, with the value shown above it.
- [Date picker](registry/one-surface/date-picker.tsx), `date-picker`: A field that becomes a calendar.
- [Date range](registry/one-surface/date-range.tsx), `date-range`: First and last day in one field.
- [File upload](registry/one-surface/file-upload.tsx), `file-upload`: Drop files or choose them.
- [Step form](registry/one-surface/step-form.tsx), `step-form`: A long form, one question at a time.
- [Signature pad](registry/one-surface/signature-pad.tsx), `signature-pad`: A quiet field that lights up from the spot where your pen lands.
- [Shortcut field](registry/one-surface/shortcut-field.tsx), `shortcut-field`: Press it, then press the keys.
- [Drag number](registry/one-surface/drag-number.tsx), `drag-number`: A number inside a sentence that grows while you drag it sideways.
- [Range with counts](registry/one-surface/range-with-counts.tsx), `range-with-counts`: A bright window over bars that show how many things sit at each value.
- [Ruler slider](registry/one-surface/ruler-slider.tsx), `ruler-slider`: A ruler that slides under a bright window.
- [Stretch slider](registry/one-surface/stretch-slider.tsx), `stretch-slider`: A thick bar that holds its own name and value, which change color at the moving edge.
- [Filter bar](registry/one-surface/filter-bar.tsx), `filter-bar`: A filter people read as a sentence: "3 invoices that are late from any customer in December".
- [Filter chips](registry/one-surface/filter-chips.tsx), `filter-chips`: Filters that grow into their own choices.
- [Rich text editor](registry/one-surface/rich-text-editor.tsx), `rich-text-editor`: Writing with bold, links, lists, headings, and quotes.
- [Field wrapper](registry/one-surface/field.tsx), `field`: Gives a control of your own the same label, hint, and error as every other field.
- [Multi select](registry/one-surface/multi-select.tsx), `multi-select`: Pick several from a list, and the field says them the way a person would: "Felix, Maya and 2 more".
- [Color picker](registry/one-surface/color-picker.tsx), `color-picker`: A field that takes on the color you point at, and names it.
- [Time picker](registry/one-surface/time-picker.tsx), `time-picker`: Pick an hour and it travels up to become the big time, then the same place offers the minutes.
- [Phone field](registry/one-surface/phone-field.tsx), `phone-field`: A phone number with its country inside the field.
- [Money field](registry/one-surface/money-field.tsx), `money-field`: An amount of money, written large, with its digits gliding apart as commas appear.
- [Mention field](registry/one-surface/mention-field.tsx), `mention-field`: A text field where @ grows a short list of people, and the one you pick travels into the text.
- [Address field](registry/one-surface/address-field.tsx), `address-field`: One line to search in that unfolds into a whole address, already filled in and easy to change.
- [Search field](registry/one-surface/search-field.tsx), `search-field`: A small button that becomes a full-width field in the line it already has, and counts what it finds.
- [Inline edit](registry/one-surface/inline-edit.tsx), `inline-edit`: Text you can change right where you read it, without it moving a pixel.
- [Rating](registry/one-surface/rating.tsx), `rating`: One to five, where the surface grows to your number and the large word above changes with it.

### Showing information

- [Headline number](registry/one-surface/headline-number.tsx), `headline-number`: One big number whose digits roll when it changes, with how it changed in words.
- [Status label](registry/one-surface/status-label.tsx), `status-label`: The state of one thing, as an icon and a word.
- [Person](registry/one-surface/person.tsx), `person`: A person with photo or initials, name, and detail.
- [Progress](registry/one-surface/progress.tsx), `progress`: How far along something is, or how much of a limit is used.
- [Data row](registry/one-surface/data-row.tsx), `data-row`: A list of items: who or what, a detail, a value, and actions.
- [Table](registry/one-surface/table.tsx), `table`: Rows to scan, compare, and sort.
- [Timeline](registry/one-surface/timeline.tsx), `timeline`: What happened, in order, with what is happening now and what comes next.
- [Event calendar](registry/one-surface/event-calendar.tsx), `event-calendar`: A month with events on it.
- [Empty state](registry/one-surface/empty-state.tsx), `empty-state`: Says plainly that nothing is here, and what to do next.
- [Loading](registry/one-surface/loading.tsx), `loading`: Holds the place of what is loading, in its shape.
- [Rolling number](registry/one-surface/rolling-number.tsx), `rolling-number`: A number whose digits roll to their new value.
- [Tree view](registry/one-surface/tree-view.tsx), `tree-view`: Folders and files.
- [Tree table](registry/one-surface/tree-table.tsx), `tree-table`: Amounts that come apart into what they are made of.
- [JSON viewer](registry/one-surface/json-viewer.tsx), `json-viewer`: Data that reads like a page and copies like code.
- [Code block](registry/one-surface/code-block.tsx), `code-block`: Code in color, ready to copy.
- [Key caps](registry/one-surface/key-caps.tsx), `key-caps`: Keyboard keys that go down when you press them for real.
- [Image compare](registry/one-surface/image-compare.tsx), `image-compare`: Two pictures with a line you drag.
- [Picture](registry/one-surface/picture.tsx), `picture`: A photo that holds its place, then sharpens.
- [Carousel](registry/one-surface/carousel.tsx), `carousel`: Things side by side, the current one at full size.
- [Card stack](registry/one-surface/card-stack.tsx), `card-stack`: A pile to go through one by one.
- [Countdown](registry/one-surface/countdown.tsx), `countdown`: Time until something, in words that fit how far away it is.
- [Reactions](registry/one-surface/reactions.tsx), `reactions`: Small answers to a message, drawn in ink.
- [Expandable text](registry/one-surface/expandable-text.tsx), `expandable-text`: A long text cut after a few lines.

### Charts

- [Line chart](registry/one-surface/line-chart.tsx), `line-chart`: One number over time, with the period before it.
- [Bar chart](registry/one-surface/bar-chart.tsx), `bar-chart`: Separate amounts side by side.
- [Ranked bars](registry/one-surface/ranked-bars.tsx), `ranked-bars`: Named things compared, biggest first, with the small ones added together.
- [Run history](registry/one-surface/run-history.tsx), `run-history`: The last runs of one thing as small bars.
- [Activity heatmap](registry/one-surface/activity-heatmap.tsx), `activity-heatmap`: A year of days as dots that grow with the amount.
- [Sparkline](registry/one-surface/sparkline.tsx), `sparkline`: A line or a few bars as tall as a word, with its number beside it.
- [Gauge](registry/one-surface/gauge.tsx), `gauge`: One number against its limit, inside a half ring.
- [Usage meter](registry/one-surface/usage-meter.tsx), `usage-meter`: How much of a plan is used, as one bar made of parts.
- [Share bar](registry/one-surface/share-bar.tsx), `share-bar`: Parts of a whole as one thick bar with their names on it.
- [Zoom chart](registry/one-surface/zoom-chart.tsx), `zoom-chart`: A line over a long time with a strip below it.
- [Stacked area](registry/one-surface/stacked-area.tsx), `stacked-area`: Parts that add up over time.
- [Slope chart](registry/one-surface/slope-chart.tsx), `slope-chart`: Before and after, one line per thing, with names at both ends.
- [Ridge chart](registry/one-surface/ridge-chart.tsx), `ridge-chart`: The same measure for several groups, as hills that stand in front of each other.
- [Stream chart](registry/one-surface/stream-chart.tsx), `stream-chart`: How a mix changes over time, flowing around the middle, with each name inside its band.
- [Square chart](registry/one-surface/square-chart.tsx), `square-chart`: A share people can count: 100 squares or people.
- [Treemap](registry/one-surface/treemap.tsx), `treemap`: Sizes as pieces of one surface.

### Getting around

- [Tabs](registry/one-surface/tabs.tsx), `tabs`: Large words that divide one page.
- [Segmented control](registry/one-surface/segmented-control.tsx), `segmented-control`: Two to four short choices in one pill.
- [Breadcrumbs](registry/one-surface/breadcrumbs.tsx), `breadcrumbs`: Where the page sits.
- [Pagination](registry/one-surface/pagination.tsx), `pagination`: Previous, next, and a page number that grows into every page.
- [Command search](registry/one-surface/command-search.tsx), `command-search`: A field that becomes its own results.
- [Sidebar](registry/one-surface/sidebar.tsx), `sidebar`: The main pages of an app, always in sight, with room for a workspace menu and who is signed in.
- [Top bar](registry/one-surface/top-bar.tsx), `top-bar`: Stays at the top.
- [App frame](registry/one-surface/app-frame.tsx), `app-frame`: Puts the sidebar, top bar, and page together.
- [Steps](registry/one-surface/steps.tsx), `steps`: Where you are in something with an end.
- [User menu](registry/one-surface/user-menu.tsx), `user-menu`: Your picture grows into your account.
- [Resizable panels](registry/one-surface/resizable-panels.tsx), `resizable-panels`: Two or three panels with a line to drag.
- [Scroll area](registry/one-surface/scroll-area.tsx), `scroll-area`: A list that scrolls inside a page and counts what you can't see yet.
- [Phone tab bar](registry/one-surface/phone-tab-bar.tsx), `phone-tab-bar`: The main pages of an app at the bottom of a phone.
- [Page outline](registry/one-surface/page-outline.tsx), `page-outline`: What is on a long page.

### Opening and telling

- [Detail panel](registry/one-surface/detail-panel.tsx), `detail-panel`: A row that grows into everything about itself, with its name and amount travelling up.
- [Expandable](registry/one-surface/expandable.tsx), `expandable`: A part of the page that opens in place.
- [Hint](registry/one-surface/hint.tsx), `hint`: A word that grows into its meaning (Hint), and an icon button that widens to say its name (HintButton).
- [Page message](registry/one-surface/page-message.tsx), `page-message`: A message in the page itself, with what to do about it.
- [Undo line](registry/one-surface/undo-line.tsx), `undo-line`: Stands where the thing was, with a few seconds to bring it back.
- [Announcement bar](registry/one-surface/announcement-bar.tsx), `announcement-bar`: One line of news at the top of a site.
- [Cookie choice](registry/one-surface/cookie-choice.tsx), `cookie-choice`: Asks about cookies once, with both answers equally easy to press.
- [Setup checklist](registry/one-surface/setup-checklist.tsx), `setup-checklist`: What is left to do before something is ready.
- [Growing card](registry/one-surface/growing-card.tsx), `growing-card`: A card that grows into its whole story right where it stands.
- [Unsaved changes bar](registry/one-surface/unsaved-changes-bar.tsx), `unsaved-changes-bar`: The save button of a long form.
- [Offline notice](registry/one-surface/offline-notice.tsx), `offline-notice`: Says calmly that the connection is gone and what is safe.
- [Reorder list](registry/one-surface/reorder-list.tsx), `reorder-list`: Rows people put in order by mouse, touch, or keyboard.

### Words in motion

- [Word swap](registry/one-surface/word-swap.tsx), `word-swap`: One word in a headline that changes.
- [Text morph](registry/one-surface/text-morph.tsx), `text-morph`: A label that turns into another one.
- [Text reveal](registry/one-surface/text-reveal.tsx), `text-reveal`: A heading or paragraph that appears once, when it comes into view.
- [Shimmer text](registry/one-surface/shimmer-text.tsx), `shimmer-text`: Says that something is being worked on.
- [Rolling words](registry/one-surface/rolling-words.tsx), `rolling-words`: Short facts, one after the other on one line.
- [Wave text](registry/one-surface/wave-text.tsx), `wave-text`: A big heading that hangs together like cloth.
- [Icon morph](registry/one-surface/icon-morph.tsx), `icon-morph`: One line icon that turns into another by moving and turning its own strokes: menu to close, play to pause, plus to check.
- [Title on scroll](registry/one-surface/title-on-scroll.tsx), `title-on-scroll`: A page whose large title shrinks into the bar at the top as you scroll.

### Blocks

- [Sign in](registry/one-surface/sign-in.tsx), `sign-in`: Signs in with an emailed code or a password, one question at a time in the same place.
- [Settings](registry/one-surface/settings.tsx), `settings`: Lays out a settings page: SettingsSection for a group, SettingRow for one setting.
- [Pricing](registry/one-surface/pricing.tsx), `pricing`: Plans side by side with one button.
- [Landing](registry/one-surface/landing.tsx), `landing`: The parts of a public page: Hero, Reasons, Quote, PageSection, Closing, and Footer.
- [Page header](registry/one-surface/page-header.tsx), `page-header`: The top of an app page.
- [Comparison table](registry/one-surface/comparison-table.tsx), `comparison-table`: You and two others, one thing after the other.
- [Contact section](registry/one-surface/contact-section.tsx), `contact-section`: A message written as one sentence with three blanks.
- [Questions](registry/one-surface/questions.tsx), `questions`: Questions people ask.
- [Logo strip](registry/one-surface/logo-strip.tsx), `logo-strip`: Names of customers or partners in one slow line.
- [Notification list](registry/one-surface/notification-list.tsx), `notification-list`: What happened, day by day.
- [Plan comparison](registry/one-surface/plan-comparison.tsx), `plan-comparison`: Every plan in full, with the answers in words.
- [Numbers band](registry/one-surface/numbers-band.tsx), `numbers-band`: Three or four numbers that share one line from edge to edge.
- [Not found](registry/one-surface/not-found.tsx), `not-found`: For an address that leads nowhere.
- [Newsletter](registry/one-surface/newsletter.tsx), `newsletter`: One line and one field, on top of the last mail you sent.

### For AI products

- [Chat box](registry/one-surface/chat-box.tsx), `chat-box`: A conversation.

### Templates

- [Scheduled jobs](registry/scheduled-jobs/screen.tsx), `template-scheduled-jobs`: A screen for everything that runs by itself, such as backups and syncs. What failed is the headline, and each row carries its last twenty runs. The reason, the log, and the retry grow out of the row that needs you.

## Good to know

- It needs React 19 and Tailwind 4.
- There is no modal dialog, on purpose. For a question that nobody may walk past, take one from another library.
- The pieces were used by keyboard in Chromium, and opened in Firefox and in the engine of Safari. Nobody has listened to all of them with a real screen reader yet, and real phones are untested. If something is wrong there, [an issue](https://github.com/phuctr2203/one-surface/issues) helps a lot.
- They are laid out from left to right.

## License

[MIT](LICENSE). Use the pieces in anything you build, and change them as you like.
