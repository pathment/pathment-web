const assert = require('node:assert/strict');
const test = require('node:test');
const { readFileSync, existsSync } = require('node:fs');
const { dirname, join } = require('node:path');
const ts = require('typescript');

const root = join(__dirname, '..');
const read = (path) => readFileSync(join(root, path), 'utf8');

/** Load one of the app's plain TypeScript files, with the files it imports beside it. */
function load(path) {
  const mod = { exports: {} };
  const js = ts.transpileModule(read(path), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const req = (name) => {
    const beside = join(dirname(path), `${name}.ts`);
    return name.startsWith('.') && existsSync(join(root, beside)) ? load(beside) : require(name);
  };
  new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
  return mod.exports;
}

const { applicationErrors } = load('lib/config/applyForm.ts');
const { withTyped } = load('lib/utils/typed-list.ts');
const { isOffline } = load('lib/utils/api-error.ts');

const fields = [
  { key: 'phone', type: 'phone', label: 'Phone', required: true },
  { key: 'why', type: 'textarea', label: 'Why?', required: true },
  { key: 'github', type: 'url', label: 'GitHub' },
];
const check = (form, more) => applicationErrors(form, { level: '', needsLevel: false, fields, isPhone: (v) => v.length > 8, ...more });
const good = { firstName: 'Sana', lastName: 'Test', email: 'sana@example.com', phone: '+923001234567', why: 'To learn' };

test('an application names every problem at once, in the order of the form', () => {
  assert.deepEqual(Object.keys(check({}, { needsLevel: true })), ['firstName', 'lastName', 'email', 'level', 'phone', 'why']);
});

test('a complete application has nothing wrong, and an optional answer may be empty', () => {
  assert.deepEqual(check(good), {});
});

test('an answer in the wrong format is caught, required or not', () => {
  const wrong = check({ ...good, email: 'sana', phone: '+92', github: 'my page' });
  assert.deepEqual(Object.keys(wrong), ['email', 'phone', 'github']);
});

test('only spaces is not an answer', () => {
  assert.deepEqual(Object.keys(check({ ...good, firstName: '  ', why: ' ' })), ['firstName', 'why']);
});

test('a goal typed but not added still counts, once', () => {
  assert.deepEqual(withTyped([], ' Learn React '), ['Learn React']);
  assert.deepEqual(withTyped(['Learn React'], 'Learn React'), ['Learn React']);
  assert.deepEqual(withTyped(['Learn React'], '  '), ['Learn React']);
});

test('no connection is told apart from a refusal by the server', () => {
  assert.equal(isOffline({ isAxiosError: true, code: 'ERR_NETWORK' }), true);
  assert.equal(isOffline({ isAxiosError: true, response: { status: 401 } }), false);
  assert.equal(isOffline(new Error('Invalid login response structure')), false);
});

test('public pages keep their own light colours in dark mode', () => {
  // Dark mode turns the neutrals over on <html>; without these, public text is near-white on white.
  const css = read('styles/public-appearance.css');
  for (const step of [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]) assert.match(css, new RegExp(`--color-slate-${step}:`));
  assert.match(read('styles/globals.css'), /@custom-variant dark \(.*data-public-appearance/);
});
