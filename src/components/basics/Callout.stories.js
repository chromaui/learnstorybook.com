import React from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import Callout from './Callout';

// The stories of the component this one is ported from: storybookjs/web,
// packages/ui/src/mdx/components/callout.stories.tsx.

export default {
  component: Callout,
  title: 'Basics/Callout',
  parameters: { layout: 'padded' },
  args: {
    children: 'This is a callout message that gives the reader useful context.',
  },
};

const iconOf = (canvasElement) => canvasElement.querySelector('[data-callout-icon]');

export const Neutral = {
  args: { variant: 'neutral' },
  play: async ({ canvasElement }) => {
    await expect(iconOf(canvasElement)).toBeNull();
  },
};

export const Positive = {
  args: { variant: 'positive', icon: '✅' },
};

export const Info = {
  args: { variant: 'info' },
  play: async ({ canvasElement }) => {
    await expect(iconOf(canvasElement)).toHaveTextContent('ℹ️');
    // Decorative: the variant's default icon is not read out.
    await expect(iconOf(canvasElement)).toHaveAttribute('aria-hidden', 'true');
  },
};

export const Prompt = {
  args: {
    variant: 'prompt',
    children: 'Use this prompt with your AI assistant to scaffold a Storybook.',
    action: {
      label: 'Copy prompt',
      copy: 'Set up Storybook in this project with sensible defaults.',
    },
  },
  play: async ({ canvasElement }) => {
    await expect(iconOf(canvasElement).querySelector('svg')).toBeInTheDocument();
    await expect(
      within(canvasElement).getByRole('button', { name: 'Copy prompt' })
    ).toBeInTheDocument();
  },
};

export const Warning = {
  args: { variant: 'warning' },
  play: async ({ canvasElement }) => {
    await expect(iconOf(canvasElement)).toHaveTextContent('⚠️');
  },
};

export const WithTitle = {
  args: {
    variant: 'info',
    title: 'Heads up',
    children: 'Something important to read.',
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText('Heads up')).toBeVisible();
  },
};

export const WithCustomIcon = {
  args: { icon: '🤖', children: 'AI-generated content ahead.' },
  play: async ({ canvasElement }) => {
    await expect(iconOf(canvasElement)).toHaveTextContent('🤖');
  },
};

export const WithJsxChildren = {
  args: {
    variant: 'info',
    children: (
      <p>
        You can pass <strong>JSX</strong> as children, including{' '}
        <a href="https://storybook.js.org">links</a>.
      </p>
    ),
  },
};

export const WithCopyAction = {
  args: {
    icon: '🤖',
    children: 'Use this prompt with your AI assistant to scaffold a Storybook.',
    action: {
      label: 'Copy prompt',
      copy: 'Set up Storybook in this project with sensible defaults.',
    },
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    await step('clicking swaps to labelOnSuccess', async () => {
      await userEvent.click(canvas.getByRole('button', { name: 'Copy prompt' }));
      await expect(await canvas.findByRole('button', { name: 'Copied!' })).toBeInTheDocument();
    });
    await step('label reverts after the success window', async () => {
      await waitFor(
        async () => {
          await expect(canvas.getByRole('button', { name: 'Copy prompt' })).toBeInTheDocument();
        },
        { timeout: 3000 }
      );
    });
  },
};

export const WithCopyActionOverrides = {
  args: {
    icon: '🤖',
    children: 'Use this prompt with your AI assistant to scaffold a Storybook.',
    action: {
      label: 'Copy command',
      labelOnSuccess: 'Got it!',
      icon: 'check',
      iconOnSuccess: 'copy',
      copy: 'storybook init',
    },
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    await step('button starts with overridden label', async () => {
      await expect(canvas.getByRole('button', { name: 'Copy command' })).toBeInTheDocument();
    });
    await step('clicking shows overridden labelOnSuccess', async () => {
      await userEvent.click(canvas.getByRole('button', { name: 'Copy command' }));
      await expect(await canvas.findByRole('button', { name: 'Got it!' })).toBeInTheDocument();
    });
    await step('label reverts after the success window', async () => {
      await waitFor(
        async () => {
          await expect(canvas.getByRole('button', { name: 'Copy command' })).toBeInTheDocument();
        },
        { timeout: 3000 }
      );
    });
  },
};

export const WithLinkAction = {
  args: {
    variant: 'info',
    children: 'Read the migration guide before upgrading.',
    action: {
      label: 'Open guide',
      href: 'https://storybook.js.org/docs/migration-guide',
    },
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('link', { name: 'Open guide' })).toHaveAttribute(
      'href',
      'https://storybook.js.org/docs/migration-guide'
    );
  },
};

export const LongContent = {
  args: {
    variant: 'warning',
    title: 'Breaking change',
    children:
      'This API was removed in 9.0. To migrate, update your imports to use the new package and run the codemod. The codemod handles most cases automatically but you should review your test files manually.',
    action: {
      label: 'Copy codemod',
      copy: 'npx storybook@latest migrate',
    },
  },
};

// In a narrow column the content keeps its width and the action wraps under it.
export const NarrowColumn = {
  ...LongContent,
  decorators: [(story) => <div style={{ maxWidth: 360 }}>{story()}</div>],
};
