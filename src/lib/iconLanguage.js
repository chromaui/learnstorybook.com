// Which of the snippet icons (JS, TS, shell) a code snippet shows in its title row.

// The same mapping as the Storybook docs (storybookjs/web, packages/ui/src/mdx/components/pre.tsx).
const BY_LANGUAGE = new Map(
  Object.entries({
    js: ['js', 'jsx', 'javascript', 'json', 'jsonc', 'mdx'],
    ts: ['ts', 'tsx', 'typescript'],
    sh: ['sh', 'shell', 'bash', 'html', 'md', 'yaml'],
  }).flatMap(([icon, languages]) => languages.map((language) => [language, icon]))
);

const BY_EXTENSION = new Map(
  Object.entries({
    js: ['js', 'jsx', 'mjs', 'cjs'],
    ts: ['ts', 'tsx', 'mts', 'cts'],
  }).flatMap(([icon, extensions]) => extensions.map((extension) => [extension, icon]))
);

/**
 * The fence's language decides. A language without an icon of its own (a diff, say) borrows the
 * icon of the file named in the title.
 *
 * @param {string | null} language
 * @param {string | null} title
 * @returns {'js' | 'ts' | 'sh' | null}
 */
export const iconLanguageFor = (language, title) => {
  const extension = /\.(\w+)$/.exec(title ?? '')?.[1];
  return BY_LANGUAGE.get(language) ?? BY_EXTENSION.get(extension) ?? null;
};
