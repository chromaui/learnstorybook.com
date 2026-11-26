import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import Copy from './Copy';

export default {
  component: Copy,
  title: 'Basics/Copy',
  args: {
    content: 'npx storybook init',
    onClick: fn(),
  },
};

export const Default = {};

export const Copying = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const button = canvas.getByRole('button', { name: 'Copy' });
    await userEvent.click(button);

    // The icon turns into a check and screen readers hear "Copied"; focus stays put.
    await expect(button).toHaveAccessibleName('Copied');
    await expect(canvas.getByRole('status')).toHaveTextContent('Copied');
    await expect(button).toHaveFocus();
    await expect(args.onClick).toHaveBeenCalledTimes(1);

    // Then it goes back to offering a copy.
    await waitFor(() => expect(button).toHaveAccessibleName('Copy'), { timeout: 3000 });
    await expect(canvas.getByRole('status')).toBeEmptyDOMElement();
  },
};
