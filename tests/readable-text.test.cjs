const assert = require('node:assert/strict');
const test = require('node:test');
const { readFileSync, readdirSync } = require('node:fs');
const { join } = require('node:path');

const root = join(__dirname, '..');
const sources = ['app', 'components'].flatMap((dir) =>
  readdirSync(join(root, dir), { recursive: true })
    .filter((file) => file.endsWith('.tsx'))
    .map((file) => ({ file: join(dir, file), text: readFileSync(join(root, dir, file), 'utf8') })));

/** Every line of the app that `bad` matches, as file:line. */
const linesWhere = (bad) => sources.flatMap(({ file, text }) =>
  text.split('\n').flatMap((line, i) => (bad(line) ? [`${file}:${i + 1}`] : [])));

const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

/** The colours one block of a stylesheet sets, by the first block that sets `has`. */
const palette = (css, selector, has) => {
  const block = css.split('}').find((part) => part.includes(selector) && part.includes(has));
  assert.ok(block, `${selector} sets ${has}`);
  return Object.fromEntries([...block.matchAll(/(--[\w-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]));
};

const globals = readFileSync(join(root, 'styles/globals.css'), 'utf8');
const signedIn = readFileSync(join(root, 'styles/mentor-appearance.css'), 'utf8');
const plain = { '--color-slate-50': '#f8fafc', '--color-slate-100': '#f1f5f9' };
const GREY = '--color-slate-400:';
const THEMES = {
  'light, signed out': { ...plain, ...palette(globals, ':root {', GREY), '--card': '#ffffff' },
  'dark, signed out': palette(globals, '.dark {', GREY),
  'light, signed in': palette(signedIn, ':root:has(', GREY),
  'dark, signed in': palette(signedIn, ':root.dark:has(', GREY),
};

for (const [name, colours] of Object.entries(THEMES)) {
  test(`caption greys can be read: ${name}`, () => {
    for (const ink of ['--color-slate-400', '--color-slate-500']) {
      for (const paper of ['--card', '--canvas', '--color-slate-50'].filter((key) => colours[key])) {
        const ratio = contrast(colours[ink], colours[paper]);
        assert.ok(ratio >= 4.5, `${ink} on ${paper} is ${ratio.toFixed(2)}:1`);
      }
    }
  });
}

test('no text is smaller than 11px', () => {
  assert.deepEqual(linesWhere((line) => /text-\[([0-9]|10)(\.\d+)?px\]/.test(line)), []);
});

test('a control that appears on hover also appears on a touch screen', () => {
  // A picture's caption or a chart's tooltip is not a control: it takes no taps.
  const decoration = /pointer-events-none/;
  const hidden = linesWhere((line) =>
    /(^|[\s"'`])opacity-0\b/.test(line) && /group-hover(\/\w+)?:opacity-100/.test(line)
    && !line.includes('pointer-coarse:opacity-100') && !decoration.test(line));
  // Message reactions open with a long press on touch, as in other chat apps.
  assert.deepEqual(hidden.filter((at) => !at.includes('messages/MessageItem.tsx')), []);
});

test('a panel that is dark in both themes keeps its colours in dark mode', () => {
  // Without on-dark, bg-slate-900 turns near-white in dark mode, under white text.
  const inside = [
    'interviews/[taskId]/page.tsx', // the studio, marked once around the whole page
    'PlaylistPlayer.tsx', 'PersistentCall.tsx', 'LiveMeetingOverlay.tsx', // drawn inside a marked panel
    'PointsEarnedNotifier.tsx', // sets its own dark colours
  ];
  const unmarked = linesWhere((line) =>
    /(^|[\s"'`])bg-slate-(900|950)(\/95)?(?=[\s"'`])/.test(line) && !line.includes('on-dark'));
  assert.deepEqual(unmarked.filter((at) => !inside.some((file) => at.includes(file))), []);
});
