/**
 * Clicking a notification opens what it is about, in the clan it is about.
 */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

const link = {};
vm.runInNewContext(
  ts.transpileModule(read('lib/utils/notification-link.ts'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText,
  { exports: link, module: { exports: link } },
);

const { notificationHref, clanToOpen } = link;

test('a link that is right is left alone', () => {
  const row = { actionUrl: '/mentor/approvals?task=t1' };
  assert.equal(notificationHref(row, 'mentor', ['mentor']), '/mentor/approvals?task=t1');
  assert.equal(notificationHref({ actionUrl: null }, 'mentor', ['mentor']), null);
});

test('rows written before the links were fixed still open', () => {
  assert.equal(notificationHref({ actionUrl: '/' }, 'mentee', ['mentee']), '/mentee/dashboard');
  assert.equal(notificationHref({ actionUrl: '/mentee/profile/progress' }, 'mentee', ['mentee']), '/mentee/gamification');
  assert.equal(
    notificationHref({ actionUrl: '/admin/clans/r1?tab=shortlist' }, 'admin', ['admin']),
    '/admin/pools/rounds/r1?tab=selection',
  );
  assert.equal(notificationHref({ actionUrl: '/admin/top-performers' }, 'mentor', ['mentor']), '/mentor/top-performers');
  assert.equal(notificationHref({ actionUrl: '/admin/top-performers' }, 'admin', ['admin']), '/admin/top-performers');
});

test('a mentor told about a post reads it as a mentor', () => {
  const row = { actionUrl: '/mentee/community', relatedEntityType: 'community_post', relatedEntityId: 'p1' };
  assert.equal(notificationHref(row, 'mentor', ['mentor']), '/mentor/community?post=p1');
  assert.equal(notificationHref(row, 'mentee', ['mentee']), '/mentee/community?post=p1');
  // Holding both, the link's own portal stands.
  assert.equal(notificationHref(row, 'mentor', ['mentor', 'mentee']), '/mentee/community?post=p1');
});

test('the clan is switched only when it is another clan they hold', () => {
  const held = { mentor: [{ id: 'a' }, { id: 'b' }], mentee: [{ id: 'c' }] };
  const at = { mentor: 'a', mentee: 'c' };
  const go = (clanId, href, now = at) => {
    const found = clanToOpen({ clanId }, href, held, now);
    return found && `${found.portal}:${found.clanId}`;
  };

  assert.equal(go('b', '/mentor/review'), 'mentor:b');
  assert.equal(go('a', '/mentor/review'), null);
  assert.equal(go('zzz', '/mentor/review'), null, 'a clan they have left');
  assert.equal(go('b', '/mentor/review', { mentor: 'all', mentee: 'c' }), null, 'All clans already has it');
  assert.equal(go('c', '/mentee/tasks', { mentor: 'a', mentee: 'pool:p' }), 'mentee:c');
  assert.equal(go('b', '/admin/requests'), null);
  assert.equal(go(null, '/mentor/review'), null);
});

test('the bell and the full list open a notification the same way', () => {
  for (const file of ['components/shared/NotificationDrawer.tsx', 'components/shared/notifications/NotificationsPage.tsx']) {
    const source = read(file);
    assert.match(source, /useOpenNotification\(/, file);
    assert.doesNotMatch(source, /push\([^)]*actionUrl/, `${file} must not skip the clan switch`);
  }
});
