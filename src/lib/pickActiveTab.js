/**
 * The tab to show for a group of tabbed snippets: the reader's saved choice when the group offers
 * it, else the first tab. A group that lacks the saved choice must not overwrite it, so this only
 * reads.
 */
export const pickActiveTab = (tabs, preferred) =>
  tabs.some((tab) => tab.id === preferred) ? preferred : (tabs[0]?.id ?? null);
