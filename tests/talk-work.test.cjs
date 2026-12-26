/** When watching finishes a talk task, and what the mentee is told about it. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

function load(file, requires = {}) {
  const { outputText } = ts.transpileModule(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } });
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', 'process', outputText)(mod, mod.exports, (id) => requires[id], { env: {} });
  return mod.exports;
}
const { finishesByWatching, watchNote } = load('lib/tasks/talk-work.ts', { '@/lib/utils/video': load('lib/utils/video.ts') });

const measured = { url: 'https://safestream-learn.vercel.app/watch/a1ab3ad6-8376-4d8f-a6de-3b5ee8f96784' };
const youtube = { url: 'https://youtu.be/SxdOUGdseq4' };
const task = (over = {}) => ({ status: 'assigned', type: 'talk', talks: [measured], currentSubmissionVersion: 0, ...over });

test('watching SafeStream talks finishes a talk task', () => {
  assert.equal(finishesByWatching(task()), true);
  assert.match(watchNote(task()), /finish the talk, this goes to your mentor by itself/);
  assert.match(watchNote(task({ talks: [measured, measured] })), /finish every talk/);
});

test('it is not promised where the server would not hand it in', () => {
  for (const other of [
    task({ talks: [measured, youtube] }),
    task({ type: 'reading' }),
    task({ status: 'revision_needed' }),
    task({ currentSubmissionVersion: 1, status: 'in_progress' }),
  ]) {
    assert.equal(finishesByWatching(other), false);
    assert.match(watchNote(other), /Submit your work when you are done/);
  }
});

test('a talk that ends on a tick is never said to go to the mentor', () => {
  assert.match(watchNote(task({ selfAssigned: true })), /ticked off when you finish/);
  assert.match(watchNote(task({ selfAssigned: true, talks: [measured, youtube] })), /Mark it as watched/);
});

test('nothing is said when no time can be saved', () => {
  assert.equal(watchNote(task({ talks: [youtube] })), null);
  assert.equal(watchNote(task({ status: 'submitted' })), null);
  assert.equal(watchNote(task(), true), null);
});
