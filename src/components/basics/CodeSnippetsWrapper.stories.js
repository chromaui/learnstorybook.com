import React from 'react';
import { expect, waitFor, within } from 'storybook/test';
import { Highlight } from '@storybook/design-system';
import CodeSnippetsWrapper from './CodeSnippetsWrapper';

// The stories of the component this one is ported from: storybookjs/web,
// packages/ui/src/code-snippets-wrapper/wrapper.stories.tsx.

const sampleCode = (
  <pre>
    <code>{`import { Meta } from '@storybook/nextjs-vite';

export default { title: 'Button' } satisfies Meta;`}</code>
  </pre>
);

export default {
  component: CodeSnippetsWrapper,
  title: 'Basics/CodeSnippetsWrapper',
  parameters: { layout: 'padded' },
  args: {
    children: sampleCode,
    copy: 'npm install --save-dev @storybook/react',
    title: 'Button.stories.js',
  },
};

const rect = (element) => element.getBoundingClientRect();

export const Default = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const button = rect(canvas.getByRole('button', { name: 'Copy' }));
    const title = rect(canvas.getByText('Button.stories.js'));
    const code = rect(canvasElement.querySelector('pre'));

    // The copy button shares the title's row and never covers the code.
    await expect(button.bottom).toBeLessThanOrEqual(code.top);
    await expect(
      Math.abs((button.top + button.bottom) / 2 - (title.top + title.bottom) / 2)
    ).toBeLessThan(2);
    await expect(button.left).toBeGreaterThan(title.right);

    // Code that fits is not a tab stop of its own.
    await expect(canvasElement.querySelector('pre').parentElement).not.toHaveAttribute('tabindex');
  },
};

export const TypeScript = {
  args: { iconLanguage: 'ts', title: 'Button.stories.ts' },
};

export const Shell = {
  args: {
    iconLanguage: 'sh',
    title: 'Terminal',
    children: (
      <pre>
        <code>npx storybook@latest init</code>
      </pre>
    ),
  },
};

export const NoTitle = {
  args: { title: undefined },
};

export const NoIcon = {
  args: { iconLanguage: null },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('svg[data-language-icon]')).toBeNull();
  },
};

export const WithoutCopy = {
  args: { copy: undefined },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByRole('button', { name: 'Copy' })).toBeNull();
  },
};

export const WithOptions = {
  args: {
    options: <span style={{ fontSize: 12, color: '#64748b' }}>v8.0+</span>,
  },
};

export const WithTopAndBottom = {
  args: {
    top: <div style={{ fontSize: 14, fontWeight: 700 }}>Recommended setup</div>,
    bottom: (
      <div
        style={{
          borderTop: '1px solid #d4d4d8',
          padding: '8px 20px',
          fontSize: 12,
          color: '#64748b',
        }}
      >
        Tip: run with --quiet to suppress warnings.
      </div>
    ),
  },
};

export const LongLine = {
  args: {
    children: (
      <pre>
        <code>
          npx mcp-add --type http --url &quot;https://main--1234567890.chromatic.com/mcp&quot;
          --client-id &quot;cdf3737dff9d485485968e50b63fd8b4&quot; --scope project --name Storybook
          --and-some-more-flags-to-make-sure-this-line-is-wider-than-the-box
        </code>
      </pre>
    ),
  },
  play: async ({ canvasElement }) => {
    // A long line scrolls inside the box instead of widening it.
    const box = canvasElement.querySelector('pre').parentElement;
    await expect(box.scrollWidth).toBeGreaterThan(box.clientWidth);
    await expect(rect(box).right).toBeLessThanOrEqual(rect(canvasElement).right);

    // The keyboard can reach the box to scroll it, and screen readers know what it is.
    await waitFor(() => expect(box).toHaveAttribute('tabindex', '0'));
    await expect(
      within(canvasElement).getByRole('region', { name: 'Code of Button.stories.js' })
    ).toBe(box);
  },
};

const longCommand =
  'npx mcp-add --type http --url "https://main--1234567890.chromatic.com/mcp" --client-id "cdf3737dff9d485485968e50b63fd8b4" --scope project --name Storybook --and-more-flags';

// As in a chapter: the code is highlighted, and the highlighter makes its block focusable.
export const LongHighlightedLine = {
  args: {
    iconLanguage: 'sh',
    title: undefined,
    children: <Highlight>{`<pre><code class="language-sh">${longCommand}</code></pre>`}</Highlight>,
  },
  play: async ({ canvasElement }) => {
    const pre = canvasElement.querySelector('pre');
    await waitFor(() => expect(pre).toHaveAttribute('tabindex', '0'));

    // The scrolling box needs no tab stop of its own: focus on the code inside scrolls it.
    let box = pre.parentElement;
    while (getComputedStyle(box).overflowX !== 'auto') box = box.parentElement;
    await expect(box.scrollWidth).toBeGreaterThan(box.clientWidth);
    await expect(box).not.toHaveAttribute('tabindex');
    await expect(within(canvasElement).queryByRole('region')).toBeNull();
  },
};
