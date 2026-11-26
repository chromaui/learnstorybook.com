import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickActiveTab } from './pickActiveTab.js';

test('pickActiveTab prefers the saved choice when the group has it', () => {
  const tabs = [{ id: 'npm' }, { id: 'pnpm' }, { id: 'yarn' }];
  assert.equal(pickActiveTab(tabs, 'yarn'), 'yarn');
});

test('pickActiveTab falls back to the first tab when there is no saved choice or no match', () => {
  const tabs = [{ id: 'npm' }, { id: 'pnpm' }];
  assert.equal(pickActiveTab(tabs, null), 'npm');
  assert.equal(pickActiveTab(tabs, 'bun'), 'npm');
  assert.equal(pickActiveTab([], 'npm'), null);
});
