import React, { useRef } from 'react';
import PropTypes from 'prop-types';
import { styled } from '@storybook/theming';
import { webButton, webButtonSize, webColor } from '../../styles/web';

const TabList = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;

const Tab = styled.button`
  ${webButton};
  ${webButtonSize.sm};
  border: 1px solid ${webColor.zinc300};
  color: ${webColor.zinc500};

  &:hover {
    border-color: ${webColor.blue600};
    color: ${webColor.blue600};
  }

  &[aria-selected='true'],
  &[aria-selected='true']:hover {
    border-color: ${webColor.slate500};
    background: ${webColor.slate500};
    color: ${webColor.white};
  }
`;

const nextIndex = (key, current, count) => {
  switch (key) {
    case 'ArrowRight':
      return (current + 1) % count;
    case 'ArrowLeft':
      return (current - 1 + count) % count;
    case 'Home':
      return 0;
    case 'End':
      return count - 1;
    default:
      return null;
  }
};

/**
 * A row of pill tabs, as above the code snippets of the Storybook docs (storybookjs/web,
 * apps/frontpage/components/docs/mdx/code-snippets/tabs.tsx). Controlled.
 *
 * Unlike the docs' plain buttons these are real tabs for assistive technology: one tab stop, the
 * arrow keys move between tabs, and `baseId` ties each tab to the panel it shows.
 */
function Tabs({ tabs, activeTab = null, onTabChange, label = undefined, baseId = undefined }) {
  const tabRefs = useRef([]);
  const activeIndex = Math.max(
    0,
    tabs.findIndex((tab) => tab.id === activeTab)
  );

  const handleKeyDown = (event) => {
    const index = nextIndex(event.key, activeIndex, tabs.length);
    if (index === null) return;
    event.preventDefault();
    onTabChange(tabs[index].id);
    tabRefs.current[index]?.focus();
  };

  return (
    <TabList role="tablist" aria-label={label}>
      {tabs.map((tab, index) => (
        <Tab
          key={tab.id}
          ref={(element) => {
            tabRefs.current[index] = element;
          }}
          type="button"
          role="tab"
          id={baseId && `${baseId}-tab-${index}`}
          aria-selected={index === activeIndex}
          aria-controls={baseId && `${baseId}-panel-${index}`}
          tabIndex={index === activeIndex ? 0 : -1}
          onClick={() => onTabChange(tab.id)}
          onKeyDown={handleKeyDown}
        >
          {tab.title}
        </Tab>
      ))}
    </TabList>
  );
}

Tabs.propTypes = {
  tabs: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.string.isRequired,
      title: PropTypes.string.isRequired,
    })
  ).isRequired,
  /** The id of the selected tab. An id the tabs lack selects the first one. */
  activeTab: PropTypes.string,
  onTabChange: PropTypes.func.isRequired,
  /** Names the choice the tabs offer, for screen readers. */
  label: PropTypes.string,
  /** Tab `i` gets the id `${baseId}-tab-${i}` and controls `${baseId}-panel-${i}`. */
  baseId: PropTypes.string,
};

export default Tabs;
