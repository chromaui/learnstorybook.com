import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import copyToClipboard from 'copy-to-clipboard';
import { CheckIcon, CopyIcon } from '@storybook/icons';
import { styled } from '@storybook/theming';
import { webButton, webButtonSize, webColor } from '../../styles/web';

const COPIED_FOR_MS = 1000;

// Read by screen readers, never shown.
const Status = styled.span`
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
`;

const Button = styled.button`
  ${webButton};
  ${webButtonSize.md};
  gap: 4px;
  color: ${webColor.slate600};

  &:hover {
    background: ${webColor.slate200};
    color: ${webColor.slate900};
  }
`;

/**
 * The icon-only copy button of a code snippet, ported from the Storybook docs (storybookjs/web,
 * packages/ui/src/code-snippets-wrapper/copy.tsx). The icon turns into a check for a moment once
 * the content is on the clipboard, and screen readers hear "Copied".
 */
function Copy({ content, onClick = undefined }) {
  const [copied, setCopied] = useState(false);
  const timeout = useRef(null);

  useEffect(() => () => clearTimeout(timeout.current), []);

  const handleClick = () => {
    copyToClipboard(content);
    setCopied(true);
    onClick?.();
    clearTimeout(timeout.current);
    timeout.current = setTimeout(() => setCopied(false), COPIED_FOR_MS);
  };

  return (
    <>
      <Button type="button" aria-label={copied ? 'Copied' : 'Copy'} onClick={handleClick}>
        {copied ? <CheckIcon /> : <CopyIcon />}
      </Button>
      {/* A change of label on the focused button is not announced; a status message is. */}
      <Status role="status">{copied ? 'Copied' : null}</Status>
    </>
  );
}

Copy.propTypes = {
  /** The text to put on the clipboard. */
  content: PropTypes.string.isRequired,
  onClick: PropTypes.func,
};

export default Copy;
