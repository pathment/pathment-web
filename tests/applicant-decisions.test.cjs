const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');
const mod = { exports: {} };
new Function('module', 'exports', ts.transpileModule(fs.readFileSync(path.join(__dirname, '../lib/assessments/decisions.ts'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText)(mod, mod.exports);
const { topScores, matchesCheating, awaitingInvite } = mod.exports;
const people = [['a', '9.5'], ['b', 40], ['c', null], ['d', 40], ['e', 12], ['f', 0]].map(([id, assessmentScore]) => ({ id, assessmentScore }));
const ids = (n) => topScores(people, n).map((p) => p.id);

test('top scores compares numbers, keeps a tie whole and leaves out people without a score', () => {
  assert.deepEqual(ids(1), ['b', 'd']);
  assert.deepEqual(ids(3), ['b', 'd', 'e']);
  assert.deepEqual(ids(50), ['a', 'b', 'd', 'e', 'f']);
  assert.equal(topScores(people, null), people);
});

test('not checked means a paper nobody looked at, not a missing paper', () => {
  assert.equal(matchesCheating('unchecked', null, true), true);
  assert.equal(matchesCheating('unchecked', undefined, false), false);
  assert.equal(matchesCheating('clear', 'clear', true), true);
  assert.equal(matchesCheating('clear', null, true), false);
  assert.equal(matchesCheating('all', 'suspected', true), true);
});

test('the invite is owed only until it is sent', () => {
  assert.equal(awaitingInvite({ status: 'accepted', stage: 'accepted' }), true);
  assert.equal(awaitingInvite({ status: 'accepted', stage: 'programme_invited' }), false);
  assert.equal(awaitingInvite({ status: 'waitlisted', stage: 'reviewed' }), false);
});
