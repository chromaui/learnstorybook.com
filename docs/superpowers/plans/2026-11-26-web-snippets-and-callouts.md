# Web-style code snippets and callouts: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Chapter code blocks and asides render with ports of the Storybook docs' `CodeSnippetsWrapper`, pill `Tabs` and `Callout`.

**Architecture:** One remark plugin wraps every fence in a comment marker carrying its metadata. A splitter turns chapter HTML into html, snippet, tabs and callout segments. `ChapterBody` renders each segment with a ported component; prose and highlighted code stay HTML strings inside the design system's `Highlight`.

**Tech Stack:** Gatsby 5, React 18, emotion through `@storybook/theming`, Prism through `@storybook/design-system`, `node --test`, Storybook 10 play functions.

**Spec:** `docs/superpowers/specs/2026-11-26-web-snippets-and-callouts-design.md`

## Global Constraints

- Run every yarn command with Node 24 first on `PATH`:
  `export PATH=/home/steve/.local/share/fnm/node-versions/v24.15.0/installation/bin:$PATH COREPACK_ENABLE_DOWNLOAD_PROMPT=0`.
- Never use `git stash`. Leave the uncommitted edits under `content/` alone. Commit only when Steve asks.
- Authoring syntax is unchanged: `lang:title=…&clipboard=false`, meta `key=value`, `<div class="aside">`.
- Prop names follow web: `copy`, `iconLanguage`, `title`, `top`, `options`, `bottom`; `tabs`, `activeTab`, `onTabChange`; `title`, `icon`, `variant`, `action`.
- Light-mode values from web. Box border `#d4d4d8`, header `#f8fafc`, code on `#fff`, radius 4px, title row 48px, text 14px. Pills 28px tall, `#71717a` on `#d4d4d8` border, hover `#1778E9`, active `#64748b` filled with white text. Callout `#E3F2FF` / `#AFDAFF`; warning `#ffedd5` / `#fed7aa`; prompt gradient `rgb(71 145 255)` to `rgb(255 71 133)`, 8s rotation.
- No analytics props, no dark mode, no dropdowns.
- Storybook for this repo runs from the `storybook-6016` launch entry.

## Review Focus

1. A heading or paragraph right after a code block. Prose is now split at every fence, so `h2:not(:first-child)` and `p:only-of-type` in `chapterFormatting` see segment edges. Spacing must match today's chapters (Task 5, browser check on an Intro to Storybook chapter).
2. Copy text containing `--`, quotes, backticks, `$`, `<` and `>`. It travels inside an HTML comment and must come back byte for byte (Task 1 and Task 2 tests).
3. An aside that contains another `<div>`, or a fence. The callout must end at its own closing tag (Task 2 tests).
4. Odd info strings already in content: `json::clipboard=false`, `diff:title= path` and bare fences. They must render a box and not throw (Task 1 tests).
5. A prompt callout whose text holds inline code and entities (`&lt;`, `&amp;`). The copied prompt is the visible text (Task 2 test).

---

### Task 1: `gatsby-remark-code-snippets` plugin

**Files:**

- Create: `plugins/gatsby-remark-code-snippets/{index.js,index.test.js,package.json}`
- Delete: `plugins/gatsby-remark-code-tabs/`, `plugins/gatsby-remark-code-buttons-with-diff-support/`, `plugins/code-block-markup.test.js`
- Modify: `gatsby-config.js` (one plugin in place of three), `package.json` (drop `gatsby-remark-code-titles`), `.storybook/preview.js` (drop `installCopyButtons`)

**Interfaces:**

- Produces, per fence: `<!--code-snippet:ENC-->` fence `<!--/code-snippet-->`, where `ENC` is `encodeURIComponent(JSON.stringify({ language, title, copy, tab }))` with every `-` written as `%2D`. `language` and `title` are strings or `null`; `copy` is the text to copy or `null` when `clipboard=false`; `tab` is the meta value or `null`.
- Produces, per run of adjacent fences sharing a meta key: `<!--code-tabs:KEY-->` … `<!--/code-tabs-->` around their snippet markers, `KEY` URI-encoded.
- Leaves `node.lang` as the bare language and removes `node.meta`.

- [ ] Port the tab grouping tests from the old tabs plugin and the diff test from the old buttons plugin to the new marker format. Add tests: a bare fence gets a marker with `language: null`; `js:title=src/App.js` gives `title: 'src/App.js'` and `node.lang === 'js'`; `clipboard=false` gives `copy: null`; `json::clipboard=false` and `diff:title=` with meta `src/a.ts` do not throw; copy text `npm i --save-dev "a" \`b\` $c <d>`round-trips through`decodeURIComponent`+`JSON.parse`; a fence with two meta keys throws.
- [ ] Run `yarn test`; the new tests fail.
- [ ] Implement. Diff copy text: drop lines starting with `-`, strip the leading `+` from added lines.
- [ ] Run `yarn test`; plugin tests pass.

### Task 2: chapter splitter

**Files:**

- Create: `src/lib/chapterSegments.js`, `src/lib/chapterSegments.test.js`, `src/lib/iconLanguage.js`, `src/lib/iconLanguage.test.js`
- Delete: `src/lib/codeTabs.js`, `src/lib/codeTabs.test.js`

**Interfaces:**

