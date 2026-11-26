import React, { useState } from 'react';
import PropTypes from 'prop-types';
import { styled } from '@storybook/theming';
import { action } from 'storybook/actions';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { chapterFormatting } from '../../styles/formatting';
import CodeTabs from './CodeTabs';

// The chapter's content styles, which code blocks inherit on the site.
const Content = styled.div`
  ${chapterFormatting};
`;

// A tab as src/lib/chapterSegments.js reads it out of a chapter: the fence's metadata and its
// rendered code.
const tab = (id, command, extra = {}) => ({
  id,
  language: 'sh',
  title: null,
  copy: command,
  html: `<pre><code class="language-sh">${command}</code></pre>`,
  ...extra,
});

const packageManagerTabs = [
  tab('npm', 'npx storybook init'),
  tab('pnpm', 'pnpm dlx storybook init'),
  tab('yarn', 'yarn dlx storybook init'),
];

export default {
  component: CodeTabs,
  title: 'Basics/CodeTabs',
  decorators: [(story) => <Content>{story()}</Content>],
  args: {
    group: 'packageManager',
    tabs: packageManagerTabs,
  },
};

// The component is controlled, like a form field: the chapter decides the active tab from the
// reader's saved preference. The story holds that state itself.
function Controlled({ activeTab: initial, onChange, ...args }) {
  const [activeTab, setActiveTab] = useState(initial);
  return (
    <CodeTabs
      {...args}
      activeTab={activeTab}
      onChange={(id) => {
        setActiveTab(id);
        onChange(id);
      }}
    />
  );
}

Controlled.propTypes = {
  activeTab: PropTypes.string,
  onChange: PropTypes.func.isRequired,
};

const Story = (args) => <Controlled {...args} onChange={action('onChange')} />;

export const Default = Story.bind({});
Default.args = { activeTab: 'npm' };

export const SecondTabActive = Story.bind({});
SecondTabActive.args = { activeTab: 'pnpm' };

export const WithCodeTitles = Story.bind({});
WithCodeTitles.args = {
  group: 'language',
  activeTab: 'js',
  tabs: [
    tab('js', 'export default { stories: [] };', { language: 'js', title: '.storybook/main.js' }),
    tab('ts', 'export default { stories: [] } satisfies StorybookConfig;', {
      language: 'ts',
      title: '.storybook/main.ts',
    }),
  ],
};

export const WithLabels = Story.bind({});
WithLabels.args = {
  group: 'framework',
  activeTab: 'react',
  tabs: [
    tab('react', 'npx create-react-app', { label: 'React' }),
    tab('react-native', 'npx react-native init', { label: 'React Native' }),
  ],
};

export const WithoutCopy = Story.bind({});
WithoutCopy.args = {
  activeTab: 'npm',
  tabs: packageManagerTabs.map((item) => ({ ...item, copy: null })),
};

export const UnknownActiveTab = Story.bind({});
UnknownActiveTab.args = { activeTab: 'bun' };
UnknownActiveTab.play = async ({ canvasElement }) => {
  // An id the group lacks shows the first tab.
  const canvas = within(canvasElement);
  await expect(canvas.getByRole('tab', { name: 'npm' })).toHaveAttribute('aria-selected', 'true');
};

export const ClickingATab = Story.bind({});
ClickingATab.args = { activeTab: 'npm' };
ClickingATab.play = async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  await userEvent.click(canvas.getByRole('tab', { name: 'pnpm' }));

  await expect(canvas.getByRole('tab', { name: 'pnpm' })).toHaveAttribute('aria-selected', 'true');
  await expect(canvas.getByRole('tab', { name: 'npm' })).toHaveAttribute('aria-selected', 'false');
  await expect(canvas.getByRole('tabpanel')).toHaveTextContent('pnpm dlx storybook init');
  await expect(canvas.queryByText('npx storybook init')).not.toBeVisible();
};

