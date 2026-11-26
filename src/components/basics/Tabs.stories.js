import React, { useState } from 'react';
import PropTypes from 'prop-types';
import { expect, fn, userEvent, within } from 'storybook/test';
import Tabs from './Tabs';

// The component is controlled; the story holds the active tab.
function Controlled({ activeTab: initial, onTabChange, ...args }) {
  const [activeTab, setActiveTab] = useState(initial);
  return (
    <Tabs
      {...args}
      activeTab={activeTab}
      onTabChange={(id) => {
        setActiveTab(id);
        onTabChange(id);
      }}
    />
  );
}

Controlled.propTypes = {
  activeTab: PropTypes.string,
  onTabChange: PropTypes.func.isRequired,
};

export default {
  component: Tabs,
  title: 'Basics/Tabs',
  render: (args) => <Controlled {...args} />,
  args: {
    label: 'packageManager',
    tabs: [
      { id: 'npm', title: 'npm' },
      { id: 'pnpm', title: 'pnpm' },
      { id: 'yarn', title: 'yarn' },
    ],
    activeTab: 'npm',
    onTabChange: fn(),
  },
};

export const Default = {};

export const SecondTabActive = { args: { activeTab: 'pnpm' } };

export const ClickingATab = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('tab', { name: 'pnpm' }));

    await expect(args.onTabChange).toHaveBeenCalledWith('pnpm');
    await expect(canvas.getByRole('tab', { name: 'pnpm' })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    await expect(canvas.getByRole('tab', { name: 'npm' })).toHaveAttribute(
      'aria-selected',
      'false'
    );
  },
};

export const KeyboardNavigation = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('tablist', { name: 'packageManager' })).toBeInTheDocument();

    // One tab stop for the whole strip: only the active tab is in the tab order.
    await expect(canvas.getByRole('tab', { name: 'npm' })).toHaveAttribute('tabindex', '0');
    await expect(canvas.getByRole('tab', { name: 'pnpm' })).toHaveAttribute('tabindex', '-1');

    canvas.getByRole('tab', { name: 'npm' }).focus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(canvas.getByRole('tab', { name: 'pnpm' })).toHaveFocus();
    await expect(canvas.getByRole('tab', { name: 'pnpm' })).toHaveAttribute(
      'aria-selected',
      'true'
    );

    await userEvent.keyboard('{End}');
    await expect(canvas.getByRole('tab', { name: 'yarn' })).toHaveFocus();

    // The strip wraps around, so the keyboard reaches every tab from any of them.
    await userEvent.keyboard('{ArrowRight}');
    await expect(canvas.getByRole('tab', { name: 'npm' })).toHaveFocus();

    await userEvent.keyboard('{ArrowLeft}');
    await expect(canvas.getByRole('tab', { name: 'yarn' })).toHaveFocus();

    await userEvent.keyboard('{Home}');
    await expect(canvas.getByRole('tab', { name: 'npm' })).toHaveFocus();
  },
};
