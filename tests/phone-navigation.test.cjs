/**
 * Getting around on a phone.
 *
 * The top bar used to sit above every drawer, so a drawer's title and close
 * button were hidden under it and a tap there opened the menu instead. And the
 * tabs at the bottom only help if each one leads somewhere the person can go.
 */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

const compiled = ts.transpileModule(read('lib/config/phoneTabs.ts'), { compilerOptions: { module: ts.ModuleKind.CommonJS } });
const mod = { exports: {} };
new Function('exports', 'module', 'require', compiled.outputText)(mod.exports, mod, require);
const { phoneTabs } = mod.exports;

const link = (p, extra = {}) => ({ path: p, label: p, ...extra });
const paths = (tabs) => tabs.map((t) => t.path);

test('the top bar sits below every drawer and dialog', () => {
  const nav = read('components/shared/Navigation.tsx');
  const bar = nav.match(/lg:hidden fixed top-0[^"]*z-\[?(\d+)/);
  const drawer = read('components/shared/Drawer.tsx').match(/zClass = "z-(\d+)"/);
  const tabs = [...read('components/shared/PhoneTabBar.tsx').matchAll(/fixed[^"]*z-\[(\d+)\]/g)].map((m) => Number(m[1]));
  assert.ok(bar && drawer && tabs.length === 3, 'the layers this test reads have moved');
  assert.ok(Number(bar[1]) < Number(drawer[1]));
  assert.ok(Math.max(...tabs) < Number(drawer[1]));
});

test('a mentor gets the four places they go most, in that order', () => {
  const links = ['/mentor/dashboard', '/mentor/review', '/mentor/messages', '/mentor/approvals', '/mentor/mentees', '/mentor/settings'].map((p) => link(p));
  assert.deepEqual(paths(phoneTabs(links, 'mentor')), ['/mentor/dashboard', '/mentor/approvals', '/mentor/mentees', '/mentor/messages']);
});

test('an admin without one area gets the next one they can open, never a dead tab', () => {
  const links = [
    link('/admin/dashboard'),
    link('/admin/clans', { preferenceKey: 'group:admin-people' }),
    link('/admin/messages'),
    link('/admin/settings'),
  ];
  assert.deepEqual(paths(phoneTabs(links, 'admin')), ['/admin/dashboard', '/admin/clans', '/admin/messages', '/admin/settings']);
});

test('the tabs are the same before and after permissions load', () => {
  const group = link('group:admin-people', { children: [link('/admin/clans'), link('/admin/users/mentors')] });
  const settled = link('/admin/clans', { preferenceKey: 'group:admin-people' });
  assert.deepEqual(paths(phoneTabs([link('/admin/dashboard'), group], 'admin')), paths(phoneTabs([link('/admin/dashboard'), settled], 'admin')));
});

test('a candidate in a selection round is offered only what the round has', () => {
  const links = ['/mentee/dashboard', '/mentee/tasks', '/mentee/messages', '/mentee/settings'].map((p) => link(p));
  assert.deepEqual(paths(phoneTabs(links, 'mentee')), ['/mentee/dashboard', '/mentee/tasks', '/mentee/messages', '/mentee/settings']);
});

test('what is pinned to the bottom of the screen leaves room for the tabs', () => {
  for (const file of ['components/mentor/MobileReviewActionBar.tsx', 'components/mentor/TodayTimeline.tsx', 'components/shared/LiveMeetingBanner.tsx', 'components/shared/PersistentCall.tsx', 'components/mentee/InterviewResumeBar.tsx', 'app/admin/layout.tsx', 'app/mentor/layout.tsx', 'app/mentee/layout.tsx']) {
    assert.match(read(file), /--phone-tabs/, file);
  }
});
