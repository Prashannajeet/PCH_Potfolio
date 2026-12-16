const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const definitions = JSON.parse(fs.readFileSync('assets/categories.json', 'utf8'));
const catalog = JSON.parse(fs.readFileSync('assets/portfolio.json', 'utf8'));
const items = catalog.map(photo => ({ dataset: { photoId: photo.id, categories: photo.categories.join(' '), collection: photo.collection }, hidden: false }));
const documentEvents = {}, windowEvents = {};
function button(key, level) { const states = {}; const badge = {}; return { dataset: { filter: key, level, emptyAware: level === 'sub' ? 'true' : undefined }, states, badge, classList: { toggle: (name, value) => { states[name] = value; } }, querySelector: () => badge, setAttribute() {}, addEventListener(name, fn) { this[name] = fn; } }; }
const buttons = [button('all', 'all'), ...definitions.main_categories.map(key => button(key, 'main')), ...['wildlife', 'tigers', 'antelopes', 'leopards', 'elephants', 'jackals', 'deer', 'small-cats', 'squirrels', 'architecture', 'art'].map(key => button(key, 'sub'))];
const groups = ['wildlife', 'architecture'].map(key => ({ dataset: { subcategoryFor: key }, hidden: true }));
const count = {}, empty = {}, description = {};
const viewerEvents = {}, position = {};
const nodes = { 'lightbox': { addEventListener: (name, fn) => { viewerEvents[name] = fn; }, classList: { contains: () => false } }, 'lightbox-position': position, 'portfolio-grid': { querySelectorAll: () => items }, 'gallery-count': count, 'gallery-empty': empty, 'category-description': description, 'category-definitions': { textContent: JSON.stringify(definitions) }, 'portfolio': { scrollIntoView() {} } };
const location = { hash: '' };
const document = { querySelectorAll: selector => selector === '.filter-button' ? buttons : selector === '[data-subcategory-for]' ? groups : items, getElementById: id => nodes[id] || null, addEventListener: (name, fn) => { documentEvents[name] = fn; } };
vm.runInNewContext(fs.readFileSync('gallery.js', 'utf8'), { document, window: { addEventListener: (name, fn) => { windowEvents[name] = fn; } }, location });
const shown = () => items.filter(item => !item.hidden);
const select = key => { const target = buttons.find(b => b.dataset.filter === key); if (target) target.click(); else { location.hash = '#' + key; windowEvents.hashchange(); } };
assert.deepEqual(buttons.filter(b => b.dataset.level === 'main').map(b => b.dataset.filter), ['wildlife', 'birds', 'landscape', 'architecture', 'portrait']);
assert.ok(groups.every(group => group.hidden));
for (const [key, expected] of Object.entries({ all: 67, wildlife: 24, tigers: 17, animals: 7, squirrels: 1, jackals: 2, deer: 1, leopards: 1, elephants: 1, 'small-cats': 1, antelopes: 0, birds: 28, portrait: 3, landscape: 0, architecture: 12, art: 1, 'bandhavgarh-2026': 14 })) {
  select(key);
  assert.equal(shown().length, expected, key);
  assert.equal(new Set(shown().map(item => item.dataset.photoId)).size, expected);
  if (key === 'portrait') { assert.equal(empty.hidden, true); assert.ok(shown().every(item => item.dataset.categories === 'portrait')); }
  if (key === 'landscape') assert.match(empty.textContent, /natural scenery/);
  if (key === 'birds') assert.ok(groups.every(group => group.hidden));
  if (key === 'tigers') { assert.equal(groups[0].hidden, false); assert.equal(buttons.find(b => b.dataset.filter === 'wildlife' && b.dataset.level === 'main').states['is-active'], true); }
  if (key === 'architecture') assert.ok(shown().some(item => item.dataset.photoId === 'kelpies-sculptures'));
  if (key === 'art') assert.equal(shown()[0].dataset.photoId, 'kelpies-sculptures');
}
for (const [hash, expected] of Object.entries({ portraits: 3, landscapes: 0, 'other-animals': 7, sculpture: 1, naturals: 24, antilopes: 0 })) { location.hash = '#' + hash; windowEvents.hashchange(); assert.equal(shown().length, expected, hash); }
select('tigers');
items.push({ dataset: { photoId: 'local-test-upload', categories: 'tigers wildlife', collection: 'uploads' }, hidden: false });
documentEvents['portfolio:updated']();
assert.equal(shown().length, 18);
select('wildlife');assert.equal(shown().length, 25);
select('birds');assert.equal(shown().length, 28);
viewerEvents['photograph:opened']({ detail: { item: shown()[27] } });
assert.equal(position.textContent, '28 / 28');
let animated = 0, cancelled = 0;
items.forEach(item => { item.animate = () => { animated++; return { cancel() { cancelled++; } }; }; });
select('birds');assert.equal(animated, 12, 'Only a screenful of images is animated');
select('wildlife');assert.equal(cancelled, 12, 'Rapid filter changes cancel stale transitions');
documentEvents['portfolio:motion-change']({ detail: { enabled: false } });
assert.equal(cancelled, 24);
document.body = { classList: { contains: () => true } };
select('birds');assert.equal(animated, 24, 'Paused motion skips filter animations');
console.log('Passed: five categories, nested filters, counts, aliases, uploads, viewer counter, bounded filter motion and cancellation.');
