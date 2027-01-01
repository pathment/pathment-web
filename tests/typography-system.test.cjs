const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');

function walk(dir, ext) {
  return fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) return walk(file, ext);
    return ext.test(entry.name) ? [file] : [];
  });
}

const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const source = ['app', 'components', 'lib'].flatMap((dir) => walk(dir, /\.tsx?$/));
const offenders = (files, pattern) => files.filter((file) => pattern.test(read(file)));

test('Geist is loaded once, from the official package', () => {
  assert.match(read('lib/fonts.ts'), /geist\/font\/sans/);
  assert.match(read('app/layout.tsx'), /className=\{fontVariables\}/);
  assert.match(read('app/global-error.tsx'), /className=\{fontVariables\}/);
  assert.deepEqual(offenders(source, /next\/font\//), []);
});

test('components use the type scale, never a one-off pixel size', () => {
  assert.deepEqual(offenders(source, /text-\[[\d.]+px\]/), []);
});

test('stylesheets take their fonts from the tokens', () => {
  assert.deepEqual(offenders(walk('styles', /\.css$/), /font-family:(?!\s*(?:var\(--font-|inherit))/), []);
});
