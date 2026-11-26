import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
// The HTML conversion mirrors gatsby-transformer-remark's: remark parses the markdown, the site's
// remark plugin edits the mdast, mdast-util-to-hast and hast-util-to-html produce the HTML. These
// packages are the transformer's own dependencies, so they are not listed in package.json.
/* eslint-disable import/no-extraneous-dependencies */
import remark from 'remark';
import toHast from 'mdast-util-to-hast';
import toHtml from 'hast-util-to-html';
/* eslint-enable import/no-extraneous-dependencies */
import { splitChapter } from './chapterSegments.js';

const require = createRequire(import.meta.url);
const codeSnippets = require('../../plugins/gatsby-remark-code-snippets/index.js');

const render = (markdown) => {
  const markdownAST = remark().parse(markdown);
  codeSnippets({ markdownAST });
  return toHtml(toHast(markdownAST, { allowDangerousHtml: true }), { allowDangerousHtml: true });
};

const split = (markdown) => splitChapter(render(markdown));

const fence = (info, body) => `\`\`\`${info}\n${body}\n\`\`\``;

// Every string a segment tree holds, to check that nothing leaks into what readers see.
const strings = (segments) =>
  segments.flatMap((segment) => [
    segment.html ?? '',
    ...(segment.tabs ?? []).map((tab) => tab.html),
    ...strings(segment.children ?? []),
  ]);

test('html without fences or asides is one html segment, untouched', () => {
  const html = '<p>Hello</p>\n<div class="badge">x</div>';
  assert.deepEqual(splitChapter(html), [{ type: 'html', html }]);
});

test('a fence becomes a snippet segment between the prose around it', () => {
  const segments = split(`Intro.\n\n${fence('js:title=src/App.js', 'const a = 1;')}\n\nOutro.\n`);
  assert.deepEqual(
    segments.map((segment) => segment.type),
    ['html', 'snippet', 'html']
  );
  const [intro, snippet, outro] = segments;
  assert.equal(intro.html, '<p>Intro.</p>');
  assert.equal(outro.html, '<p>Outro.</p>');
  assert.equal(snippet.language, 'js');
  assert.equal(snippet.title, 'src/App.js');
  assert.equal(snippet.copy, 'const a = 1;');
  assert.equal(snippet.html, '<pre><code class="language-js">const a = 1;\n</code></pre>');
});

test('clipboard=false gives a snippet nothing to copy', () => {
  const [snippet] = split(fence('shell:clipboard=false', 'ls'));
  assert.equal(snippet.copy, null);
});

test('a tab group keeps the order, id, metadata and html of each tab', () => {
  const [intro, group, outro] = split(
    `Intro.\n\n${fence('sh packageManager=npm', 'npx storybook init')}\n\n${fence(
      'sh:title=Terminal packageManager=pnpm',
      'pnpm dlx storybook init'
    )}\n\nOutro.\n`
  );
  assert.equal(intro.type, 'html');
  assert.equal(outro.type, 'html');
  assert.deepEqual(group, {
    type: 'tabs',
    group: 'packageManager',
    tabs: [
      {
        id: 'npm',
        language: 'sh',
        title: null,
        copy: 'npx storybook init',
        html: '<pre><code class="language-sh">npx storybook init\n</code></pre>',
      },
      {
        id: 'pnpm',
        language: 'sh',
        title: 'Terminal',
        copy: 'pnpm dlx storybook init',
        html: '<pre><code class="language-sh">pnpm dlx storybook init\n</code></pre>',
      },
    ],
  });
});

test('copy text comes back exactly as written in the fence', () => {
  const body = 'npm i --save-dev "a" \'b\' `c` $d <e> --> <!-- &amp;';
  const [snippet] = split(fence('sh', body));
  assert.equal(snippet.copy, body);
});

test('encoded group keys and tab ids are decoded', () => {
  const [group] = split(fence('sh my-group="React Native"', 'ls'));
  assert.equal(group.group, 'my-group');
  assert.equal(group.tabs[0].id, 'React Native');
});

