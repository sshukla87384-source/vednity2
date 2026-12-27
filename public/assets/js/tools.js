/** Small helpers the forms share. */
export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
export const el = (tag, className, text) => { const node = document.createElement(tag); if (className) node.className = className; if (text !== undefined) node.textContent = text; return node; };
export const post = (url, data) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
  .then((res) => res.json().catch(() => null).then((json) => ({ status: res.status, data: json })));
export function busy(button, on) {
  if (on) { button.dataset.label = button.textContent; button.textContent = `${button.dataset.busy}…`; button.disabled = true; } else if (button.disabled) { button.textContent = button.dataset.label; button.disabled = false; }
}
export function track(name, detail) {
  try { if (window.gtag) window.gtag('event', name, detail || {}); if (window.fbq && name === 'generate_lead') window.fbq('track', 'Lead'); } catch { /* counting must never break the page */ }
}
const NS = 'http://www.w3.org/2000/svg';
export const svg = (tag, attrs) => { const node = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value)); return node; };
const PATHS = { pass: ['M5 12.8l4.6 4.7L19.3 7', 'Passed'], fail: ['M6.5 6.5l11 11M17.5 6.5l-11 11', 'Failed'], warn: ['M12 5.5v8M12 18.2v.1', 'Needs attention'] };
export function mark(status) {
  const node = svg('svg', { class: 'icon', viewBox: '0 0 24 24', width: 24, height: 24, role: 'img', 'aria-label': PATHS[status][1] });
  node.append(svg('path', { d: PATHS[status][0], fill: 'none', stroke: 'currentColor', 'stroke-width': 2.7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  return node;
}
