/**
 * One look across the mentor, mentee and admin screens.
 *
 * Titles had drifted into six sizes, each screen drew its own tabs, dates read
 * "12/13/2026" on one screen and "Dec 13, 2026" on the next, and a mentor's
 * clan was called a cohort, which is an intake season. This guards the cleanup,
 * so a new screen that starts its own style fails here.
 */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');

function tsxFiles(dir, acc = []) {
  for (const entry of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    const rel = path.join(dir, entry.name);
    if (entry.isDirectory()) tsxFiles(rel, acc);
    else if (entry.name.endsWith('.tsx')) acc.push(rel);
  }
  return acc;
}

const pages = [...tsxFiles('app/mentor'), ...tsxFiles('app/mentee')];
const adminPages = tsxFiles('app/admin');
const screens = [...pages, ...tsxFiles('components/mentor'), ...tsxFiles('components/mentee')];

function linesMatching(files, pattern) {
  return files.flatMap((rel) =>
    fs.readFileSync(path.join(ROOT, rel), 'utf8').split('\n')
      .flatMap((line, i) => (pattern.test(line) ? [`${rel}:${i + 1}`] : [])));
}

test('every page title uses the shared style', () => {
  // The dashboards' welcome banners, and the full-screen quiz and interview,
  // are not ordinary pages. The report's second title is only for printing.
  const own = /(dashboard|quizzes\/\[taskId\]|interviews\/\[taskId\])\/page\.tsx$/;
  const stray = linesMatching(pages.filter((rel) => !own.test(rel)), /<h1(?![^>]*page-title)/)
    .filter((at) => !at.startsWith(path.join('app', 'mentor', 'reports')));
  assert.deepEqual(stray, [], 'give the <h1> the page-title class');
});

test('tabs inside a page come from TabBar', () => {
  assert.deepEqual(linesMatching(screens, /-mb-px[^"'`]*border-b-2/), [], 'use TabBar from components/admin/ui');
});

test('dates are never left to the browser\'s numeric format', () => {
  assert.deepEqual(linesMatching([...screens, ...adminPages, ...tsxFiles('components/admin')], /\.toLocaleDateString\(\)|new Date\(.*\)\.toLocaleString\(\)/), [],
    'use formatDate or formatDateTime from lib/utils/datetime');
});

test('a mentor\'s group is a clan, not a cohort', () => {
  assert.deepEqual(linesMatching(screens, />[^<>{}=]*\bcohort\b[^<>{}=]*<|\b(your|the|Your) cohort\b(?=[^'"`]*['"`<])|label: '[^']*[Cc]ohort/), []);
});

test('admin pages share one header', () => {
  // One record's own page (its name, picture and actions), and the overview's banner.
  const own = /(\[id\]|dashboard)\//;
  assert.deepEqual(linesMatching(adminPages.filter((rel) => !own.test(rel)), /<h1/), [], 'use PageHeader from components/admin/ui');
});
