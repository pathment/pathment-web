const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

const read = (path) => readFileSync(join(__dirname, '..', path), 'utf8');
const quiz = read('app/mentee/quizzes/[taskId]/page.tsx');
const interview = read('app/mentee/interviews/[taskId]/page.tsx');

test('a quiz and an interview take the whole window, above the top bar', () => {
  const layer = (text, pattern) => Number(text.match(pattern)[1]);
  const attempt = layer(read('components/proctoring/AttemptScreen.tsx'), /fixed inset-0 z-\[(\d+)\]/);
  const topBar = layer(read('components/shared/Navigation.tsx'), /lg:hidden fixed top-0[^"]* z-\[?(\d+)/);
  const question = layer(read('components/admin/ui/ConfirmDialog.tsx'), /fixed inset-0 z-\[(\d+)\]/);
  assert.ok(attempt > topBar, 'the clock would sit under the top bar');
  assert.ok(attempt < question, 'a question would open behind the attempt');
  assert.match(quiz, /<AttemptScreen/);
  assert.match(interview, /<AttemptScreen/);
});

test('the interview never moves on or finishes by hand without going through the question', () => {
  assert.match(interview, /onClick=\{\(\) => void next\(\)\}/);
  assert.doesNotMatch(interview, /onClick=\{\(\) => (void )?advance\(/);
});

test('quiz panels follow the theme', () => {
  const boxes = quiz.split('\n').filter((line) => /\bbg-white\b/.test(line) && !/w-2 h-2 rounded-full/.test(line));
  assert.deepEqual(boxes, []);
});

test('ending a call asks first, whichever button is used', () => {
  const call = read('lib/context/CallContext.tsx');
  const end = call.slice(call.indexOf('const endHostCall'), call.indexOf('endReviewMeeting('));
  assert.match(end, /await confirm\(/);
  assert.match(read('components/shared/PersistentCall.tsx'), /onReadyToClose=\{onHungUp\}/);
});
