import React from 'react';
import { styled } from '@storybook/theming';
import { expect, userEvent, within } from 'storybook/test';
import { chapterFormatting } from '../../../styles/formatting';
import { splitChapter } from '../../../lib/chapterSegments';
import ChapterBody from './ChapterBody';

// The chapter screen's content column, so prose, code blocks and callouts look as they do on
// the site.
const Content = styled.div`
  ${chapterFormatting};
  max-width: 800px;
  margin: 0 auto;
`;

// Chapters are split into segments when the site is built (the `segments` field gatsby-node.js
// adds); the stories split their HTML the same way.
//
// What gatsby-transformer-remark produces for a fence once plugins/gatsby-remark-code-snippets
// has marked it up: its metadata in a comment, then the code block.
const fence = (code, { language = 'sh', title = null, tab = null, copy = code } = {}) => {
  const metadata = encodeURIComponent(JSON.stringify({ language, title, copy, tab })).replace(
    /-/g,
    '%2D'
  );
  const escaped = code.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  return `<!--code-snippet:${metadata}--><pre><code class="language-${language}">${escaped}\n</code></pre><!--/code-snippet-->`;
};

const tabbedSnippet = (group, commands) =>
  `<!--code-tabs:${group}-->\n${Object.entries(commands)
    .map(([tab, command]) => fence(command, { tab }))
    .join('\n')}\n<!--/code-tabs-->`;

// Tabbed snippets as written in content/ai-ready-design-systems/react/en/get-started.md.
const install = tabbedSnippet('packageManager', {
  npm: 'npx storybook init',
  pnpm: 'pnpx --allow-build=esbuild storybook init',
  yarn: 'yarn exec storybook init',
});
const skills = tabbedSnippet('packageManager', {
  npm: 'npx skills add storybookjs/skills --yes',
  pnpm: 'pnpx --allow-build=esbuild skills add storybookjs/skills --yes',
  yarn: 'yarn exec skills add storybookjs/skills --yes',
});

const html = `<p>If you don't use Storybook yet, you can install it with the following command:</p>
${install}
<p>As the install progresses, Storybook will offer to install its skills for you. If you want to install skills for another agent later, you can use <a href="https://github.com/vercel-labs/skills">the <code>skills</code> package</a>:</p>
${skills}
<div class="aside">
💡 The following frameworks support Storybook's AI features: Angular, React, Vue, Svelte, SolidJS and <a href="https://astro.build">Astro</a>. Run <code>storybook upgrade</code> to get the latest.
</div>
<h2>Plain and titled fences</h2>
<p>A plain fence has no title:</p>
${fence('git init')}
<p>A fence with a title shows it next to its language icon:</p>
${fence("export default { stories: ['../src/**/*.stories.js'] };", {
  language: 'js',
  title: '.storybook/main.js',
})}
<p>A diff copies the resulting code and borrows the icon of the file it changes:</p>
${fence('-const a = 1;\n+const a = 2;\n export default a;', {
  language: 'diff',
  title: 'src/a.ts',
  copy: 'const a = 2;\n export default a;',
})}
<h2>Callouts</h2>
<div class="aside info">
<p>An info callout, with <a href="https://storybook.js.org">a link</a>.</p>
</div>
<div class="aside warning" data-title="Breaking change">
<p>This API was removed in 9.0. Update your imports and run the codemod.</p>
</div>
<div class="aside positive" data-icon="✅" data-action-label="Open guide" data-action-href="https://storybook.js.org/docs">
<p>Your Storybook is published.</p>
</div>
<div class="aside prompt">
<p>Add stories for every state of the <code>&lt;Button&gt;</code> component &amp; run them.</p>
</div>
<div class="aside">

<p>A callout can hold a snippet:</p>
${fence('npx storybook doctor')}
</div>
<h3>A smaller heading</h3>
${fence('ls')}
<p>And that is the end of the chapter.</p>`;