- Consumes: Task 1's markers.
- Produces `splitChapter(html: string): Segment[]` where a segment is one of
  `{ type: 'html', html }`,
  `{ type: 'snippet', language, title, copy, html }`,
  `{ type: 'tabs', group, tabs: Array<{ id, language, title, copy, html }> }`,
  `{ type: 'callout', variant, title, icon, action, text, children: Segment[] }`.
  `variant` is one of `neutral | positive | info | warning | prompt`, defaulting to `neutral`. `action` is `{ label, copy }`, `{ label, href }` or `null`, read from `data-action-label`, `data-action-copy`, `data-action-href`. `text` is the callout's visible text with tags removed and entities decoded.
- Produces `pickActiveTab(tabs, preferred)`, moved unchanged.
- Produces `iconLanguageFor(language, title): 'js' | 'ts' | 'sh' | null`: web's `languageMap` first (`js jsx javascript json jsonc mdx` → js; `ts tsx typescript` → ts; `sh shell bash html md yaml` → sh), then the title's extension (`js jsx mjs cjs` → js; `ts tsx mts cts` → ts), else `null`.

- [ ] Write tests through the real plugin (remark → HTML → `splitChapter`), as `codeTabs.test.js` does today: plain html is one segment; a fence becomes a snippet segment with its metadata and no marker text; a tab group keeps ids, order and per-tab copy text; empty prose between segments is dropped; `<div class="aside">`, `<p class="aside">`, `aside warning`, `data-title`, `data-icon` and the action attributes map as specified; an aside holding a nested `<div>` ends at its own closing tag; an aside holding a fence has a snippet in `children`; `class="translation-aside"` is not a callout; an unterminated aside or marker leaves the rest as html; `text` of `Use <code>&lt;Button&gt;</code> &amp; go` is `Use <Button> & go`. Add the `iconLanguageFor` table as tests.
- [ ] Run `yarn test`; fails.
- [ ] Implement.
- [ ] Run `yarn test`; all pass.

### Task 3: snippet components

**Files:**

- Create: `src/components/basics/CodeSnippetsWrapper.js` (+ `.stories.js`), `Copy.js` (+ `.stories.js`), `Tabs.js` (+ `.stories.js`), `CodeSnippetIcons.js`, `CodeSnippet.js`
- Modify: `src/components/basics/CodeTabs.js`, `CodeTabs.stories.js`, `package.json` (add `@storybook/icons`, `copy-to-clipboard`)

**Interfaces:**

- `CodeSnippetsWrapper({ children, copy, iconLanguage = 'js', title, top, options, bottom })`.
- `Copy({ content: string, onClick? })`: accessible name `Copy`, then `Copied` for 1000ms; `aria-live="polite"`.
- `Tabs({ tabs: Array<{ id, title }>, activeTab, onTabChange, label?, baseId? })`: `role="tablist"`, roving tabindex, ArrowLeft/ArrowRight/Home/End wrap as `CodeTabs` does today. With `baseId`, tab `i` has id `${baseId}-tab-${i}` and controls `${baseId}-panel-${i}`.
- `CodeSnippet({ language, title, copy, html })`: wrapper around `<Highlight>{html}</Highlight>`.
- `CodeTabs({ group, tabs: Array<{ id, label?, language, title, copy, html }>, activeTab, onChange })`: wrapper with `top={<Tabs/>}`; title, icon and copy follow the active tab; every panel is rendered and inactive ones are `hidden`.

- [ ] Write stories with play functions. `Copy`: click shows `Copied`, then reverts. `Tabs`: click and keyboard. `CodeTabs`: keep `ClickingATab`, `KeyboardNavigation`, `TabOrder`; replace the placement stories with one asserting the copy button sits in the title row and the title follows the active tab.
- [ ] Implement, with JS/TS/shell icons copied from web's `code-snippets-wrapper/icons.tsx`.
- [ ] Open each story in Storybook on port 6016; play functions pass.

### Task 4: Callout

**Files:**

- Create: `src/components/basics/Callout.js`, `Callout.css` (the `@property`, keyframes and gradient class), `Callout.stories.js`

**Interfaces:**

- `Callout({ title, icon, variant = 'neutral', action, children })`. `action` is `{ label, copy, labelOnSuccess = 'Copied!', icon = 'copy', iconOnSuccess = 'check' }` or `{ label, href, icon? }`. Success state lasts 2000ms. Default icons: info `ℹ️`, warning `⚠️`, prompt `WandIcon` at 20px. The icon is hidden below 768px.

- [ ] Port web's `callout.stories.tsx` stories and play functions (minus `event`).
- [ ] Implement.
- [ ] Open each story on port 6016; play functions pass.

### Task 5: wire `ChapterBody`

**Files:**

- Modify: `src/components/screens/ChapterScreen/ChapterBody.js`, `ChapterBody.stories.js`, `src/styles/formatting.js`

**Interfaces:**

- Consumes: `splitChapter`, `pickActiveTab`, `CodeSnippet`, `CodeTabs`, `Callout`.
- A prompt callout without an action gets `{ label: 'Copy prompt', copy: segment.text }`.
- Callout children render inside `<div class="aside">` so the existing `.aside a` and `.aside code` rules still apply.

- [ ] Update `ChapterBody.stories.js` to the new markers, add an aside of each variant, and keep `GroupsStayInSync`.
- [ ] Render segments recursively. Remove the `.gatsby-code-*` rules and the `.aside` box rule from `formatting.js`. Restore heading and paragraph margins at segment edges (Review Focus 1).
- [ ] `yarn test`, `yarn lint`, `yarn format:check` pass.
- [ ] Browser check on the dev site: the get-started chapter of AI-ready design systems, and one Intro to Storybook chapter with titled, diff and plain fences and several asides. Compare spacing with the same chapter before the change.