test('no marker text leaks into any segment', () => {
  const segments = split(
    `Intro.\n\n${fence('sh packageManager=npm', 'a')}\n\n${fence('sh', 'b')}\n\n<div class="aside">\n\n${fence('sh', 'c')}\n\n</div>\n`
  );
  strings(segments).forEach((html) => assert.doesNotMatch(html, /<!--|-->/));
});

test('empty prose between segments is dropped', () => {
  const segments = split(`${fence('sh', 'a')}\n\n${fence('sh packageManager=npm', 'b')}\n`);
  assert.deepEqual(
    segments.map((segment) => segment.type),
    ['snippet', 'tabs']
  );
});

test('an aside is a neutral callout holding its content', () => {
  const [intro, callout, outro] = split(
    'Intro.\n\n<div class="aside">\n💡 Commit your changes!\n</div>\n\nOutro.\n'
  );
  assert.equal(intro.html, '<p>Intro.</p>');
  assert.equal(outro.html, '<p>Outro.</p>');
  assert.deepEqual(callout, {
    type: 'callout',
    variant: 'neutral',
    title: null,
    icon: null,
    action: null,
    children: [{ type: 'html', html: '💡 Commit your changes!' }],
  });
});

test('an aside written as a paragraph is a callout too', () => {
  const [callout] = split('<p class="aside">\nℹ️ Angular is supported.\n</p>\n');
  assert.equal(callout.type, 'callout');
  assert.deepEqual(callout.children, [{ type: 'html', html: 'ℹ️ Angular is supported.' }]);
});

test('an aside is recognised however its class attribute is written', () => {
  [
    '<div class = "aside">x</div>',
    "<div class='aside'>x</div>",
    '<DIV CLASS="aside">x</DIV>',
    '<div id="a" class="note aside warning" data-title="T">x</div>',
    '<div\n  class="aside"\n>x</div>',
  ].forEach((html) => {
    const segments = splitChapter(html);
    assert.equal(segments.length, 1, html);
    assert.equal(segments[0].type, 'callout', html);
  });
});

test('markdown inside an aside is rendered in its content', () => {
  const [callout] = split('<div class="aside">\n\nRead the [docs](https://x.test).\n\n</div>\n');
  assert.deepEqual(callout.children, [
    { type: 'html', html: '<p>Read the <a href="https://x.test">docs</a>.</p>' },
  ]);
});

test('the class after "aside" picks the variant', () => {
  ['neutral', 'positive', 'info', 'warning', 'prompt'].forEach((variant) => {
    const [callout] = splitChapter(`<div class="aside ${variant}">x</div>`);
    assert.equal(callout.variant, variant);
  });
});

test('an unknown variant class falls back to neutral', () => {
  const [callout] = splitChapter('<div class="aside fancy">x</div>');
  assert.equal(callout.variant, 'neutral');
});

test('data attributes set the title and the icon', () => {
  const [callout] = splitChapter(
    '<div class="aside warning" data-title="Breaking &amp; entering" data-icon="🚧">x</div>'
  );
  assert.equal(callout.title, 'Breaking & entering');
  assert.equal(callout.icon, '🚧');
});

test('data-action attributes describe a copy action', () => {
  const [callout] = splitChapter(
    '<div class="aside" data-action-label="Copy command" data-action-copy="npx storybook@latest &quot;init&quot;">x</div>'
  );
  assert.deepEqual(callout.action, {
    label: 'Copy command',
    copy: 'npx storybook@latest "init"',
  });
});

test('data-action attributes describe a link action', () => {
  const [callout] = splitChapter(
    '<div class="aside info" data-action-label="Open guide" data-action-href="/docs/guide">x</div>'
  );
  assert.deepEqual(callout.action, { label: 'Open guide', href: '/docs/guide' });
});

test('an action needs a label and something to do', () => {
  const [unlabelled] = splitChapter('<div class="aside" data-action-copy="x">x</div>');
  assert.equal(unlabelled.action, null);
  const [idle] = splitChapter('<div class="aside" data-action-label="Go">x</div>');
  assert.equal(idle.action, null);
});

