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

/* The account is at vednity.com. A curtain closes over this page and opens over that one, and the other way round (layout.css). */
const TICK = 'M5 17.2l7.4 8.6L27.4 6.4';
const curtain = (way) => { const box = document.createElement('div'); box.className = `sweep sweep--${way}`; box.setAttribute('aria-hidden', 'true'); box.innerHTML = `<i></i><i></i><i></i><i></i><svg viewBox="0 0 36 36"><g fill="none" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="${TICK}" stroke="#12b8ff" transform="translate(-3 2.4)"/><path d="${TICK}" stroke="#ff3f97" transform="translate(.4 4.2)"/><path d="${TICK}" stroke="#ffc913" transform="translate(3.4 2.2)"/><path d="${TICK}" stroke="#0d0b16"/></g></svg>`; document.body.append(box); return box; };
const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
$$('a[href^="https://vednity.com/account"]').forEach((link) => link.addEventListener('click', (event) => {
  if (still || link.target || event.button || event.metaKey || event.ctrlKey || event.shiftKey) return;
  event.preventDefault(); curtain('shut'); setTimeout(() => window.location.assign(link.href), 640);
}));
window.addEventListener('pageshow', (event) => { if (event.persisted) $$('.sweep').forEach((box) => box.remove()); });

/* Coming back, the address says whom to greet: #hi=Asha. An empty name means signed out. Only letters are taken, and only the menu shows it. */
const greet = (name) => $$('.top__person').forEach((link) => { link.classList.toggle('is-in', Boolean(name)); $('span', link).textContent = name || 'Account'; if (name) link.setAttribute('aria-label', `${name}, open your account`); });
try {
  const hash = /^#hi=([^&]*)$/.exec(window.location.hash);
  if (hash) {
    const name = (decodeURIComponent(hash[1]).match(/^[\p{L}\p{M}'.-]{1,20}$/u) || [''])[0];
    if (name) localStorage.setItem('vednity-hello', name); else localStorage.removeItem('vednity-hello');
    window.history.replaceState(null, '', window.location.pathname);
  }
  greet(localStorage.getItem('vednity-hello') || '');
} catch { /* storage is off: the menu says Account */ }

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
