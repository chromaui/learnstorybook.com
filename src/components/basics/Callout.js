import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import copyToClipboard from 'copy-to-clipboard';
import { CheckIcon, CopyIcon, WandIcon } from '@storybook/icons';
import { css, styled } from '@storybook/theming';
import { webBreakpoint, webButton, webButtonSize, webColor, webRadius } from '../../styles/web';
import './Callout.css';

const SUCCESS_LABEL_DURATION_MS = 2000;

const ACTION_ICONS = {
  copy: <CopyIcon />,
  check: <CheckIcon />,
};

const VARIANT_DEFAULT_ICON = {
  info: 'ℹ️',
  prompt: <WandIcon size={20} />,
  warning: '⚠️',
};

const blueBox = css`
  border: 1px solid ${webColor.blue200};
  background: ${webColor.blue100};
`;

const variantStyles = {
  neutral: blueBox,
  positive: blueBox,
  info: blueBox,
  warning: css`
    border: 1px solid ${webColor.orange200};
    background: ${webColor.orange100};
  `,
  // The border and background come from the callout-gradient class.
  prompt: css`
    --callout-bg: ${webColor.blue100};
  `,
};

const Wrapper = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin: 24px 0;
  border-radius: ${webRadius.default}px;
  padding: 24px;
  ${(props) => variantStyles[props.variant]};

  @media (min-width: ${webBreakpoint}px) {
    flex-direction: row;
    align-items: baseline;
  }
`;

const Main = styled.div`
  display: flex;
  flex: 1;
  gap: 16px;
  min-width: 0;

  @media (min-width: ${webBreakpoint}px) {
    align-items: baseline;
  }
`;

const Icon = styled.span`
  display: none;
  position: relative;
  top: 3px;
  flex: none;
  font-size: 20px;
  line-height: 28px;

  @media (min-width: ${webBreakpoint}px) {
    display: flex;
  }
`;

const Content = styled.div`
  flex: 1;
  min-width: 0;
`;

const Title = styled.div`
  font-weight: 700;
`;

const Body = styled.div`
  & > *:last-child {
    margin-bottom: 0;
  }
`;

const Action = styled.div`
  flex: none;
`;

const CopyButton = styled.button`
  ${webButton};
  ${webButtonSize.md};
  ${'' /* One shade darker than the docs' blue-600, which falls short of 4.5:1 on the callout. */}
  color: ${webColor.blue700};

  &:hover {
    background: rgba(23, 120, 233, 0.1);
  }
`;

const LinkButton = styled.a`
  ${webButton};
  ${webButtonSize.md};
  ${'' /* One shade darker than the docs' blue-600 and 700, for 4.5:1 under the white label. */}
  background: ${webColor.blue700};

  &,
  &:hover,
  &:focus {
    color: ${webColor.white};
  }

  &:hover {
    background: ${webColor.blue800};
  }
`;

function CopyAction({ action }) {
  const {
    label,
    copy,
    labelOnSuccess = 'Copied!',
    icon = 'copy',
    iconOnSuccess = 'check',
  } = action;
  const [showSuccess, setShowSuccess] = useState(false);
  const timeout = useRef(null);

  useEffect(() => () => clearTimeout(timeout.current), []);

  const handleClick = () => {
    copyToClipboard(copy);
    if (!labelOnSuccess && !iconOnSuccess) return;
    setShowSuccess(true);
    clearTimeout(timeout.current);
    timeout.current = setTimeout(() => setShowSuccess(false), SUCCESS_LABEL_DURATION_MS);
  };

  const shownIcon = showSuccess && iconOnSuccess ? iconOnSuccess : icon;

  return (
    <CopyButton type="button" aria-live="polite" onClick={handleClick}>
      {shownIcon ? ACTION_ICONS[shownIcon] : null}
      {showSuccess && labelOnSuccess ? labelOnSuccess : label}
    </CopyButton>
  );
}

const actionIcon = PropTypes.oneOf(Object.keys(ACTION_ICONS));

const copyActionShape = {
  label: PropTypes.string.isRequired,
  /** The text the button copies. */
  copy: PropTypes.string.isRequired,
  /** Shown for two seconds after copying; null keeps the label. Defaults to "Copied!". */
  labelOnSuccess: PropTypes.string,
  /** Defaults to the copy icon; null for none. */
  icon: actionIcon,
  /** Defaults to the check icon; null keeps the icon. */
  iconOnSuccess: actionIcon,
};

const linkActionShape = {
  label: PropTypes.string.isRequired,
  href: PropTypes.string.isRequired,
  icon: actionIcon,
};

CopyAction.propTypes = {
  action: PropTypes.shape(copyActionShape).isRequired,
};

/**
 * A highlighted note in a chapter, ported from the Storybook docs (storybookjs/web,
 * packages/ui/src/mdx/components/callout.tsx) with the same props, less the analytics event.
 * The variant sets the colours and a default icon; `action` adds a button that copies text or
 * follows a link.
 */
function Callout({
  title = undefined,
  icon = undefined,
  variant = 'neutral',
  action = undefined,
  children,
}) {
  const appliedIcon = icon ?? VARIANT_DEFAULT_ICON[variant];

  return (
    <Wrapper variant={variant} className={variant === 'prompt' ? 'callout-gradient' : undefined}>
      <Main>
        {appliedIcon ? (
          <Icon aria-hidden="true" data-callout-icon>
            {appliedIcon}
          </Icon>
        ) : null}
        <Content>
          {title ? <Title>{title}</Title> : null}
          <Body>{children}</Body>
        </Content>
      </Main>
      {action ? (
        <Action>
          {action.href ? (
            <LinkButton href={action.href}>
              {action.icon ? ACTION_ICONS[action.icon] : null}
              {action.label}
            </LinkButton>
          ) : (
            // Keyed so a callout whose text to copy changes does not keep saying "Copied!".
            <CopyAction key={action.copy} action={action} />
          )}
        </Action>
      ) : null}
    </Wrapper>
  );
}

Callout.propTypes = {
  /** Shown in bold above the content. */
  title: PropTypes.string,
  /** An emoji or an element; replaces the variant's default icon. Hidden on narrow screens. */
  icon: PropTypes.node,
  variant: PropTypes.oneOf(Object.keys(variantStyles)),
  /** A button next to the content: `{ label, copy }` copies text, `{ label, href }` is a link. */
  action: PropTypes.oneOfType([PropTypes.shape(copyActionShape), PropTypes.shape(linkActionShape)]),
  children: PropTypes.node.isRequired,
};

export default Callout;
