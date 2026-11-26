import { test } from 'node:test';
import assert from 'node:assert/strict';
import { iconLanguageFor } from './iconLanguage.js';

test('the fence language picks the icon, as on the Storybook docs', () => {
  const expected = {
    js: 'js',
    jsx: 'js',
    javascript: 'js',
    json: 'js',
    jsonc: 'js',
    mdx: 'js',
    ts: 'ts',
    tsx: 'ts',
    typescript: 'ts',
    sh: 'sh',
    shell: 'sh',
    bash: 'sh',
    html: 'sh',
    md: 'sh',
    yaml: 'sh',
  };
  Object.entries(expected).forEach(([language, icon]) => {
    assert.equal(iconLanguageFor(language, null), icon, language);
  });
});

test('a language without an icon borrows one from the file name in the title', () => {
  assert.equal(iconLanguageFor('diff', 'src/App.js'), 'js');
  assert.equal(iconLanguageFor('diff', 'src/components/Task.jsx'), 'js');
  assert.equal(iconLanguageFor('diff', 'vite.config.mjs'), 'js');
  assert.equal(iconLanguageFor('diff', 'src/app/task.component.ts'), 'ts');
  assert.equal(iconLanguageFor('diff', 'src/Task.stories.tsx'), 'ts');
});

test('the language wins over the title', () => {
  assert.equal(iconLanguageFor('sh', 'build.ts'), 'sh');
});

test('there is no icon when neither the language nor the title has one', () => {
  assert.equal(iconLanguageFor('diff', null), null);
  assert.equal(iconLanguageFor('svelte', 'src/Task.svelte'), null);
  assert.equal(iconLanguageFor('css', 'src/index.css'), null);
  assert.equal(iconLanguageFor(null, null), null);
  // Names from Object.prototype are not languages.
  assert.equal(iconLanguageFor('constructor', 'toString'), null);
});
