"use strict";

(() => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const motion = document.getElementById('motion-toggle');
  let quiet = false;
  try { quiet = localStorage.getItem('pp_motion_paused_v1') === 'true'; } catch (_) { /* Storage is optional. */ }
  const motionAllowed = () => !reduced.matches && !quiet;
  const revealed = new WeakSet();
  const observer = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.07 }) : null;

  function register() {
    if (observer && motionAllowed()) document.body.classList.add('motion-ready');
    document.querySelectorAll('.reveal').forEach((element, index) => {
      if (!motionAllowed() || !observer) element.classList.add('is-visible');
      else if (!revealed.has(element)) {
        revealed.add(element);
        element.style.setProperty('--reveal-delay', `${index % 3 * 55}ms`);
        observer.observe(element);
      }
    });
  }
  document.addEventListener('portfolio:updated', register);
  const stage = document.querySelector('.hero-stage');
  const slides = [...document.querySelectorAll('[data-hero-slide]')];
  const buttons = [...document.querySelectorAll('[data-hero-index]')];
  const pause = document.getElementById('hero-pause');
  const caption = document.getElementById('hero-caption');
  const position = document.getElementById('hero-position');
  const hasHero = stage && slides.length > 1 && pause;
  let active = 0, paused = false, visible = true, timer;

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
    if (position) position.textContent = `${String(active + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`;
  }

  function schedule() {
    clearInterval(timer);
    if (!hasHero) return;
    const stopped = paused || !motionAllowed();
    pause.textContent = stopped ? 'Play' : 'Pause';
    pause.disabled = !motionAllowed();
    pause.setAttribute('aria-label', !motionAllowed() ? 'Motion paused; photographs can be selected manually' : paused ? 'Play featured photographs' : 'Pause featured photographs');
    const playing = !stopped && !document.hidden && visible;
    stage.dataset.playing = String(playing);
    if (playing) timer = setInterval(() => show(active + 1), 7000);
  }

  if (hasHero) {
    buttons.forEach(button => button.addEventListener('click', () => { show(Number(button.dataset.heroIndex)); schedule(); }));
    pause.addEventListener('click', () => { paused = !paused; schedule(); });
    if (observer) new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      schedule();
    }, { threshold: 0.1 }).observe(stage);
  }
  document.addEventListener('visibilitychange', schedule);

  function syncMotion() {
    const enabled = motionAllowed();
    document.body.classList.toggle('motion-paused', !enabled);
    if (motion) {
      motion.hidden = false;
      motion.disabled = reduced.matches;
      motion.textContent = reduced.matches ? 'Reduced motion active' : quiet ? 'Enable motion' : 'Pause motion';
      motion.setAttribute('aria-pressed', String(!enabled));
    }
    register();
    schedule();
    document.dispatchEvent(new CustomEvent('portfolio:motion-change', { detail: { enabled } }));
  }
  motion?.addEventListener('click', () => {
    quiet = !quiet;
    try { localStorage.setItem('pp_motion_paused_v1', String(quiet)); } catch (_) { /* Keep the session usable. */ }
    syncMotion();
  });
  reduced.addEventListener('change', syncMotion);
  window.addEventListener('pagereveal', event => {
    if (!motionAllowed() && event.viewTransition) {
      // Skipping a transition intentionally rejects its ready promise.
      event.viewTransition.ready?.catch(() => {});
      event.viewTransition.skipTransition();
    }
  });

  const header = document.querySelector('.site-header');
  const progress = document.getElementById('reading-progress');
  let scrollPending = false;
  function updateScroll() {
    scrollPending = false;
    header?.classList.toggle('is-scrolled', window.scrollY > 24);
    if (progress) {
      const height = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.transform = `scaleX(${height > 0 ? Math.min(1, Math.max(0, window.scrollY / height)) : 0})`;
    }
  }
  function queueScroll() {
    if (scrollPending) return;
    scrollPending = true;
    window.requestAnimationFrame(updateScroll);
  }
  window.addEventListener('scroll', queueScroll, { passive: true });
  window.addEventListener('resize', queueScroll, { passive: true });
  updateScroll();

  const viewer = document.getElementById('lightbox');
  const viewerImage = document.getElementById('lightbox-image');
  let imageAnimation;
  viewerImage?.addEventListener('load', () => {
    imageAnimation?.cancel();
    if (motionAllowed() && viewer.classList.contains('is-open')) {
      imageAnimation = viewerImage.closest('.photo-frame')?.animate?.([{ opacity: .35 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' });
    }
  });
  document.addEventListener('portfolio:motion-change', event => {
    if (!event.detail.enabled) imageAnimation?.cancel();
  });
  syncMotion();
})();
