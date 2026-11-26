import React, { useId } from 'react';
import PropTypes from 'prop-types';
import { Highlight } from '@storybook/design-system';
import { iconLanguageFor } from '../../lib/iconLanguage';
import CodeSnippetsWrapper from './CodeSnippetsWrapper';
import Tabs from './Tabs';

/**
 * A tabbed code snippet: pill tabs above the title row of one snippet box, whose title, icon,
 * copy button and code follow the active tab. Controlled: the parent holds the active tab,
 * because the choice is shared by every group of the same kind on the site.
 */
function CodeTabs({ group, tabs, activeTab = null, onChange }) {
  const baseId = useId();
  if (tabs.length === 0) return null;

  const activeIndex = Math.max(
    0,
    tabs.findIndex((tab) => tab.id === activeTab)
  );
  const active = tabs[activeIndex];

  return (
    <CodeSnippetsWrapper
      copy={active.copy ?? undefined}
      iconLanguage={iconLanguageFor(active.language, active.title)}
      title={active.title ?? undefined}
      top={
        <Tabs
          label={group}
          baseId={baseId}
          tabs={tabs.map((tab) => ({ id: tab.id, title: tab.label ?? tab.id }))}
          activeTab={active.id}
          onTabChange={onChange}
        />
      }
    >
      {tabs.map((tab, index) => (
        // Every tab is rendered so the page's height is known before the reader's saved choice
        // is. Not a tab stop itself: browsers make a scrolling code block focusable on their own.
        <div
          key={tab.id}
          role="tabpanel"
          id={`${baseId}-panel-${index}`}
          aria-labelledby={`${baseId}-tab-${index}`}
          hidden={index !== activeIndex}
        >
          <Highlight>{tab.html}</Highlight>
        </div>
      ))}
    </CodeSnippetsWrapper>
  );
}

CodeTabs.propTypes = {
  /** Names the kind of choice the tabs offer, e.g. packageManager. Read to screen readers. */
  group: PropTypes.string.isRequired,
  tabs: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.string.isRequired,
      /** Shown on the tab instead of the id. */
      label: PropTypes.string,
      // The fence behind the tab, as CodeSnippet takes it.
      language: PropTypes.string,
      title: PropTypes.string,
      copy: PropTypes.string,
      html: PropTypes.string.isRequired,
    })
  ).isRequired,
  /** The id of the tab to show. An id the group lacks shows the first tab. */
  activeTab: PropTypes.string,
  onChange: PropTypes.func.isRequired,
};

export default CodeTabs;
