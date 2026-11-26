import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { styled } from '@storybook/theming';
import { styles } from '@storybook/design-system';
import { webColor, webRadius } from '../../styles/web';
import Copy from './Copy';
import { JSIcon, ShellIcon, TSIcon } from './CodeSnippetIcons';

const { color } = styles;

const Wrapper = styled.div`
  margin: 24px 0;
  width: 100%;
  overflow: hidden;
  border: 1px solid ${webColor.zinc300};
  border-radius: ${webRadius.default}px;
`;

const Header = styled.div`
  background: ${webColor.slate50};
`;

const Top = styled.div`
  padding: 12px 12px 4px;
`;

const TitleRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 48px;
  padding: 8px 16px 8px 20px;
  border-bottom: 1px solid ${webColor.zinc300};
`;

const Title = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  font-size: 14px;
  line-height: 20px;
  color: ${webColor.black};

  svg {
    flex: none;
  }
`;

const TitleText = styled.span`
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const Actions = styled.div`
  display: flex;
  flex: none;
  align-items: center;
  gap: 8px;
`;

const Code = styled.div`
  max-width: 100%;
  overflow: auto;
  padding: 16px;
  background: ${webColor.white};
  font-size: 14px;
  line-height: 20px;

  &:focus-visible {
    outline: 2px solid ${webColor.blue800};
    outline-offset: -2px;
  }

  ${
    '' /* The box owns the frame, the scrolling and the text size; a code block inside it is just
  its text, on lines that never wrap. */
  }
  &&& pre {
    margin: 0;
    padding: 0;
    overflow: visible;
    background: none;
    white-space: pre;
    color: ${color.darkest};
  }

  &&& pre,
  &&& pre code {
    font-size: inherit;
    line-height: inherit;
  }

  &&& pre code {
    white-space: inherit;
    color: inherit;
  }
`;

// Whether the element scrolls sideways and nothing in it can take the keyboard's focus to scroll
// it. Highlighted code can: the highlighter makes its block focusable.
const useNeedsTabStop = () => {
  const ref = useRef(null);
  const [needsTabStop, setNeedsTabStop] = useState(false);
  const measure = () => {
    const element = ref.current;
    setNeedsTabStop(
      element.scrollWidth > element.clientWidth && !element.querySelector('[tabindex]')
    );
  };

  // After every render, because what the box holds (the active tab, say) changes its width...
  useEffect(measure);
  // ...and whenever the box itself is resized.
  useEffect(() => {
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return [ref, needsTabStop];
};

const languageIcons = {
  js: <JSIcon />,
  ts: <TSIcon />,
  sh: <ShellIcon />,
};

/**
 * The box around a code snippet, ported from the Storybook docs (storybookjs/web,
 * packages/ui/src/code-snippets-wrapper/wrapper.tsx) with the same props: a title row with a
 * language icon, the file name and a copy button, over the code. `top` sits above the title row
 * (tabs), `options` next to the copy button and `bottom` under the code.
 */
function CodeSnippetsWrapper({
  children,
  copy = undefined,
  iconLanguage = 'js',
  options = undefined,
  title = undefined,
  top = undefined,
  bottom = undefined,
}) {
  const [codeRef, needsTabStop] = useNeedsTabStop();
  // Code that scrolls sideways must be reachable, so the keyboard can scroll it too.
  const scrollRegion = needsTabStop
    ? { tabIndex: 0, role: 'region', 'aria-label': title ? `Code of ${title}` : 'Code' }
    : {};

  return (
    <Wrapper>
      <Header>
        {top ? <Top>{top}</Top> : null}
        <TitleRow>
          <Title>
            {iconLanguage ? languageIcons[iconLanguage] : null}
            {title ? <TitleText>{title}</TitleText> : null}
          </Title>
          <Actions>
            {options}
            {/* Keyed so that "Copied" never carries over to other code, such as the next tab's. */}
            {copy ? <Copy key={copy} content={copy} /> : null}
          </Actions>
        </TitleRow>
      </Header>
      <Code ref={codeRef} {...scrollRegion}>
        {children}
      </Code>
      {bottom}
    </Wrapper>
  );
}

CodeSnippetsWrapper.propTypes = {
  /** The code, usually a `pre`. */
  children: PropTypes.node.isRequired,
  /** The text the copy button copies. Without it there is no button. */
  copy: PropTypes.string,
  /** Which language icon leads the title row; null for none. */
  iconLanguage: PropTypes.oneOf(['js', 'ts', 'sh']),
  /** Controls shown before the copy button. */
  options: PropTypes.node,
  /** Usually the file the code belongs to. */
  title: PropTypes.string,
  /** Shown above the title row, e.g. tabs. */
  top: PropTypes.node,
  /** Shown under the code. */
  bottom: PropTypes.node,
};

export default CodeSnippetsWrapper;
