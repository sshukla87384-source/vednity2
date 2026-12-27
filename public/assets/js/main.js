/**
 * Starts whatever the current page needs and nothing else. Each feature is its own file and is
 * fetched only when its markup is on the page. Everything works without this script except the
 * live 3D, the instant website check and the calculator.
 */
const stamp = new URL(import.meta.url).search;
const load = (file) => import(`./${file}.js${stamp}`);
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
document.documentElement.classList.add('js');

const features = [
  ['[data-set]', 'stage'],
  ['[data-loop]', 'loops'],
  ['[data-check-form]', 'check'],
  ['[data-report]', 'report'],
  ['[data-lead-form]', 'enquiry'],
  ['[data-hours], [data-world]', 'hours'],
  ['[data-consent], [data-consent-reset]', 'consent'],
];
for (const [selector, file] of features) if ($(selector)) load(file).catch((error) => console.error(file, error));

/* Someone who is signed in sees their name instead of "Account" */
const name = /(?:^|; )vednity-hello=([^;]+)/.exec(document.cookie);
if (name) { try { const text = decodeURIComponent(name[1]).slice(0, 20); $$('.top__person').forEach((link) => { link.classList.add('is-in'); $('span', link).textContent = text; link.setAttribute('aria-label', `${text}, open your account`); }); } catch { /* not ours */ } }

/* The menu */
const menu = $('[data-menu]');
if (menu && menu.showModal) {
  $('[data-menu-open]').addEventListener('click', (event) => { event.preventDefault(); menu.showModal(); });
  menu.addEventListener('click', (event) => {
    if (event.target.closest('[data-menu-close]') || event.target.closest('a') || event.target === menu) menu.close();
  });
}

/* The bar with the two main buttons, once the first screen is gone and until the footer arrives */
const thumb = $('[data-thumb]');
if (thumb) {
  const first = $('main > :first-child');
  const last = $('.closing') || $('.foot');
  const seen = new Map();
  const watch = new IntersectionObserver((entries) => {
    entries.forEach((entry) => seen.set(entry.target, entry.isIntersecting));
    thumb.classList.toggle('is-up', !seen.get(first) && !seen.get(last) && !seen.get($('.foot')));
  });
  [first, last, $('.foot')].forEach((node) => node && watch.observe(node));
}

/* Steps light up as they are read */
const steps = $$('.step');
if (steps.length) {
  const watch = new IntersectionObserver((entries) => entries.forEach((entry) => { if (entry.isIntersecting) { entry.target.classList.add('is-on'); watch.unobserve(entry.target); } }), { rootMargin: '0px 0px -30% 0px' });
  steps.forEach((step) => watch.observe(step));
}
