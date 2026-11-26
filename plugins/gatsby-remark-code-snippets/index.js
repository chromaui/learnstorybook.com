/**
 * Marks up every fenced code block for the site's snippet components, and turns adjacent fences
 * tagged with the same meta key into one tabbed snippet.
 *
 *     ```js:title=src/App.js
 *     const a = 1;
 *     ```
 *
 *     ```sh packageManager=npm
 *     npx storybook init
 *     ```
 *
 *     ```sh packageManager=pnpm
 *     pnpm dlx storybook init
 *     ```
 *
 * A fence's info string has two parts. The first word is `language:query`, where the query takes
 * `title=` (shown in the snippet's title row) and `clipboard=false` (no copy button). The rest is
 * the meta: a `key=value` there names a tab group and this fence's tab in it. Readers pick one tab
 * per group and the choice follows them across every snippet of that group on the site.
 *
 * Each fence is wrapped in HTML comments, which gatsby-transformer-remark emits verbatim:
 *
 *     <!--code-snippet:METADATA--> ...the fence... <!--/code-snippet-->
 *
 * METADATA is encoded JSON: `language`, `title`, `copy` (the text the copy button copies, null
 * when there is no button) and `tab` (null outside a group). A group's snippets sit between
 * `<!--code-tabs:KEY-->` and `<!--/code-tabs-->`. src/lib/chapterSegments.js reads the markers
 * back out of the rendered HTML. A page that renders the raw HTML just shows the fences in
 * sequence.
 */

const PAIR = /([A-Za-z_][\w-]*)=(?:"([^"]*)"|'([^']*)'|(\S+))/g;

const parseTabMeta = (meta) => {
  if (!meta) return null;
  const pairs = [...meta.matchAll(PAIR)];
  if (pairs.length === 0) return null;
  if (pairs.length > 1) {
    throw new Error(
      `gatsby-remark-code-snippets: one tab key per fence, but a fence has "${meta}"`
    );
  }
  const [, key, doubleQuoted, singleQuoted, bare] = pairs[0];
  return { key, value: doubleQuoted ?? singleQuoted ?? bare };
};

const parseLang = (lang) => {
  const [language, query] = (lang || '').split(':');
  const options = new URLSearchParams(query);
  return {
    language: language || null,
    title: options.get('title') || null,
    clipboard: options.get('clipboard') !== 'false',
  };
};

// What a reader wants from a diff is the resulting code: no removed lines, no "+" markers.
const copyText = (language, value) =>
  language === 'diff'
    ? value.replace(/^-(.*)(\r\n|\n|\r)/gm, '').replace(/^\+(.*)$/gm, '$1')
    : value;

// Safe inside an HTML comment: encodeURIComponent leaves no "<" or ">", and without "-" there is
// no "--" either.
const encode = (value) => encodeURIComponent(value).replace(/-/g, '%2D');

const html = (value) => ({ type: 'html', value });

function markUp(children) {
  const marked = [];
  // The key of the tab group being filled, and the tabs it has so far.
  let openGroup = null;
  let openTabs = new Set();

  const closeGroup = () => {
    if (openGroup === null) return;
    marked.push(html('<!--/code-tabs-->'));
    openGroup = null;
    openTabs = new Set();
  };

  children.forEach((node) => {
    if (node.type !== 'code') {
      closeGroup();
      marked.push(node);
      return;
    }

    const { language, title, clipboard } = parseLang(node.lang);
    const tab = parseTabMeta(node.meta);
    // The fence keeps its bare language, which becomes the `language-` class Prism reads.
    node.lang = language;

    if (tab?.key !== openGroup) closeGroup();
    if (tab) {
      delete node.meta;
      if (openGroup === null) {
        marked.push(html(`<!--code-tabs:${encode(tab.key)}-->`));
        openGroup = tab.key;
      }
      // Two tabs of one group with the same name: readers could only ever reach the first.
      if (openTabs.has(tab.value)) {
        throw new Error(
          `gatsby-remark-code-snippets: tab "${tab.value}" appears twice in the "${tab.key}" group`
        );
      }
      openTabs.add(tab.value);
    }

    const metadata = {
      language,
      title,
      copy: clipboard ? copyText(language, node.value) : null,
      tab: tab ? tab.value : null,
    };
    marked.push(
      html(`<!--code-snippet:${encode(JSON.stringify(metadata))}-->`),
      node,
      html('<!--/code-snippet-->')
    );
  });
  closeGroup();

  return marked;
}

function walk(node) {
  if (!Array.isArray(node.children)) return;
  if (node.children.some((child) => child.type === 'code')) {
    node.children = markUp(node.children);
  }
  node.children.forEach(walk);
}

module.exports = function gatsbyRemarkCodeSnippets({ markdownAST }) {
  walk(markdownAST);
  return markdownAST;
};
