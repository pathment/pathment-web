const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');
const load = (file, req) => {
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', ts.transpileModule(fs.readFileSync(path.join(__dirname, '..', 'lib/assessments', file), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText)(mod, mod.exports, req);
  return mod.exports;
};
const { rowActions } = load('row-actions.ts', (name) => load(`${name.slice(2)}.ts`));
const paper = { status: 'under_review', stage: 'submitted', maxScore: 69, assessmentScore: null };

test('a paper is marked before anyone can be accepted', () => {
  const toMark = rowActions(paper);
  assert.equal(toMark.main, 'mark');
  assert.ok(!toMark.change.includes('accept'));
  const scored = rowActions({ ...paper, stage: 'reviewed', assessmentScore: 0 });
  assert.equal(scored.main, 'review');
  assert.ok(scored.change.includes('accept'));
});

test('sending is offered only until the paper is handed in', () => {
  assert.equal(rowActions({ status: 'pending', stage: 'added' }).main, 'send');
  const invited = rowActions({ status: 'assessment_sent', stage: 'assessment_sent', assessmentInvitedAt: '2026-01-01' });
  assert.equal(invited.main, 'view');
  assert.ok(invited.change.includes('send'));
  assert.ok(!rowActions(paper).change.includes('send'));
});

test('accepting and inviting are two steps', () => {
  const scored = { ...paper, stage: 'reviewed', assessmentScore: 40 };
  assert.deepEqual(rowActions(scored).change, ['accept', 'maybe', 'reject', 'remove']);
  assert.deepEqual(rowActions({ ...scored, status: 'waitlisted' }).change, ['accept', 'undecide', 'reject', 'remove']);
  const accepted = rowActions({ ...scored, status: 'accepted', stage: 'accepted' });
  assert.equal(accepted.main, 'invite');
  assert.deepEqual(accepted.change, ['maybe', 'undecide', 'reject', 'remove']);
});

test('once they were told, the decision is not offered again', () => {
  for (const stage of ['programme_invited', 'joined']) {
    const { main, change } = rowActions({ ...paper, status: 'accepted', stage, assessmentScore: 40 });
    assert.equal(main, 'review');
    assert.deepEqual(change, ['remove']);
  }
  assert.deepEqual(rowActions({ status: 'rejected', stage: 'rejected' }), { main: 'view', look: ['progress'], change: ['undecide', 'remove'] });
  assert.deepEqual(rowActions({ ...paper, status: 'removed' }), { main: 'view', look: [], change: [] });
});
