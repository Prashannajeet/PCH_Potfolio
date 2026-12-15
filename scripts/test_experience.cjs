const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
function scenario(reduced) {
  function node(dataset = {}) { const states = new Set(); return { dataset, events: {}, attributes: {}, textContent: '', classList: { add: key => states.add(key), toggle: (key, value) => value ? states.add(key) : states.delete(key), contains: key => states.has(key) }, setAttribute(key, value) { this.attributes[key] = value; }, addEventListener(key, fn) { this.events[key] = fn; } }; }
  const slides = ['Wildlife / The approach', "Birds / Kingfisher's pause", 'Architecture / Light under glass'].map(caption => node({ caption }));
  const buttons = slides.map((_, index) => node({ heroIndex: String(index) }));
  const pause = node(), caption = node(), stage = node(), reveal = node(), body = node();
  const listeners = {}, observers = [], timers = new Map(); let timerId = 0;
  const media = { matches: reduced, addEventListener: (_, fn) => { media.changed = fn; } };
  const document = { hidden: false, body, querySelector: () => stage, querySelectorAll: selector => selector === '.reveal' ? [reveal] : selector === '[data-hero-slide]' ? slides : selector === '[data-hero-index]' ? buttons : [], getElementById: id => id === 'hero-pause' ? pause : id === 'hero-caption' ? caption : null, addEventListener: (key, fn) => { listeners[key] = fn; } };
  class Observer { constructor(callback) { this.callback = callback; observers.push(this); } observe(target) { this.target = target; this.callback([{ target, isIntersecting: true }]); } unobserve() {} }
  vm.runInNewContext(fs.readFileSync('experience.js', 'utf8'), { window: { matchMedia: () => media, IntersectionObserver: Observer }, IntersectionObserver: Observer, document, setInterval: fn => { const id = ++timerId; timers.set(id, fn); return id; }, clearInterval: id => timers.delete(id) });
  return { document, slides, buttons, pause, caption, stage, body, media, listeners, observers, timers };
}
const normal = scenario(false);
assert.equal(normal.timers.size, 1);
normal.buttons[1].events.click();
assert.equal(normal.caption.textContent, "Birds / Kingfisher's pause");
assert.equal(normal.slides[1].attributes['aria-hidden'], 'false');
normal.pause.events.click();assert.equal(normal.timers.size, 0);assert.equal(normal.pause.textContent, 'Play');
normal.pause.events.click();assert.equal(normal.timers.size, 1);
normal.document.hidden = true;normal.listeners.visibilitychange();assert.equal(normal.timers.size, 0);
normal.document.hidden = false;normal.listeners.visibilitychange();assert.equal(normal.timers.size, 1);
const stageObserver = normal.observers.find(observer => observer.target === normal.stage);
stageObserver.callback([{ isIntersecting: false }]);assert.equal(normal.timers.size, 0);
stageObserver.callback([{ isIntersecting: true }]);assert.equal(normal.timers.size, 1);
normal.media.matches = true;normal.media.changed();assert.equal(normal.timers.size, 0);
const calm = scenario(true);
assert.equal(calm.timers.size, 0);
assert.equal(calm.body.classList.contains('motion-ready'), false);
console.log('Passed: hero controls, pause/play, tab visibility, off-screen pause and reduced-motion defaults.');