export default {
  component: ChapterBody,
  title: 'Screens/ChapterScreen/ChapterBody',
  decorators: [(story) => <Content>{story()}</Content>],
  args: { segments: splitChapter(html) },
  // Each story starts from a clean slate, whatever an earlier story saved.
  beforeEach: () => {
    window.localStorage.clear();
  },
};

const Story = (args) => <ChapterBody {...args} />;

export const Default = Story.bind({});

export const PlainHtml = Story.bind({});
PlainHtml.args = {
  segments: splitChapter(`<p>No snippets or callouts here.</p>`),
};

export const GroupsStayInSync = Story.bind({});
GroupsStayInSync.play = async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  const [firstYarn] = canvas.getAllByRole('tab', { name: 'yarn' });
  await userEvent.click(firstYarn);

  const yarnTabs = canvas.getAllByRole('tab', { name: 'yarn' });
  await expect(yarnTabs).toHaveLength(2);
  yarnTabs.forEach((tab) => expect(tab).toHaveAttribute('aria-selected', 'true'));
  const panels = canvas.getAllByRole('tabpanel');
  await expect(panels[0]).toHaveTextContent('yarn exec storybook init');
  await expect(panels[1]).toHaveTextContent('yarn exec skills add');

  // The choice is what the next chapter, and the next visit, start from.
  await expect(window.localStorage.getItem('learnstorybook.codeTabs.packageManager')).toBe('yarn');
};

const rect = (element) => element.getBoundingClientRect();

// Highlighting splits code into tokens, so code blocks are found by their whole text.
const codeBlock = (canvasElement, text) =>
  [...canvasElement.querySelectorAll('pre')].find((pre) => pre.textContent.includes(text));

// The snippet box around a code block: its bordered ancestor.
const snippetBox = (pre) => {
  let element = pre;
  while (getComputedStyle(element).borderTopWidth !== '1px') element = element.parentElement;
  return element;
};

export const EveryFenceIsASnippet = Story.bind({});
EveryFenceIsASnippet.play = async ({ canvasElement }) => {
  const canvas = within(canvasElement);

  // One copy button per snippet box: two tab groups and five fences.
  const buttons = canvas.getAllByRole('button', { name: 'Copy' });
  await expect(buttons).toHaveLength(7);

  // Titles and language icons come from the fence.
  await expect(canvas.getByText('.storybook/main.js')).toBeVisible();
  await expect(canvas.getByText('src/a.ts')).toBeVisible();
  await expect(canvasElement.querySelectorAll('svg[data-language-icon="js"]')).toHaveLength(1);
  await expect(canvasElement.querySelectorAll('svg[data-language-icon="ts"]')).toHaveLength(1);

  // The code is highlighted, and no marker shows.
  await expect(canvasElement.querySelector('pre .token')).toBeInTheDocument();
  await expect(canvasElement).not.toHaveTextContent(/code-snippet|code-tabs/);
};

export const AsidesAreCallouts = Story.bind({});
AsidesAreCallouts.play = async ({ canvasElement }) => {
  const canvas = within(canvasElement);

  // Links and inline code keep the chapter's styles inside a callout.
  const link = canvas.getByRole('link', { name: 'Astro' });
  await expect(getComputedStyle(link).textDecorationLine).toBe('none');
  await expect(canvas.getByText('storybook upgrade')).toHaveStyle({ borderRadius: '4px' });

  await expect(canvas.getByText('Breaking change')).toBeVisible();
  await expect(canvas.getByRole('link', { name: 'Open guide' })).toHaveAttribute(
    'href',
    'https://storybook.js.org/docs'
  );
  await expect(canvasElement.querySelectorAll('[data-callout-icon]')).toHaveLength(4);

  // A prompt offers its own text to copy.
  await userEvent.click(canvas.getByRole('button', { name: 'Copy prompt' }));
  await expect(await canvas.findByRole('button', { name: 'Copied!' })).toBeInTheDocument();

  // A snippet inside a callout is a snippet like any other.
  const nested = codeBlock(canvasElement, 'npx storybook doctor');
  const callout = canvas.getByText('A callout can hold a snippet:').closest('.aside');
  await expect(callout).toContainElement(nested);
  // It fills the callout, and its code is not styled as inline code.
  await expect(rect(snippetBox(nested)).width).toBeGreaterThan(rect(callout).width - 4);
  await expect(nested.querySelector('code')).toHaveStyle({ backgroundColor: 'rgba(0, 0, 0, 0)' });
};

