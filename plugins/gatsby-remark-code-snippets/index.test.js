const { test } = require('node:test');
const assert = require('node:assert/strict');
const codeSnippets = require('./index.js');

const code = (meta, value = 'echo hi', lang = 'sh') => ({ type: 'code', lang, meta, value });
const paragraph = () => ({ type: 'paragraph', children: [{ type: 'text', value: 'Then:' }] });

const run = (...children) => {
  const markdownAST = { type: 'root', children };
  codeSnippets({ markdownAST });
  return markdownAST.children;
};

const SNIPPET = /^<!--code-snippet:([^>]*)-->$/;

// The metadata a fence's opening marker carries.
const read = (node) => JSON.parse(decodeURIComponent(SNIPPET.exec(node.value)[1]));

// Markers by name, fences by language; a snippet's opening marker shows its tab when it has one.
const outline = (children) =>
  children.map((node) => {
    if (node.type !== 'html') return `${node.type}:${node.lang}`;
    if (!SNIPPET.test(node.value)) return node.value;
    const { tab } = read(node);
    return tab === null ? 'snippet' : `snippet:${tab}`;
  });

const END = '<!--/code-snippet-->';

test('every fence is wrapped in a snippet marker that carries its metadata', () => {
  const children = run(code(undefined, 'const a = 1;', 'js'));
  assert.deepEqual(outline(children), ['snippet', 'code:js', END]);
  assert.deepEqual(read(children[0]), {
    language: 'js',
    title: null,
    copy: 'const a = 1;',
    tab: null,
  });
});

test('a fence without a language is a snippet too', () => {
  const children = run(code(undefined, 'plain text', null));
  assert.deepEqual(outline(children), ['snippet', 'code:null', END]);
  assert.deepEqual(read(children[0]), {
    language: null,
    title: null,
    copy: 'plain text',
    tab: null,
  });
});

test('the title comes from the lang query, which leaves the fence its bare language', () => {
  const children = run(code(undefined, 'a', 'js:title=src/App.js'));
  assert.equal(read(children[0]).title, 'src/App.js');
  assert.equal(children[1].lang, 'js');
});

test('clipboard=false leaves nothing to copy and keeps the title', () => {
  const children = run(code(undefined, 'a', 'js:title=src/App.js&clipboard=false'));
  assert.deepEqual(read(children[0]), {
    language: 'js',
    title: 'src/App.js',
    copy: null,
    tab: null,
  });
  assert.equal(children[1].lang, 'js');
});

test('diff fences copy only added and context lines, without markers', () => {
  const children = run(code(undefined, '-removed\n+added\n context', 'diff:title=src/a.js'));
  assert.equal(read(children[0]).copy, 'added\n context');
  assert.equal(children[1].value, '-removed\n+added\n context');
});

test('copy text survives the trip through an HTML comment byte for byte', () => {
  const value = 'npm i --save-dev "a" \'b\' `c` $d <e> --> <!-- &amp; é\n\ttab';
  const [marker] = run(code(undefined, value));
  assert.equal(read(marker).copy, value);
  // Nothing inside the marker can end the comment early or nest another one.
  const payload = SNIPPET.exec(marker.value)[1];
  assert.doesNotMatch(payload, /--|[<>]/);
});

test('info strings already in the content render a snippet instead of failing', () => {
  // A doubled colon: the query is empty, so the fence keeps its copy button.
  const doubled = run(code(undefined, '{}', 'json::clipboard=false'));
  assert.equal(doubled[1].lang, 'json');
  assert.equal(read(doubled[0]).copy, '{}');

  // A space after "title=": the path lands in the meta and there is no title.
  const spaced = run(code('src/app/task.spec.ts', '+a', 'diff:title='));
  assert.equal(spaced[1].lang, 'diff');
  assert.deepEqual(read(spaced[0]), { language: 'diff', title: null, copy: 'a', tab: null });
});

test('adjacent fences sharing a meta key become one group with a tab per fence', () => {
  const children = run(code('packageManager=npm'), code('packageManager=pnpm'));
  assert.deepEqual(outline(children), [
    '<!--code-tabs:packageManager-->',
    'snippet:npm',
    'code:sh',
    END,
    'snippet:pnpm',
    'code:sh',
    END,
    '<!--/code-tabs-->',
  ]);
});

