import { css } from '@storybook/theming';

// The light-theme values of the Storybook docs (storybookjs/web: packages/tailwind-config and
// Tailwind's default palette), for the components ported from its UI package. Named as there, so
// a class like `ui-border-zinc-300` reads as `webColor.zinc300` here.
export const webColor = {
  white: '#fff',
  black: '#000',
  slate50: '#f8fafc',
  slate200: '#e2e8f0',
  slate500: '#64748b',
  slate600: '#475569',
  slate900: '#0f172a',
  zinc300: '#d4d4d8',
  zinc500: '#71717a',
  blue100: '#E3F2FF',
  blue200: '#AFDAFF',
  blue600: '#1778E9',
  blue700: '#0D64CA',
  blue800: '#1E4FAF',
  orange100: '#ffedd5',
  orange200: '#fed7aa',
};

// Tailwind's `rounded` and `rounded-md`.
export const webRadius = { default: 4, md: 6 };

// Tailwind's `md` breakpoint.
export const webBreakpoint = 768;

// What every variant of web's Button shares (packages/ui/src/button/button.tsx), plus the bold
// 14px label and the icon gap its ghost, solid and outline variants all use.
export const webButton = css`
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin: 0;
  border: 0;
  border-radius: ${webRadius.md}px;
  background: transparent;
  font: inherit;
  font-size: 14px;
  font-weight: 700;
  line-height: 20px;
  white-space: nowrap;
  text-decoration: none;
  cursor: pointer;
  transition: all 300ms;

  &:focus-visible {
    outline: 2px solid ${webColor.blue800};
    outline-offset: 2px;
  }

  svg {
    flex: none;
  }
`;

// Button sizes `sm` and `md`.
export const webButtonSize = {
  sm: css`
    height: 28px;
    padding: 0 8px;
  `,
  md: css`
    height: 32px;
    padding: 0 8px;
  `,
};
