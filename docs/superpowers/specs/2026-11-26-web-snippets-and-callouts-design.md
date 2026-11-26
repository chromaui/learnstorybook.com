# Code snippets and callouts that match the Storybook docs

- Date: 2026-11-26
- Branch: `project/ai-ready-ds-guide`
- Status: approved 2026-11-26 and implemented, uncommitted. See [Outcome](#outcome-2026-11-26).
- Source of inspiration: `storybookjs/web`, `packages/ui` (`code-snippets-wrapper/`,
  `mdx/components/callout.tsx`) and `apps/frontpage/components/docs/mdx/code-snippets/tabs.tsx`

## Intent

Chapters should show code snippets and callouts that look and behave like the ones on
storybook.js.org/docs, so the tutorials and the docs read as one product. The AI-ready design
systems guide also needs callouts that carry a prompt the reader can copy.

## Goals

- Every code block in a chapter renders in the docs' snippet box: optional pill tabs, a title row
  with a language icon, the file name and an icon-only copy button, then the code.
- Tab groups render as pill tabs for every `key=value` group. The reader's choice per group is
  still shared across the site and remembered.
- Callouts have the docs' five variants (neutral, positive, info, warning, prompt), default icons,
  an optional title, and an optional action button that copies text or follows a link.
- The components keep the web package's prop names, so a later switch to a published package is
  mostly an import change.

## Non-goals

- Dark mode and analytics. This site has neither; the `copyEvent`, `snippetPath` and `event` props
  are left out.
- The `new-users` copy button variant, the language and package manager dropdowns, and the
  dismissible info banner under a snippet. Nothing here uses them.
- Changing syntax highlighting. Prism and its colours stay.
- Publishing a shared package from `storybookjs/web`. That is a separate task.

## Anti-goals

- Authors must not have to rewrite existing content. The 370 `<div class="aside">` blocks and all
  existing fences keep working as written.
- No loss of keyboard or screen reader support compared with today's tabs and copy button.

## Approaches

1. **Port into this repo with the same API (picked).** Copy the markup, icons and behaviour, and
   express the Tailwind classes as emotion styles with the same values. No cross-repo dependency.
   The two copies can drift until a shared package exists.
2. **Publish from web first, then install.** One source of truth, but it needs a build, analytics
   taken out of the components, `Tabs` moved into the package, a stylesheet without Tailwind's
   global reset, and an npm release workflow, all in another repo, before anything shows here.
3. **Link the package by path or git.** Dropped: Gatsby does not compile TypeScript from
   `node_modules`, and the analytics and global-reset problems remain.

Steve picked 1 on 2026-11-26, and pill tabs over dropdowns for every group.

## Design

### Components (`src/components/basics/`)

| Component             | Props (as in web unless noted)                                                                           | Notes                                                                                                                                 |
| --------------------- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `CodeSnippetsWrapper` | `children`, `copy`, `iconLanguage` (`'js' \| 'ts' \| 'sh' \| null`), `title`, `top`, `options`, `bottom` | Bordered, rounded box. Header on `#f8fafc`: `top` row, then a 48px title row. Code on white with 16px padding.                        |
| `Copy`                | `content` (string), `onClick`                                                                            | Icon-only ghost button. Copy icon turns into a check for 1s. Uses `copy-to-clipboard`.                                                |
| `Tabs`                | `tabs` (`{ id, title }[]`), `activeTab`, `onTabChange`                                                   | Outline pills, 28px tall. The active pill is filled slate with white text.                                                            |
| `Callout`             | `title`, `icon`, `variant`, `action`, `children`                                                         | `action` is `{ label, copy, labelOnSuccess?, icon?, iconOnSuccess? }` or `{ label, href }`. Copy flips the label to "Copied!" for 2s. |
| `CodeTabs` (existing) | `group`, `tabs`, `activeTab`, `onChange`                                                                 | Now composes `CodeSnippetsWrapper` and `Tabs`. Each tab carries `language`, `title`, `copy` and `html`.                               |

Language icons (JS, TS, shell) are copied from web. Copy, check and wand icons come from
`@storybook/icons`.

Callout variants, with web's light-mode values:

- neutral, positive, info: `#E3F2FF` background, `#AFDAFF` border. Info defaults to ℹ️.
- warning: orange-100 background, orange-200 border. Defaults to ⚠️.
- prompt: `#E3F2FF` background with the rotating blue-to-pink gradient border. Defaults to the wand
  icon.

### From markdown to components

Chapters are HTML strings, not MDX, so `ChapterBody` splits the string into segments and renders
each with a component, as it does for tab groups today.

**Fences.** One local remark plugin, `gatsby-remark-code-snippets`, replaces the three that shape
fences today (`gatsby-remark-code-tabs`, `gatsby-remark-code-titles` and
`gatsby-remark-code-buttons-with-diff-support`). It wraps every fence in a comment marker that
carries the fence's language, title, tab key and value, and the text to copy. Authoring syntax is
unchanged:

- `js:title=src/App.js` gives the title, `clipboard=false` removes the copy button;
- meta `key=value` puts adjacent fences in one tab group;
- a `diff` fence copies the resulting code, without removed lines and `+` prefixes.

React now owns the title row and the copy button, so the static button, its global
`copyToClipboard` function and the `.gatsby-code-*` styles go away.

**Callouts.** No plugin. The splitter finds `<div class="aside …">` and `<p class="aside …">` in
the HTML and renders each as a `Callout`:

```html
<div class="aside">Neutral, as every existing aside.</div>
<div class="aside warning" data-title="Breaking change">…</div>
<div class="aside prompt">Add stories for every state of the Button component.</div>
<div class="aside info" data-action-label="Open guide" data-action-href="/docs/…">…</div>
```

- The second class is the variant. Unknown or missing means neutral.
- `data-title` and `data-icon` set the title and icon.
- `data-action-label` with `data-action-copy` or `data-action-href` sets the action.
- A prompt callout with no action attributes gets a "Copy prompt" button that copies the callout's
  own text.

`.translation-aside` and `.TODO` are untouched.

### Accessibility

Web's `Tabs` are plain buttons. Here the pills keep today's `tablist` roles, roving focus and arrow
key navigation. The copy button announces "Copied" to screen readers and keeps focus.

### Scope of the visual change

Every chapter of every guide changes: all code blocks get the new box and all asides turn from
grey to the neutral blue. Chromatic will flag every chapter story; that is expected.

## Calls made by Claude, not agreed in conversation

- Merging the three fence plugins into one, and dropping the `gatsby-remark-code-titles`
  dependency.
- Fences without a language also get the box and a copy button (today they get neither).
- `title` on a callout is plain text. Web runs it through `snarkdown` for inline markdown; adding
  that dependency for a rarely used prop did not seem worth it.
- `data-*` attribute names for callout options.
- When a fence's language has no icon (for example `diff`), the icon is picked from the title's
  file extension, else none.
- Adding `@storybook/icons` and `copy-to-clipboard` as direct dependencies. Both are already
  installed through other packages.

## Left to the builder

- Exact emotion styles, as long as sizes and colours match web's light theme.
- How the splitter is structured and named, and whether a callout's body may itself contain
  fences.

## Verification

- `yarn test`: plugin tests (titles, copy text, diff, tab grouping) and splitter tests (fences,
  groups, callouts, nested divs).
- Stories with play functions for `Copy`, `Tabs`, `CodeTabs`, `Callout` and `ChapterBody`.
- `yarn lint` and `yarn format:check`.
- Browser check of the get-started chapter of the AI-ready design systems guide and one chapter of
  Intro to Storybook, next to the docs site.

## Outcome (2026-11-26)

Built as designed, with these differences:

- **The chapter is split when the site is built, not in the browser.** `gatsby-node.js` adds a
  `segments` field to each chapter and `ChapterBody` takes `segments` instead of `html`. The
  splitter (`src/lib/chapterSegments.js`) parses the HTML with `htmlparser2`, so it is kept out of
  what readers download. After changing the splitter itself, run `yarn clean`: Gatsby caches query
  results.
- **Fences and asides nested in other HTML keep their surroundings.** A review against all chapters
  found that cutting the HTML string broke the Arabic chapters (`<div style="direction: rtl">`),
  `<details>` blocks and lists holding a fence. Elements around a fence or aside are now kept as
  elements, each child split in turn.
- **Asides are found however the class attribute is written** (`class = "aside"`, single quotes,
  upper case).
- **Callout action colours are one shade darker than web's** (blue-700 label, blue-700/800 link
  button), because web's values fall short of 4.5:1 contrast on the callout background.
- **A prompt callout keeps a custom label**: `data-action-label` alone renames its copy button.
- **Two tabs with the same value in one group fail the build**, like two keys on one fence.
- New dependencies: `@storybook/icons`, `copy-to-clipboard`, `htmlparser2`, `html-react-parser`
  (the last two at build time and in Storybook only). Removed: `gatsby-remark-code-titles`.

Left for later: copy text is carried twice in page data (in the marker and in the code), pill
hover contrast is 4.1:1 as on web, and Prism's token colours sit just under 4.5:1 on white.
