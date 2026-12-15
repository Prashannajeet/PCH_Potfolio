const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

class Element {
  constructor(tag) { this.tagName = tag; this.children = []; this.dataset = {}; this.events = {}; this.classList = { contains: () => false, add() {}, remove() {} }; }
  append(...nodes) { nodes.forEach(node => { node.parent = this; this.children.push(node); }); }
  appendChild(node) { this.append(node); }
  replaceChildren(...nodes) { this.children = []; this.append(...nodes); }
  setAttribute() {}
  addEventListener(name, fn) { this.events[name] = fn; }
  remove() { this.parent.children = this.parent.children.filter(node => node !== this); }
}
const data = new Map();
const session = new Map([['pp_template_demo_editor_unlocked', 'true']]);
const photosKey = 'pp_template_demo_photos_v1';
data.set(photosKey, JSON.stringify([{ id: 'fixture', title: 'Local fixture', category: 'wildlife', dataUrl: 'data:image/webp;base64,AA==' }]));
const list = new Element('div'), grid = new Element('div'), status = new Element('p');
const nodes = { 'uploaded-list': list, 'portfolio-grid': grid, 'upload-status': status, 'category-definitions': { textContent: fs.readFileSync('assets/categories.json', 'utf8') } };
let failWrite = false;
const context = vm.createContext({
  document: { getElementById: id => nodes[id] || null, createElement: tag => new Element(tag), createTextNode: text => ({ textContent: text }), querySelector: () => null, querySelectorAll: () => grid.children, addEventListener() {}, dispatchEvent() {}, body: new Element('body') },
  window: { location: { hash: '#site-editor', search: '' }, addEventListener() {} },
  localStorage: { getItem: key => data.get(key) || null, setItem: (key, value) => { if (failWrite) throw new Error('Quota fixture'); data.set(key, value); }, removeItem: key => data.delete(key) },
  sessionStorage: { getItem: key => session.get(key) || null, setItem: (key, value) => session.set(key, value), removeItem: key => session.delete(key) },
  URLSearchParams, Event: class { constructor(type) { this.type = type; } }, console: { warn() {}, error() {} },
});
vm.runInContext(fs.readFileSync('site.js', 'utf8'), context);
const change = value => { const select = { value, dataset: { categoryId: 'fixture' } }; select.closest = () => select; list.events.change({ target: select }); };
change('tigers');
assert.equal(JSON.parse(data.get(photosKey))[0].category, 'tigers');
assert.equal(grid.children[0].dataset.categories, 'tigers wildlife');
change('art');
assert.equal(grid.children[0].dataset.categories, 'art architecture');
session.delete('pp_template_demo_editor_unlocked');
change('portrait');
assert.equal(JSON.parse(data.get(photosKey))[0].category, 'art', 'Locked editor cannot change a category');
session.set('pp_template_demo_editor_unlocked', 'true');
failWrite = true;
change('birds');
assert.equal(JSON.parse(data.get(photosKey))[0].category, 'art', 'Failed storage writes preserve the previous photo');
assert.match(status.textContent, /could not be saved/);
assert.equal(JSON.parse(data.get(photosKey))[0].dataUrl, 'data:image/webp;base64,AA==');
console.log('Passed: local category editing, parent tags, locked-editor guard, storage failure, and photo-data preservation.');
