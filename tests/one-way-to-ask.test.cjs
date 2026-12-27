/**
 * Pop-ups, questions and forms work one way.
 *
 * Twenty-odd pop-ups were each drawn by hand: most ignored Escape, left the
 * keyboard on the page behind, and had no name for a screen reader. Some
 * questions used the browser's own box. And clicking the name of most fields
 * did nothing, because the label was not tied to its field.
 */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');

function sources(dir, acc = []) {
  for (const entry of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    const rel = path.join(dir, entry.name);
    if (entry.isDirectory()) sources(rel, acc);
    else if (/\.tsx?$/.test(entry.name)) acc.push(rel);
  }
  return acc;
}

const files = [...sources('app'), ...sources('components'), ...sources('lib')];
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

test('questions are asked in the app, not in the browser\'s own box', () => {
  const stray = files.filter((rel) => /\bwindow\.(confirm|alert|prompt)\(|[^.\w](alert)\(/.test(read(rel)));
  assert.deepEqual(stray, [], 'use useConfirm or usePrompt from lib/context/ConfirmContext');
});

test('pop-ups are built on Modal', () => {
  // Things that take over the whole screen, or carry the dialog behaviour already.
  const own = [
    'components/ui/', 'components/proctoring/', 'components/apply/', 'components/onboarding/',
    'components/shared/Modal.tsx', 'components/admin/ui/ConfirmDialog.tsx',
    'components/shared/ImageCropUploader.tsx', 'components/shared/ChangelogMount.tsx',
    'components/shared/CommandPalette.tsx', 'components/shared/VideoPlayerModal.tsx',
    'components/shared/LiveMeetingOverlay.tsx', 'components/shared/PersistentCall.tsx', 'components/shared/LegacyDomainHandoff.tsx',
    'components/mentor/InterviewReviewDrawer.tsx', 'app/mentee/interviews/',
    'app/mentee/certificates/page.tsx', 'app/mentor/certificates/page.tsx',
  ];
  const stray = files
    .filter((rel) => !own.some((ok) => rel.split(path.sep).join('/').startsWith(ok)))
    .filter((rel) => /fixed inset-0[^"'`]*(items|justify)-center/.test(read(rel)));
  assert.deepEqual(stray, [], 'use Modal from components/shared/Modal');
});

test('a label is tied to the field under it', () => {
  const stray = files.flatMap((rel) => [...read(rel).matchAll(/<label\b((?:[^>]|=>)*)>((?:(?!<\/label>)[\s\S])*)<\/label>\s*<(input|select|textarea)\b/g)]
    .filter((m) => !/htmlFor/.test(m[1]) && !/<(input|select|textarea)\b/.test(m[2]))
    .map((m) => `${rel}: ${m[2].replace(/\s+/g, ' ').trim().slice(0, 40)}`));
  assert.deepEqual(stray, [], 'give the field an id and the label the same htmlFor');
});

test('menus open on a click, not only under a mouse', () => {
  assert.deepEqual(files.filter((rel) => /group-hover:visible/.test(read(rel))), [], 'use DropdownMenu or Dropdown');
});
