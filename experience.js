"use strict";

(() => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  if ('IntersectionObserver' in window && !reduced.matches) {
    const revealed = new WeakSet();
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.07 });
    const register = () => document.querySelectorAll('.reveal').forEach(element => {
      if (!revealed.has(element)) { revealed.add(element); observer.observe(element); }
    });
    document.body.classList.add('motion-ready');
    register();
    document.addEventListener('portfolio:updated', register);
  }

  const stage = document.querySelector('.hero-stage');
  const slides = [...document.querySelectorAll('[data-hero-slide]')];
  const buttons = [...document.querySelectorAll('[data-hero-index]')];
  const pause = document.getElementById('hero-pause');
  const caption = document.getElementById('hero-caption');
  if (!stage || slides.length < 2 || !pause) return;
  let active = 0, paused = reduced.matches, visible = true, timer;

  function show(index) {
    active = (index + slides.length) % slides.length;
    slides.forEach((slide, position) => {
      const selected = position === active;
      slide.classList.toggle('is-active', selected);
      slide.setAttribute('aria-hidden', String(!selected));
      buttons[position].classList.toggle('is-active', selected);
      buttons[position].setAttribute('aria-pressed', String(selected));
    });
    caption.textContent = slides[active].dataset.caption;
  }

  function schedule() {
    clearInterval(timer);
    pause.textContent = paused ? 'Play' : 'Pause';
    pause.setAttribute('aria-label', paused ? 'Play featured photographs' : 'Pause featured photographs');
    if (!paused && !document.hidden && visible) timer = setInterval(() => show(active + 1), 7000);
  }

  buttons.forEach(button => button.addEventListener('click', () => { show(Number(button.dataset.heroIndex)); schedule(); }));
  pause.addEventListener('click', () => { paused = !paused; schedule(); });
  document.addEventListener('visibilitychange', schedule);
  reduced.addEventListener('change', () => { if (reduced.matches) paused = true; schedule(); });
  if ('IntersectionObserver' in window) new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    schedule();
  }, { threshold: 0.1 }).observe(stage);
  schedule();
})();
