"use strict";

(() => {
  const buttons = [...document.querySelectorAll('.filter-button')];
  const grid = document.getElementById('portfolio-grid');
  const count = document.getElementById('gallery-count');
  const empty = document.getElementById('gallery-empty');
  const description = document.getElementById('category-description');
  const definitions = JSON.parse(document.getElementById('category-definitions')?.textContent || '{}');
  const viewer = document.getElementById('lightbox');
  const previous = document.getElementById('previous-photo');
  const next = document.getElementById('next-photo');
  const position = document.getElementById('lightbox-position');
  const filterAnimations = new Map();
  let activeFilter = 'all';
  let openedItem = null;
  let originalTrigger = null;

  function rootOf(value) {
    const seen = new Set();
    while (definitions.categories?.[value]?.parent && !seen.has(value)) {
      seen.add(value);
      value = definitions.categories[value].parent;
    }
    return definitions.main_categories?.includes(value) ? value : null;
  }

  function matches(item, value) {
    if (value === 'all') return true;
    if (definitions.collections?.[value]) return item.dataset.collection === value;
    return (item.dataset.categories || '').split(' ').includes(value);
  }

  function cancelFilterAnimations() {
    filterAnimations.forEach(animation => animation.cancel());
    filterAnimations.clear();
  }

  function filter(value, animate = false) {
    if (!grid || !buttons.length) return;
    cancelFilterAnimations();
    activeFilter = value;
    const items = [...grid.querySelectorAll('.gallery-item')];
    let shown = 0;
    items.forEach(item => {
      item.hidden = !matches(item, value);
      if (!item.hidden) shown++;
    });
    const root = rootOf(value);
    buttons.forEach(button => {
      const key = button.dataset.filter;
      const active = button.dataset.level === 'main' ? key === root : key === value;
      const available = items.filter(item => matches(item, key)).length;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
      const badge = button.querySelector?.('.filter-count');
      if (badge) badge.textContent = available;
      if (button.dataset.emptyAware === 'true') button.hidden = available === 0 && key !== value;
    });
    document.querySelectorAll('[data-subcategory-for]').forEach(group => {
      group.hidden = group.dataset.subcategoryFor !== root;
    });
    if (count) count.textContent = `${shown} photograph${shown === 1 ? '' : 's'}`;
    const info = definitions.categories?.[value] || definitions.collections?.[value] || definitions.all;
    if (description) description.textContent = info?.description || '';
    if (empty) {
      empty.hidden = shown !== 0;
      empty.textContent = info?.empty || 'No photographs in this collection yet.';
    }
    if (animate && !window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches && !document.body?.classList.contains('motion-paused')) {
      // Animate only the first screenful, not every image in a large collection.
      items.filter(item => !item.hidden).slice(0, 12).forEach((item, index) => {
        if (!item.animate) return;
        const animation = item.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'translateY(0)' }], {
          duration: 420, delay: Math.min(index * 25, 125), easing: 'cubic-bezier(.22,1,.36,1)',
        });
        filterAnimations.set(item, animation);
        animation.onfinish = () => { if (filterAnimations.get(item) === animation) filterAnimations.delete(item); };
      });
    }
  }

  function filterFromHash() {
    const aliases = { naturals: 'wildlife', portraits: 'portrait', landscapes: 'landscape', 'other-animals': 'animals', sculpture: 'art', antilopes: 'antelopes' };
    const key = location.hash.slice(1);
    const requested = aliases[key] || key;
    if (requested === 'all' || definitions.categories?.[requested] || definitions.collections?.[requested]) {
      filter(requested);
      document.getElementById('portfolio')?.scrollIntoView({ block: 'start' });
    }
  }

  buttons.forEach(button => button.addEventListener('click', () => {
    filter(button.dataset.filter, true);
    if (typeof history !== 'undefined' && location.hash !== '#site-editor') {
      const hash = button.dataset.filter === 'all' ? '' : '#' + button.dataset.filter;
      history.replaceState(null, '', location.pathname + location.search + hash);
    }
  }));
  document.addEventListener('portfolio:updated', () => filter(activeFilter));
  document.addEventListener('portfolio:motion-change', event => {
    if (!event.detail.enabled) cancelFilterAnimations();
  });
  window.addEventListener('hashchange', filterFromHash);
  filter('all');
  filterFromHash();

  function visiblePhotos() {
    return [...document.querySelectorAll('.gallery-item')].filter(item => !item.hidden);
  }

  function move(direction) {
    const photos = visiblePhotos();
    if (!photos.length) return;
    const index = photos.indexOf(openedItem);
    openLightbox(photos[(index + direction + photos.length) % photos.length]);
  }

  previous?.addEventListener('click', () => move(-1));
  next?.addEventListener('click', () => move(1));
  viewer?.addEventListener('photograph:opened', event => {
    if (!openedItem) originalTrigger = event.detail.item;
    openedItem = event.detail.item;
    if (position) {
      const photos = visiblePhotos();
      position.textContent = `${String(photos.indexOf(openedItem) + 1).padStart(2, '0')} / ${String(photos.length).padStart(2, '0')}`;
    }
  });
  viewer?.addEventListener('photograph:closed', () => {
    originalTrigger?.focus({ preventScroll: true });
    openedItem = null;
    originalTrigger = null;
  });
  document.addEventListener('keydown', event => {
    if (!viewer?.classList.contains('is-open')) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      move(event.key === 'ArrowRight' ? 1 : -1);
    }
    if (event.key === 'Tab') {
      const controls = [...viewer.querySelectorAll('button')].filter(button => !button.hidden && !button.disabled);
      const first = controls[0], last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });
})();