// Prose is split at every snippet and callout; the gaps must not show where.
export const SpacingAroundSnippets = Story.bind({});
SpacingAroundSnippets.play = async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  const boxOf = (text) => rect(snippetBox(codeBlock(canvasElement, text)));

  // A paragraph is one text line's margin away from the snippets on either side.
  const paragraph = rect(
    canvas.getByText('A fence with a title shows it next to its language icon:')
  );
  await expect(Math.round(paragraph.top - boxOf('git init').bottom)).toBe(24);
  await expect(Math.round(boxOf('export default { stories').top - paragraph.bottom)).toBe(24);

  // A section heading keeps its distance from a snippet or callout above it...
  const callouts = rect(canvas.getByRole('heading', { name: 'Callouts' }));
  await expect(callouts.top - boxOf('export default a').bottom).toBeGreaterThanOrEqual(40);

  // ...and stays close to the snippet it introduces.
  const smaller = rect(canvas.getByRole('heading', { name: 'A smaller heading' }));
  await expect(boxOf('ls').top - smaller.bottom).toBeLessThanOrEqual(12);
};

// Fences and asides that authors wrapped in other HTML stay where they were written.
export const SnippetsInsideOtherHtml = Story.bind({});
SnippetsInsideOtherHtml.args = {
  segments: splitChapter(`<p>Create the file:</p>
<details>
  <summary>Click to expand and see the full file</summary>
${fence('export const styles = {};', { language: 'js', title: 'src/constants/globalStyles.js' })}
</details>
<div style="direction: rtl">
<p>نص عربي قبل الشيفرة.</p>
<div style="direction: ltr">
${fence('npx degit chromaui/intro-storybook-react-template taskbox')}
</div>
<h2>عنوان</h2>
<div class="aside">ملاحظة داخل النص العربي.</div>
<p>نص عربي بعد الشيفرة.</p>
</div>
<ol>
<li>
<p>Install it:</p>
${fence('yarn add chromatic')}
</li>
<li>Run it.</li>
</ol>
<p>Done.</p>`),
};
SnippetsInsideOtherHtml.play = async ({ canvasElement }) => {
  const canvas = within(canvasElement);

  // The disclosure still hides its file until it is opened.
  const details = canvasElement.querySelector('details');
  const summary = canvas.getByText('Click to expand and see the full file');
  await expect(summary.parentElement).toBe(details);
  const hidden = codeBlock(canvasElement, 'export const styles');
  await expect(details).toContainElement(hidden);
  await expect(hidden).not.toBeVisible();
  await userEvent.click(summary);
  await expect(hidden).toBeVisible();

  // Right-to-left text stays right-to-left after its left-to-right code.
  const code = codeBlock(canvasElement, 'npx degit');
  await expect(getComputedStyle(code).direction).toBe('ltr');
  const after = canvas.getByText('نص عربي بعد الشيفرة.');
  await expect(getComputedStyle(after).direction).toBe('rtl');
  await expect(getComputedStyle(canvas.getByText('ملاحظة داخل النص العربي.')).direction).toBe(
    'rtl'
  );
  await expect(getComputedStyle(canvas.getByText('Done.')).direction).toBe('ltr');

  // A list with a snippet in one item is still one list, numbered through.
  const items = canvas.getAllByRole('listitem');
  await expect(items).toHaveLength(2);
  const inItem = codeBlock(canvasElement, 'yarn add chromatic');
  await expect(items[0]).toContainElement(inItem);
  await expect(inItem.querySelector('code')).toHaveStyle({ backgroundColor: 'rgba(0, 0, 0, 0)' });
  await expect(items[0].parentElement).toBe(items[1].parentElement);
  await expect(items[0].parentElement.tagName).toBe('OL');
};