export const KeyboardNavigation = Story.bind({});
KeyboardNavigation.args = { activeTab: 'npm' };
KeyboardNavigation.play = async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  canvas.getByRole('tab', { name: 'npm' }).focus();
  await userEvent.keyboard('{ArrowRight}');
  await expect(canvas.getByRole('tab', { name: 'pnpm' })).toHaveFocus();
  await expect(canvas.getByRole('tabpanel')).toHaveTextContent('pnpm dlx storybook init');

  await userEvent.keyboard('{End}');
  await expect(canvas.getByRole('tab', { name: 'yarn' })).toHaveFocus();
  await expect(canvas.getByRole('tabpanel')).toHaveTextContent('yarn dlx storybook init');

  // The strip wraps around, so the keyboard reaches every tab from any of them.
  await userEvent.keyboard('{ArrowRight}');
  await expect(canvas.getByRole('tab', { name: 'npm' })).toHaveFocus();
};

export const TabsLabelTheirPanels = Story.bind({});
TabsLabelTheirPanels.args = { activeTab: 'npm' };
TabsLabelTheirPanels.play = async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  await expect(canvas.getByRole('tablist', { name: 'packageManager' })).toBeInTheDocument();
  const selected = canvas.getByRole('tab', { name: 'npm' });
  const panel = canvas.getByRole('tabpanel', { name: 'npm' });
  await expect(selected).toHaveAttribute('aria-controls', panel.id);
};

export const TabOrder = Story.bind({});
TabOrder.args = { activeTab: 'npm' };
TabOrder.play = async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  canvas.getByRole('tab', { name: 'npm' }).focus();
  await userEvent.tab();

  // The panel is not a stop of its own: Tab goes straight from the tabs to the copy button.
  await expect(canvas.getByRole('button', { name: 'Copy' })).toHaveFocus();
  await expect(canvas.getByRole('tabpanel')).not.toHaveAttribute('tabindex');
};

export const CopyingTheActiveTab = Story.bind({});
CopyingTheActiveTab.args = { activeTab: 'npm' };
CopyingTheActiveTab.play = async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  const button = canvas.getByRole('button', { name: 'Copy' });
  await userEvent.click(button);

  await expect(button).toHaveAccessibleName('Copied');
  await expect(button).toHaveFocus();

  // Then it goes back to offering a copy.
  await waitFor(() => expect(button).toHaveAccessibleName('Copy'), { timeout: 3000 });
};

export const SwitchingTabsAfterCopying = Story.bind({});
SwitchingTabsAfterCopying.args = { activeTab: 'npm' };
SwitchingTabsAfterCopying.play = async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  await userEvent.click(canvas.getByRole('button', { name: 'Copy' }));
  await expect(canvas.getByRole('button', { name: 'Copied' })).toBeInTheDocument();

  // "Copied" was about npm's command; the newly shown tab has not been copied.
  await userEvent.click(canvas.getByRole('tab', { name: 'pnpm' }));
  await expect(canvas.getByRole('button', { name: 'Copy' })).toBeInTheDocument();
  await expect(canvas.queryByRole('button', { name: 'Copied' })).toBeNull();
};

const rect = (element) => element.getBoundingClientRect();

export const TitleRowFollowsTheActiveTab = Story.bind({});
TitleRowFollowsTheActiveTab.args = WithCodeTitles.args;
TitleRowFollowsTheActiveTab.play = async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  await expect(canvas.getByText('.storybook/main.js')).toBeVisible();
  await expect(canvasElement.querySelector('svg[data-language-icon="js"]')).toBeInTheDocument();

  await userEvent.click(canvas.getByRole('tab', { name: 'ts' }));
  const title = canvas.getByText('.storybook/main.ts');
  await expect(title).toBeVisible();
  await expect(canvas.queryByText('.storybook/main.js')).toBeNull();
  await expect(canvasElement.querySelector('svg[data-language-icon="ts"]')).toBeInTheDocument();

  // One copy button for the group, in the title's row, below the tabs and above the code.
  const button = rect(canvas.getByRole('button', { name: 'Copy' }));
  const tabs = rect(canvas.getByRole('tablist'));
  const code = rect(canvasElement.querySelector('[role=tabpanel]:not([hidden]) pre'));
  await expect(button.top).toBeGreaterThanOrEqual(tabs.bottom);
  await expect(button.bottom).toBeLessThanOrEqual(code.top);
  await expect(button.top).toBeLessThan(rect(title).bottom);
  await expect(button.bottom).toBeGreaterThan(rect(title).top);
};
