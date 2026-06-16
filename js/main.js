const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer  = window.matchMedia('(hover: hover) and (pointer: fine)').matches;


/* ── Nav: solidify on scroll + scroll-progress bar ── */
const nav = document.getElementById('nav');
const progress = document.getElementById('scroll-progress');

function onScroll() {
  nav.classList.toggle('scrolled', window.scrollY > 50);
  if (progress) {
    const doc = document.documentElement;
    const max = doc.scrollHeight - doc.clientHeight;
    progress.style.transform = `scaleX(${max > 0 ? doc.scrollTop / max : 0})`;
  }
}
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();


/* ── Mobile nav: hamburger overlay ── */
const navToggle = document.getElementById('nav-toggle');
const navMenu = document.getElementById('nav-menu');
if (navToggle && navMenu) {
  const setMenu = (open) => {
    nav.classList.toggle('menu-open', open);
    navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    document.body.style.overflow = open ? 'hidden' : '';
  };
  navToggle.addEventListener('click', () => setMenu(!nav.classList.contains('menu-open')));
  navMenu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('menu-open')) setMenu(false);
  });
}


/* ── Scrollspy: highlight the active section in the nav ── */
const navLinkMap = {};
document.querySelectorAll('.nav-links a').forEach(a => {
  navLinkMap[a.getAttribute('href').slice(1)] = a;
});
const spyObs = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (!e.isIntersecting) return;
    const link = navLinkMap[e.target.id];
    if (!link) return;
    Object.values(navLinkMap).forEach(a => a.classList.remove('active'));
    link.classList.add('active');
  });
}, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
document.querySelectorAll('section[id]').forEach(s => spyObs.observe(s));


/* ── Pointer-tilt on flagship feature cards ── */
if (finePointer && !reduceMotion) {
  document.querySelectorAll('.card--feature').forEach(card => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform =
        `perspective(1100px) rotateX(${(-py * 3).toFixed(2)}deg) rotateY(${(px * 3).toFixed(2)}deg)`;
    });
    card.addEventListener('pointerleave', () => { card.style.transform = ''; });
  });
}


/* ── Project cards: make the whole card open its primary link ── */
document.querySelectorAll('.card').forEach(card => {
  const link = card.querySelector('.card-link') || card.querySelector('a[href]');
  if (!link) return;                       // e.g. cards without a destination
  card.dataset.cursor = 'view';
  card.style.cursor = 'pointer';
  card.addEventListener('click', (e) => {
    if (e.target.closest('a')) return;     // a real link was clicked — let it be
    if (link.target === '_blank') window.open(link.href, '_blank', 'noopener');
    else window.location.href = link.href;
  });
});


/* ── Custom cursor — contextual (fine pointers only) ── */
const cursor = document.getElementById('cursor');
if (cursor && finePointer && !reduceMotion) {
  document.documentElement.classList.add('cursor-ready');
  const cursorLabel = cursor.querySelector('.cursor-label');

  let cx = innerWidth / 2, cy = innerHeight / 2, tx = cx, ty = cy;
  window.addEventListener('mousemove', (e) => { tx = e.clientX; ty = e.clientY; }, { passive: true });
  (function trail() {
    cx += (tx - cx) * 0.2;
    cy += (ty - cy) * 0.2;
    cursor.style.transform = `translate(${cx}px, ${cy}px) translate(-50%, -50%)`;
    requestAnimationFrame(trail);
  })();

  // First match wins — external/email links read as "↗", project cards as "View".
  const cursorRules = [
    { test: el => el.closest('a[target="_blank"], a[href^="mailto"]'), label: '↗' },
    { test: el => el.closest('[data-cursor="view"]'),                  label: 'View' },
    { test: el => el.closest('a, button'),                            label: '' },
  ];
  document.addEventListener('pointerover', (e) => {
    const rule = cursorRules.find(r => r.test(e.target));
    if (!rule) {
      cursor.classList.remove('is-hover', 'is-label');
      cursorLabel.textContent = '';
      return;
    }
    if (rule.label) {
      cursor.classList.add('is-label');
      cursor.classList.remove('is-hover');
      cursorLabel.textContent = rule.label;
    } else {
      cursor.classList.add('is-hover');
      cursor.classList.remove('is-label');
      cursorLabel.textContent = '';
    }
  });
} else if (cursor) {
  cursor.remove();
}


/* ── Work grid: cursor-follow spotlight ── */
const workWrap = document.querySelector('.work-wrap');
if (workWrap && finePointer && !reduceMotion) {
  const layer = document.createElement('div');
  layer.className = 'work-spotlight';
  workWrap.appendChild(layer);

  // Cache the rect outside the move handler so the hot path never reads layout.
  let rect = workWrap.getBoundingClientRect();
  const refreshRect = () => { rect = workWrap.getBoundingClientRect(); };
  window.addEventListener('resize', refreshRect);
  window.addEventListener('scroll', refreshRect, { passive: true });

  let sx = 0, sy = 0, queued = false;
  workWrap.addEventListener('pointermove', (e) => {
    sx = e.clientX - rect.left;
    sy = e.clientY - rect.top;
    workWrap.classList.add('spotlight-on');
    if (!queued) {
      queued = true;
      requestAnimationFrame(() => {
        layer.style.transform = `translate3d(${sx}px, ${sy}px, 0)`;
        queued = false;
      });
    }
  });
  workWrap.addEventListener('pointerleave', () => workWrap.classList.remove('spotlight-on'));
}


/* ── Section titles: word-by-word mask reveal ── */
if (!reduceMotion) {
  const titles = document.querySelectorAll('.sec-title, .contact-headline');
  titles.forEach(el => {
    const words = el.textContent.trim().split(/\s+/);
    el.textContent = '';
    el.classList.add('title-reveal');
    words.forEach((w, i) => {
      const wrap = document.createElement('span');
      wrap.className = 'tr-word';
      const inner = document.createElement('span');
      inner.className = 'tr-word-inner';
      inner.textContent = w;
      inner.style.transitionDelay = (i * 0.06) + 's';
      wrap.appendChild(inner);
      el.appendChild(wrap);
      el.appendChild(document.createTextNode(' '));
    });
  });

  const titleObs = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-revealed');
      titleObs.unobserve(e.target);
    });
  }, { threshold: 0.2 });
  titles.forEach(el => titleObs.observe(el));
}


/* ── Scroll reveal (single elements) ── */
const revealObs = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('visible');
    revealObs.unobserve(e.target);
  });
}, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

document.querySelectorAll('[data-reveal]').forEach(el => revealObs.observe(el));


/* ── Stagger reveal (groups: cards, capabilities, team) ── */
const staggerObs = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (!e.isIntersecting) return;
    Array.from(e.target.children).forEach((child, i) => {
      setTimeout(() => child.classList.add('visible'), i * 100);
    });
    staggerObs.unobserve(e.target);
  });
}, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });

document.querySelectorAll('[data-stagger]').forEach(el => staggerObs.observe(el));
