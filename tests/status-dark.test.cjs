const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const css = fs.readFileSync(path.join(root, 'styles/status-dark.css'), 'utf8');
const HUES = 'emerald|green|teal|cyan|sky|blue|indigo|violet|purple|pink|rose|red|orange|amber|yellow';
const LIGHT_ONLY = new RegExp(`(?<![\\w:/-])(?:hover:|focus:)?(?:text-(?:${HUES})-(?:[5-9]00|950)|bg-(?:${HUES})-(?:50|100|200)|border-(?:${HUES})-[123]00)(?:/\\d+)?(?![\\w/-])`, 'g');

const sources = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
  const full = path.join(dir, entry.name);
  if (entry.isDirectory()) return sources(full);
  return /\.tsx?$/.test(entry.name) ? [full] : [];
});

test('every status colour written for a light page has a dark mode version', () => {
  const used = new Set(['app', 'components', 'lib'].flatMap((dir) => sources(path.join(root, dir)))
    .flatMap((file) => fs.readFileSync(file, 'utf8').match(LIGHT_ONLY) || []));
  assert.ok(used.size > 50);
  const missing = [...used].filter((name) => {
    const selector = `.${name.replace(/[:/]/g, '\\$&')}`;
    return !css.includes(`${selector} `) && !css.includes(`${selector},`) && !css.includes(`${selector}:`);
  });
  assert.deepEqual(missing, [], 'add these to styles/status-dark.css');
});
