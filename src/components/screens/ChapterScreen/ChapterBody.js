import React from 'react';
import PropTypes from 'prop-types';
import { styled } from '@storybook/theming';
import { Highlight } from '@storybook/design-system';

import { pickActiveTab } from '../../../lib/pickActiveTab';
import Callout from '../../basics/Callout';
import CodeSnippet from '../../basics/CodeSnippet';
import CodeTabs from '../../basics/CodeTabs';
import { useCodeTabPreference } from '../../composite/CodeTabPreferences';

const PROSE = 'chapter-prose';

const Body = styled.div`
  margin-bottom: 3rem;

  ${
    '' /* The chapter is split at every snippet and callout, and each run of prose in between is
  wrapped on its own. The content styles space a heading by its place among its siblings, so the
  two cases a split hides from them are restored here: a section heading that opens a run of
  prose keeps its distance from what is above, and a snippet or callout right under a heading
  stays as close to it as any other content would. Server rendering puts style tags between
  the pieces, so neither rule may take one for a piece. */
  }
  & > :not(style) ~ .${PROSE} > div > h2:first-child {
    margin-top: 2em;
  }

  .${PROSE}:has(> div > :is(h1, h2, h3, h4):last-child) + *,
  .${PROSE}:has(> div > :is(h1, h2, h3, h4):last-child) + style + * {
    margin-top: 0;
  }
`;

function PreferredCodeTabs({ group, tabs }) {
  const [preferred, setPreferred] = useCodeTabPreference(group);
  return (
    <CodeTabs
      group={group}
      tabs={tabs}
      activeTab={pickActiveTab(tabs, preferred)}
      onChange={setPreferred}
    />
  );
}

PreferredCodeTabs.propTypes = {
  group: PropTypes.string.isRequired,
  tabs: CodeTabs.propTypes.tabs,
};

// Index keys are safe here: the segments come from one static string and never reorder.
const renderSegment = (segment, index) => {
  switch (segment.type) {
    case 'text':
      return segment.text;
    // An element the chapter's author wrapped around snippets or callouts (a list item, a
    // disclosure, a block that sets the text direction), or one of its plain children.
    case 'element': {
      const { tag: Tag, props, children, html } = segment;
      if (children) {
        return (
          <Tag key={index} {...props}>
            {children.map(renderSegment)}
          </Tag>
        );
      }
      return html ? (
        <Tag key={index} {...props} dangerouslySetInnerHTML={{ __html: html }} />
      ) : (
        <Tag key={index} {...props} />
      );
    }
    case 'snippet':
      return (
        <CodeSnippet
          key={index}
          language={segment.language}
          title={segment.title}
          copy={segment.copy}
          html={segment.html}
        />
      );
    case 'tabs':
      return <PreferredCodeTabs key={index} group={segment.group} tabs={segment.tabs} />;
    case 'callout':
      return (
        <Callout
          key={index}
          variant={segment.variant}
          title={segment.title ?? undefined}
          icon={segment.icon ?? undefined}
          action={segment.action ?? undefined}
        >
          {/* The class the chapter's content styles know asides by (links, inline code). */}
          <div className="aside">{segment.children.map(renderSegment)}</div>
        </Callout>
      );
    default:
      return (
        <Highlight key={index} className={PROSE}>
          {segment.html}
        </Highlight>
      );
  }
};

/**
 * The rendered markdown of a chapter, as src/lib/chapterSegments.js split it when the site was
 * built. Prose goes through the design system's Highlight as HTML; every code fence is a snippet
 * box (tabbed when gatsby-remark-code-snippets grouped it, and then bound to the reader's saved
 * choice for that group) and every aside a Callout.
 */
function ChapterBody({ segments }) {
  return <Body>{segments.map(renderSegment)}</Body>;
}

ChapterBody.propTypes = {
  segments: PropTypes.arrayOf(PropTypes.shape({ type: PropTypes.string.isRequired })).isRequired,
};

export default ChapterBody;
