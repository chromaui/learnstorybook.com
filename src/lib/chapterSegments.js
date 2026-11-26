// Splits a chapter's rendered HTML into the parts the chapter renders with components:
//
// - snippets and tab groups, which plugins/gatsby-remark-code-snippets marked up with comments:
//
//     <!--code-snippet:METADATA--> ...html... <!--/code-snippet-->
//     <!--code-tabs:GROUP--> ...snippets... <!--/code-tabs-->
//
//   METADATA is encoded JSON (language, title, copy, tab) and GROUP is encoded too;
//
// - callouts, which authors write as `<div class="aside">` (or `<p class="aside">`), with the
//   variant as a second class and options in data attributes;
//
// - the HTML in between, as it was written.
//
// A fence or an aside can sit inside other HTML: a list item, a `<details>`, a `<div>` that sets
// the text direction. The elements around it are then kept as elements, each with its own
// content split in turn, so the chapter keeps its structure.
//
// This runs when the site is built (gatsby-node.js adds the result to each chapter as the
// `segments` field), so the HTML parser is not part of what readers download. Keep it out of
// modules the browser loads.

import { parseDocument } from 'htmlparser2';
import { attributesToProps } from 'html-react-parser';

const GROUP_START = 'code-tabs:';
const GROUP_END = '/code-tabs';
const SNIPPET_START = 'code-snippet:';
const SNIPPET_END = '/code-snippet';
const MARKERS = [GROUP_START, GROUP_END, SNIPPET_START, SNIPPET_END];

const VARIANTS = ['neutral', 'positive', 'info', 'warning', 'prompt'];

// Elements whose text stands apart from what follows when a callout is read as plain text.
const BLOCKS = new Set(['p', 'div', 'pre', 'blockquote', 'ul', 'ol', 'h1', 'h2', 'h3', 'h4']);
const LINES = new Set(['li', 'br']);

const isElement = (node) => node.type === 'tag';
const isMarker = (node, marker) => node.type === 'comment' && node.data.startsWith(marker);
const isAnyMarker = (node) => MARKERS.some((marker) => isMarker(node, marker));

const classesOf = (node) => (node.attribs.class ?? '').split(/\s+/);

const isAside = (node) =>
  isElement(node) &&
  (node.name === 'div' || node.name === 'p') &&
  classesOf(node).includes('aside');

// Whether a snippet, a tab group or a callout starts somewhere inside the node.
const holdsParts = (node) =>
  (node.children ?? []).some(
    (child) =>
      isMarker(child, GROUP_START) ||
      isMarker(child, SNIPPET_START) ||
      isAside(child) ||
      holdsParts(child)
  );

// What a reader sees of a node, as plain text: blocks are a blank line apart.
const rawTextOf = (node) => {
  if (node.type === 'text') return node.data;
  if (!node.children) return '';
  const text = node.children.map(rawTextOf).join('');
  if (BLOCKS.has(node.name)) return `${text}\n\n`;
  if (LINES.has(node.name)) return `${text}\n`;
  return text;
};

