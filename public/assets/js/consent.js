/** Visit counting, only if it is configured and only after a yes. */
import { $, $$, el } from './tools.js';

const KEY = 'vednity-consent';
const read = () => { try { return window.localStorage.getItem(KEY); } catch { return null; } };
const write = (value) => { try { if (value) window.localStorage.setItem(KEY, value); else window.localStorage.removeItem(KEY); } catch { /* nothing is stored */ } };

$$('[data-consent-reset]').forEach((button) => button.addEventListener('click', () => { write(null); $('[data-consent-reset-status]').textContent = 'Cleared on this device.'; }));

const bar = $('[data-consent]');
if (bar) {
  const begin = () => {
    const { ga4, pixel } = bar.dataset; const add = (src) => { const s = el('script'); s.async = true; s.src = src; document.head.append(s); };
    if (ga4) { window.dataLayer = window.dataLayer || []; window.gtag = function gtag() { window.dataLayer.push(arguments); }; window.gtag('js', new Date()); window.gtag('config', ga4); add(`https://www.googletagmanager.com/gtag/js?id=${ga4}`); }
    if (pixel) { const f = function fbq() { if (f.callMethod) f.callMethod(...arguments); else f.queue.push(arguments); }; f.push = f; f.loaded = true; f.version = '2.0'; f.queue = []; window.fbq = f; window._fbq = f; add('https://connect.facebook.net/en_US/fbevents.js'); f('init', pixel); f('track', 'PageView'); }
  };
  const answer = read();
  if (answer === 'yes') begin(); else if (answer !== 'no') bar.hidden = false;
  $('[data-consent-yes]', bar).addEventListener('click', () => { write('yes'); bar.hidden = true; begin(); });
  $('[data-consent-no]', bar).addEventListener('click', () => { write('no'); bar.hidden = true; });
}