test('the tab meta is consumed so nothing downstream sees it', () => {
  const children = run(code('packageManager=npm'));
  const fence = children.find((node) => node.type === 'code');
  assert.equal(fence.meta, undefined);
});

test('a meta that is not key=value is not a tab and stays on the fence', () => {
  const children = run(code('{1,3}', 'b', 'js'));
  assert.deepEqual(outline(children), ['snippet', 'code:js', END]);
  assert.equal(children[1].meta, '{1,3}');
});

test('quoted values are accepted and may contain spaces', () => {
  const children = run(code('framework="React Native"'), code('framework=vue'));
  assert.deepEqual(outline(children), [
    '<!--code-tabs:framework-->',
    'snippet:React Native',
    'code:sh',
    END,
    'snippet:vue',
    'code:sh',
    END,
    '<!--/code-tabs-->',
  ]);
});

test('the group key is encoded in its marker', () => {
  const [start] = run(code('my-group=a'));
  assert.equal(start.value, '<!--code-tabs:my%2Dgroup-->');
});

test('a node between two fences splits them into separate groups', () => {
  const children = run(code('packageManager=npm'), paragraph(), code('packageManager=pnpm'));
  assert.deepEqual(outline(children), [
    '<!--code-tabs:packageManager-->',
    'snippet:npm',
    'code:sh',
    END,
    '<!--/code-tabs-->',
    'paragraph:undefined',
    '<!--code-tabs:packageManager-->',
    'snippet:pnpm',
    'code:sh',
    END,
    '<!--/code-tabs-->',
  ]);
});

test('adjacent fences with different keys form separate groups', () => {
  const children = run(code('packageManager=npm'), code('framework=react'));
  assert.deepEqual(outline(children), [
    '<!--code-tabs:packageManager-->',
    'snippet:npm',
    'code:sh',
    END,
    '<!--/code-tabs-->',
    '<!--code-tabs:framework-->',
    'snippet:react',
    'code:sh',
    END,
    '<!--/code-tabs-->',
  ]);
});

test('a plain fence next to a tabbed one stays outside the group', () => {
  const children = run(code('packageManager=npm'), code(undefined, 'git init'));
  assert.deepEqual(outline(children), [
    '<!--code-tabs:packageManager-->',
    'snippet:npm',
    'code:sh',
    END,
    '<!--/code-tabs-->',
    'snippet',
    'code:sh',
    END,
  ]);
});

test('a tabbed fence keeps its title and its clipboard choice', () => {
  const children = run(code('packageManager=npm', 'a', 'sh:title=Terminal&clipboard=false'));
  assert.deepEqual(read(children[1]), {
    language: 'sh',
    title: 'Terminal',
    copy: null,
    tab: 'npm',
  });
});

test('a fence carrying more than one key fails the build with a clear message', () => {
  assert.throws(
    () => run(code('packageManager=npm framework=react')),
    /one tab key per fence.*packageManager=npm framework=react/
  );
});

test('two fences of a group with the same tab value fail the build with a clear message', () => {
  assert.throws(
    () => run(code('packageManager=npm'), code('packageManager=npm'), code('packageManager=yarn')),
    /tab "npm" appears twice in the "packageManager" group/
  );
});

test('the same tab value may come back in a later group', () => {
  const children = run(code('packageManager=npm'), paragraph(), code('packageManager=npm'));
  assert.equal(children.filter((node) => node.type === 'code').length, 2);
});

test('fences nested inside other nodes are handled too', () => {
  const list = {
    type: 'list',
    children: [
      {
        type: 'listItem',
        children: [paragraph(), code('packageManager=npm'), code('packageManager=yarn')],
      },
    ],
  };
  run(list);
  assert.deepEqual(outline(list.children[0].children), [
    'paragraph:undefined',
    '<!--code-tabs:packageManager-->',
    'snippet:npm',
    'code:sh',
    END,
    'snippet:yarn',
    'code:sh',
    END,
    '<!--/code-tabs-->',
  ]);
});
