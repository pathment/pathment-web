/**
 * The Next compiler loses a space in one exact case: JSX text that starts with
 * a space, runs over more than one line, and holds a character code such as
 * &apos;. "50% of tasks" then reaches the page as "50%of tasks". Writing the
 * space as {' '} keeps it.
 */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..');

function tsxFiles(dir, acc = []) {
  for (const entry of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    const rel = path.join(dir, entry.name);
    if (entry.isDirectory()) tsxFiles(rel, acc);
    else if (entry.name.endsWith('.tsx')) acc.push(rel);
  }
  return acc;
}

/** After an icon the gap comes from the layout, so nothing is lost there. */
const isIcon = (node) => ts.isJsxSelfClosingElement(node)
  || (ts.isJsxExpression(node) && /<[A-Z]\w* [^>]*className="[^"]*\b[wh]-/.test(node.getText()));

test('no sentence loses the space next to bold or inserted text', () => {
  const lost = [];
  for (const rel of [...tsxFiles('app'), ...tsxFiles('components')]) {
    const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    const file = ts.createSourceFile(rel, src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const visit = (node) => {
      if (ts.isJsxText(node)) {
        const text = src.slice(node.pos, node.end);
        const before = node.parent.children[node.parent.children.indexOf(node) - 1];
        if (before && !isIcon(before) && /^[ \t]+\S/.test(text) && text.includes('\n') && /&#?\w+;/.test(text)) {
          lost.push(`${rel}:${file.getLineAndCharacterOfPosition(node.pos).line + 1}`);
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(file);
  }
  assert.deepEqual(lost, [], "start the text with {' '}");
});
