import React from 'react';
import PropTypes from 'prop-types';
import { Highlight } from '@storybook/design-system';
import { iconLanguageFor } from '../../lib/iconLanguage';
import CodeSnippetsWrapper from './CodeSnippetsWrapper';

/**
 * One fenced code block of a chapter, as src/lib/chapterSegments.js reads it out of the rendered
 * markdown: the fence's metadata and its code as HTML, highlighted by the design system's
 * Highlight.
 */
function CodeSnippet({ language = null, title = null, copy = null, html }) {
  return (
    <CodeSnippetsWrapper
      copy={copy ?? undefined}
      iconLanguage={iconLanguageFor(language, title)}
      title={title ?? undefined}
    >
      <Highlight>{html}</Highlight>
    </CodeSnippetsWrapper>
  );
}

CodeSnippet.propTypes = {
  /** The fence's language, e.g. `js`. Picks the icon in the title row. */
  language: PropTypes.string,
  /** The fence's `title=`, usually a file name. */
  title: PropTypes.string,
  /** The text the copy button copies; null for no button. */
  copy: PropTypes.string,
  /** The rendered code block. */
  html: PropTypes.string.isRequired,
};

export default CodeSnippet;