test('an aside ends at its own closing tag, whatever it nests', () => {
  const segments = splitChapter(
    '<div class="aside"><div class="badge"><div>in</div></div> tail</div><div>after</div>'
  );
  assert.deepEqual(
    segments.map((segment) => segment.type),
    ['callout', 'html']
  );
  assert.deepEqual(segments[0].children, [
    { type: 'html', html: '<div class="badge"><div>in</div></div> tail' },
  ]);
  assert.equal(segments[1].html, '<div>after</div>');
});

test('a fence inside an aside is a snippet among its children', () => {
  const [callout] = split(`<div class="aside">\n\nRun this:\n\n${fence('sh', 'ls')}\n\n</div>\n`);
  assert.deepEqual(
    callout.children.map((segment) => segment.type),
    ['html', 'snippet']
  );
  assert.equal(callout.children[1].copy, 'ls');
});

test('a prompt offers its own text to copy, as the reader sees it', () => {
  const [callout] = splitChapter(
    '<div class="aside prompt">Use <code>&lt;Button&gt;</code> &amp; go&#x21;&#33;&nbsp;now &mdash; then&hellip;</div>'
  );
  assert.deepEqual(callout.action, {
    label: 'Copy prompt',
    copy: 'Use <Button> & go!!\u00a0now — then…',
  });
});

test('the text a prompt copies keeps its paragraphs and code apart', () => {
  const [callout] = split(
    `<div class="aside prompt">\n\nRun this:\n\n${fence('sh', 'ls')}\n\nThen stop.\n\n</div>\n`
  );
  assert.equal(callout.action.copy, 'Run this:\n\nls\n\nThen stop.');
});

test('a prompt keeps the label its author gave the copy button', () => {
  const [callout] = splitChapter(
    '<div class="aside prompt" data-action-label="Copy it">Do this.</div>'
  );
  assert.deepEqual(callout.action, { label: 'Copy it', copy: 'Do this.' });
});

test('a prompt with an action of its own keeps it', () => {
  const [callout] = splitChapter(
    '<div class="aside prompt" data-action-label="Read" data-action-href="/docs">Do this.</div>'
  );
  assert.deepEqual(callout.action, { label: 'Read', href: '/docs' });
});

test('an empty prompt has nothing to copy', () => {
  const [callout] = splitChapter('<div class="aside prompt"> </div>');
  assert.equal(callout.action, null);
});

test('other classes that merely contain "aside" are not callouts', () => {
  const html = '<div class="translation-aside">x</div><div class="sidebar aside-note">y</div>';
  assert.deepEqual(splitChapter(html), [{ type: 'html', html }]);
});

test('an aside that is never closed ends where a browser would end it', () => {
  const segments = splitChapter('<p>a</p><div class="aside">never closed');
  assert.deepEqual(
    segments.map((segment) => segment.type),
    ['html', 'callout']
  );
  assert.deepEqual(segments[1].children, [{ type: 'html', html: 'never closed' }]);
});

test('unterminated markers are dropped and the rest is shown as it is', () => {
  assert.deepEqual(splitChapter('<p>a</p><!--code-tabs:x--><p>b</p>'), [
    { type: 'html', html: '<p>a</p>' },
    { type: 'html', html: '<p>b</p>' },
  ]);
  assert.deepEqual(splitChapter('<!--code-snippet:%7B%7D--><pre>b</pre>'), [
    { type: 'html', html: '<pre>b</pre>' },
  ]);
  assert.deepEqual(splitChapter('<p>a</p><!--/code-snippet--><p>b</p>'), [
    { type: 'html', html: '<p>a</p>' },
    { type: 'html', html: '<p>b</p>' },
  ]);
});

test('other comments stay in the html around them', () => {
  const html = '<p>a</p><!-- a note --><p>b</p>';
  assert.deepEqual(splitChapter(html), [{ type: 'html', html }]);
});

// Fences and asides nested in other HTML: the elements around them are kept as elements, so the
// chapter keeps its structure and each piece is rendered where it was written.

