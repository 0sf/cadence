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


/* ── Custom cursor (fine pointers only) ── */
const cursor = document.getElementById('cursor');
if (cursor && finePointer && !reduceMotion) {
  document.documentElement.classList.add('cursor-ready');
  let cx = innerWidth / 2, cy = innerHeight / 2, tx = cx, ty = cy;
  window.addEventListener('mousemove', (e) => { tx = e.clientX; ty = e.clientY; }, { passive: true });
  (function trail() {
    cx += (tx - cx) * 0.2;
    cy += (ty - cy) * 0.2;
    cursor.style.transform = `translate(${cx}px, ${cy}px) translate(-50%, -50%)`;
    requestAnimationFrame(trail);
  })();
  document.querySelectorAll('a, button, .card').forEach(el => {
    el.addEventListener('mouseenter', () => cursor.classList.add('is-hover'));
    el.addEventListener('mouseleave', () => cursor.classList.remove('is-hover'));
  });
} else if (cursor) {
  cursor.remove();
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