const textOf = (node) =>
  rawTextOf(node)
    .replace(/[ \t]*\n[ \t]*/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

const parseMetadata = (encoded) => {
  let metadata = {};
  try {
    metadata = JSON.parse(decodeURIComponent(encoded)) ?? {};
  } catch {
    // Metadata the plugin did not write; the snippet still shows, without a title or a button.
  }
  return {
    language: metadata.language ?? null,
    title: metadata.title ?? null,
    copy: metadata.copy ?? null,
    tab: metadata.tab ?? null,
  };
};

// Attributes as React takes them (className, a style object, true for bare attributes). Inline
// event handlers are text here and cannot be props, so they are left out.
const propsOf = (node) =>
  Object.fromEntries(
    Object.entries(attributesToProps(node.attribs)).filter(([name]) => !/^on/i.test(name))
  );

/**
 * @typedef {{type: 'html', html: string}} HtmlSegment
 * @typedef {{language: string | null, title: string | null, copy: string | null, html: string}} Snippet
 * @typedef {{type: 'snippet'} & Snippet} SnippetSegment
 * @typedef {{type: 'tabs', group: string, tabs: Array<{id: string} & Snippet>}} TabsSegment
 * @typedef {{label: string, copy: string} | {label: string, href: string}} CalloutAction
 * @typedef {{type: 'callout', variant: string, title: string | null, icon: string | null,
 *   action: CalloutAction | null, children: Segment[]}} CalloutSegment
 * @typedef {{type: 'element', tag: string, props: object, children?: Segment[], html?: string}} ElementSegment
 * @typedef {{type: 'text', text: string}} TextSegment
 * @typedef {HtmlSegment | SnippetSegment | TabsSegment | CalloutSegment | ElementSegment | TextSegment} Segment
 *
 * @param {string} html
 * @returns {Segment[]}
 */
export function splitChapter(html) {
  const htmlOf = (nodes) =>
    nodes.length > 0 ? html.slice(nodes[0].startIndex, nodes.at(-1).endIndex + 1).trim() : '';

  // The snippet whose opening marker is nodes[start], and the index of its closing marker.
  const readSnippet = (nodes, start) => {
    const end = nodes.findIndex((node, index) => index > start && isMarker(node, SNIPPET_END));
    if (end === -1) return null;
    const metadata = parseMetadata(nodes[start].data.slice(SNIPPET_START.length));
    return { end, snippet: { ...metadata, html: htmlOf(nodes.slice(start + 1, end)) } };
  };

  const readTabs = (nodes) => {
    const tabs = [];
    for (let index = 0; index < nodes.length; index += 1) {
      const found = isMarker(nodes[index], SNIPPET_START) ? readSnippet(nodes, index) : null;
      if (found) {
        const { tab, ...snippet } = found.snippet;
        tabs.push({ id: tab ?? String(tabs.length), ...snippet });
        index = found.end;
      }
    }
    return tabs;
  };

  const readAction = (node, variant) => {
    const label = node.attribs['data-action-label'];
    if (label && node.attribs['data-action-copy']) {
      return { label, copy: node.attribs['data-action-copy'] };
    }
    if (label && node.attribs['data-action-href']) {
      return { label, href: node.attribs['data-action-href'] };
    }
    // A prompt is there to be copied: without an action of its own it offers its text.
    const text = variant === 'prompt' ? textOf(node) : '';
    return text ? { label: label || 'Copy prompt', copy: text } : null;
  };

  const readCallout = (node) => {
    const variant = classesOf(node).find((name) => VARIANTS.includes(name)) ?? 'neutral';
    return {
      type: 'callout',
      variant,
      title: node.attribs['data-title'] || null,
      icon: node.attribs['data-icon'] || null,
      action: readAction(node, variant),
      children: split(node.children, false),
    };
  };

  // A node with no snippet or callout in it, as a child of an element that is kept: on its own,
  // because its siblings are elements too.
  const readPlainChild = (node) => {
    if (node.type === 'text') {
      // Line breaks between blocks are formatting, not content.
      const formatting = !node.data.trim() && node.data.includes('\n');
      return formatting ? null : { type: 'text', text: node.data };
    }
    if (!isElement(node)) return null;
    const inner = htmlOf(node.children);
    return { type: 'element', tag: node.name, props: propsOf(node), ...(inner && { html: inner }) };
  };

  // `kept` says the nodes are the children of an element that is kept as an element. There, each
  // node is a segment of its own; elsewhere, nodes without parts are runs of HTML.
  function split(nodes, kept) {
    const segments = [];
    let run = [];

    const flush = () => {
      const chunk = htmlOf(run);
      if (chunk) segments.push({ type: 'html', html: chunk });
      run = [];
    };
    const push = (segment) => {
      flush();
      if (segment) segments.push(segment);
    };

    for (let index = 0; index < nodes.length; index += 1) {
      const node = nodes[index];

      if (isMarker(node, GROUP_START)) {
        const end = nodes.findIndex((other, at) => at > index && isMarker(other, GROUP_END));
        // An unterminated marker cannot come from the plugin; it is dropped like any stray one.
        if (end === -1) {
          flush();
        } else {
          push({
            type: 'tabs',
            group: decodeURIComponent(node.data.slice(GROUP_START.length)),
            tabs: readTabs(nodes.slice(index + 1, end)),
          });
          index = end;
        }
      } else if (isMarker(node, SNIPPET_START)) {
        const found = readSnippet(nodes, index);
        if (!found) {
          flush();
        } else {
          const { tab, ...snippet } = found.snippet;
          push({ type: 'snippet', ...snippet });
          index = found.end;
        }
      } else if (isAnyMarker(node)) {
        flush();
      } else if (isAside(node)) {
        push(readCallout(node));
      } else if (isElement(node) && holdsParts(node)) {
        push({
          type: 'element',
          tag: node.name,
          props: propsOf(node),
          children: split(node.children, true),
        });
      } else if (kept) {
        push(readPlainChild(node));
      } else {
        run.push(node);
      }
    }
    flush();

    return segments;
  }

  const document = parseDocument(html, { withStartIndices: true, withEndIndices: true });
  return split(document.children, false);
}