test('a fence inside raw HTML keeps the elements around it', () => {
  // As the Arabic chapters wrap their text and their code.
  const segments = split(
    `<div style="direction: rtl">\n\nText.\n\n<div style="direction: ltr">\n\n${fence('sh', 'ls')}\n\n</div>\n\nMore.\n\n</div>\n\nAfter.\n`
  );
  assert.equal(segments.length, 2);
  const [rtl, after] = segments;
  assert.deepEqual(after, { type: 'html', html: '<p>After.</p>' });
  assert.equal(rtl.type, 'element');
  assert.equal(rtl.tag, 'div');
  assert.deepEqual(rtl.props, { style: { direction: 'rtl' } });

  const [text, ltr, more] = rtl.children;
  assert.deepEqual(text, { type: 'element', tag: 'p', props: {}, html: 'Text.' });
  assert.deepEqual(more, { type: 'element', tag: 'p', props: {}, html: 'More.' });
  assert.equal(ltr.tag, 'div');
  assert.deepEqual(ltr.props, { style: { direction: 'ltr' } });
  assert.deepEqual(
    ltr.children.map((segment) => segment.type),
    ['snippet']
  );
  assert.equal(ltr.children[0].copy, 'ls');
});

test('a fence inside a disclosure stays inside it, next to its summary', () => {
  const [details] = split(
    `<details>\n  <summary>Click to expand</summary>\n\n${fence('js:title=a.js', 'x')}\n\n</details>\n`
  );
  assert.equal(details.tag, 'details');
  assert.deepEqual(details.children[0], {
    type: 'element',
    tag: 'summary',
    props: {},
    html: 'Click to expand',
  });
  assert.equal(details.children[1].type, 'snippet');
  assert.equal(details.children[1].title, 'a.js');
  assert.equal(details.children.length, 2);
});

test('a fence inside a list item stays in its item, and the list stays one list', () => {
  const [list] = split(`1. One\n\n   ${fence('sh', 'ls').replace(/\n/g, '\n   ')}\n\n2. Two\n`);
  assert.equal(list.tag, 'ol');
  assert.deepEqual(
    list.children.map((segment) => segment.tag),
    ['li', 'li']
  );
  const [one, two] = list.children;
  assert.deepEqual(
    one.children.map((segment) => segment.type),
    ['element', 'snippet']
  );
  assert.deepEqual(one.children[0], { type: 'element', tag: 'p', props: {}, html: 'One' });
  assert.equal(two.html.includes('Two'), true);
  assert.equal(two.children, undefined);
});

test('an aside inside a quote stays inside it', () => {
  const [quote] = split('> Before.\n>\n> <div class="aside">Note.</div>\n>\n> After.\n');
  assert.equal(quote.tag, 'blockquote');
  assert.deepEqual(
    quote.children.map((segment) => segment.type),
    ['element', 'callout', 'element']
  );
});

test('elements kept around a fence carry their attributes as React props', () => {
  const [wrapper] = splitChapter(
    `<div class="note" id="n" hidden onclick="alert(1)" data-x="1 &amp; 2"><video autoplay playsinline src="/a.mp4"></video>text &amp; more<br><!--code-snippet:%7B%7D--><pre>x</pre><!--/code-snippet--></div>`
  );
  assert.deepEqual(wrapper.props, { className: 'note', id: 'n', hidden: true, 'data-x': '1 & 2' });
  const [video, text, lineBreak, snippet] = wrapper.children;
  assert.deepEqual(video, {
    type: 'element',
    tag: 'video',
    props: { autoPlay: true, playsInline: true, src: '/a.mp4' },
  });
  assert.deepEqual(text, { type: 'text', text: 'text & more' });
  assert.deepEqual(lineBreak, { type: 'element', tag: 'br', props: {} });
  assert.equal(snippet.type, 'snippet');
});

test('a chapter without nested fences has no element segments', () => {
  const segments = split(
    `Intro.\n\n- a\n- b\n\n${fence('sh', 'ls')}\n\n<div class="aside">x</div>\n\n> quote\n`
  );
  assert.deepEqual(
    segments.map((segment) => segment.type),
    ['html', 'snippet', 'callout', 'html']
  );
});
