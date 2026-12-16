const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync('site.js', 'utf8');
const start = source.indexOf('function protectPhotographs()');
assert.ok(start > 0);
const handlers = {};
const notice = { hidden: true };
const timers = new Map();
let nextTimer = 0;
let selectedText = '';
vm.runInNewContext(source.slice(start), {
  document: {
    getElementById: () => notice,
    addEventListener: (name, handler) => { handlers[name] = handler; },
  },
  window: { getSelection: () => ({ toString: () => selectedText }) },
  setTimeout: (callback) => { timers.set(++nextTimer, callback); return nextTimer; },
  clearTimeout: (id) => timers.delete(id),
});

const image = { closest: () => ({}) };
const frame = { closest: () => ({}) };
const keyboardCard = { closest: () => null, matches: () => true };
const ordinaryText = { closest: () => null, matches: () => false };
function fire(type, target) {
  const event = { target, prevented: false, preventDefault() { this.prevented = true; } };
  handlers[type](event);
  return event.prevented;
}
for (const target of [image, frame, keyboardCard]) {
  assert.equal(fire('contextmenu', target), true);
  assert.equal(fire('dragstart', target), true);
  assert.equal(fire('copy', target), true);
}
assert.equal(notice.hidden, false);
assert.equal(timers.size, 1, 'Repeated attempts replace the dismissal timer');
[...timers.values()][0]();
assert.equal(notice.hidden, true);
for (const type of ['contextmenu', 'dragstart', 'copy']) {
  assert.equal(fire(type, ordinaryText), false, type + ' remains available outside photos');
  assert.equal(fire(type, null), false);
}
selectedText = 'Caption or contact details';
assert.equal(fire('copy', keyboardCard), false, 'Text selections stay copyable');
assert.equal(handlers.keydown, undefined, 'No global keyboard-shortcut blocking');

for (const name of ['index.html', 'portfolio.html', 'birds.html', 'bandhavgarh.html', 'contact.html']) {
  const html = fs.readFileSync(name, 'utf8');
  const photographs = [...html.matchAll(/<span class="photo-frame[^\"]*"><img ([^>]+)>/g)];
  assert.ok(photographs.length > 0, name);
  for (const [, attributes] of photographs) assert.match(attributes, /draggable="false"/, name);
  assert.match(html, /id="photo-rights-notice" role="status" aria-live="polite" hidden/);
  assert.match(html, /Please request permission before copying or using images/);
}
assert.match(source, /image\.draggable = false/, 'Editor uploads are non-draggable');
const css = fs.readFileSync('styles.css', 'utf8');
assert.match(css, /\.photo-frame,\.photo-frame img\{[^}]*-webkit-touch-callout:none/);
assert.match(css, /\.photo-frame::before\{[^}]*position:absolute;inset:0/);
console.log('Passed: photo-only menu, drag and copy deterrents; normal text and keyboard access; static, viewer and uploaded images.');
