/**
 * A password box that reads like a number lock. Every character rolls in on its own little wheel:
 * a few passing digits, then a dot, or the character itself while Show is on. The real box stays
 * underneath and does all the work, so pasting, password managers and screen readers are unchanged.
 */
import { el } from './tools.js';

const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
const digit = () => String(Math.floor(Math.random() * 10));

export function dial(input, onKey) {
  const wheel = el('div', 'combo'); const row = el('div', 'combo__row'); const cursor = el('i', 'combo__cursor');
  wheel.setAttribute('aria-hidden', 'true'); wheel.append(row); input.classList.add('has-dial'); input.after(wheel); row.append(cursor);
  let before = ''; let cells = []; let hidden = input.type === 'password';

  const face = (char) => (hidden ? '•' : char === ' ' ? '\u00a0' : char);
  function roll(cell, to, delay = 0, from = null) {
    const strip = el('span', 'combo__strip'); const faces = calm.matches ? [to] : [from === null ? '' : from, digit(), digit(), to];
    faces.forEach((f) => strip.append(f === '•' ? el('span', 'combo__face is-dot') : el('span', 'combo__face', f)));
    strip.style.setProperty('--turns', faces.length - 1); strip.style.animationDelay = `${delay}ms`; cell.replaceChildren(strip);
  }
  function make(char, delay) { const cell = el('span', 'combo__cell'); cell.style.animationDelay = `${delay}ms`; roll(cell, face(char), delay); return cell; }
  function drop(cell) { cell.classList.add('is-out'); setTimeout(() => cell.remove(), calm.matches ? 0 : 190); }

  const follow = () => {
    const at = document.activeElement === input ? Math.min(input.selectionEnd ?? cells.length, cells.length) : -1;
    cursor.hidden = at < 0; if (at < 0) return;
    if (at < cells.length) cells[at].before(cursor); else if (cells.length) cells[cells.length - 1].after(cursor); else row.prepend(cursor);
    const left = cursor.offsetLeft; if (left > wheel.scrollLeft + wheel.clientWidth - 30) wheel.scrollLeft = left - wheel.clientWidth + 40; else if (left < wheel.scrollLeft) wheel.scrollLeft = Math.max(0, left - 20);
  };
  function read() {
    let value = [...input.value];
    // A browser may fill the box before it lets the page read it. Show that something is there.
    if (!value.length) { try { if (input.matches(':autofill')) value = [...'••••••••']; } catch { /* older browsers */ } }
    const old = [...before]; if (value.join('') === before) { follow(); return; }
    let start = 0; while (start < old.length && start < value.length && old[start] === value[start]) start += 1;
    let end = 0; while (end < old.length - start && end < value.length - start && old[old.length - 1 - end] === value[value.length - 1 - end]) end += 1;
    const gone = cells.slice(start, cells.length - end); const fresh = value.slice(start, value.length - end);
    const made = fresh.map((char, i) => make(char, Math.min(i * 45, 600))); const next = cells[cells.length - end] || null;
    gone.forEach(drop); if (next) next.before(...made); else row.append(...made);
    cells = [...cells.slice(0, start), ...made, ...cells.slice(cells.length - end)]; before = value.join('');
    if (onKey) { const n = Math.min(Math.max(fresh.length, gone.length), 6); for (let i = 0; i < n; i += 1) setTimeout(() => onKey(fresh.length >= gone.length), i * 45); }
    follow();
  }
  ['input', 'change'].forEach((name) => input.addEventListener(name, read));
  ['focus', 'blur', 'keyup', 'click', 'select'].forEach((name) => input.addEventListener(name, follow));
  // Filled in by the browser on arrival, sometimes without telling anyone.
  [120, 600, 1500].forEach((ms) => setTimeout(read, ms));
  read();
  return {
    /** Show and Hide roll every wheel, one after the other. */
    show(on) { const was = [...before].map(face); hidden = !on; [...before].forEach((char, i) => roll(cells[i], face(char), Math.min(i * 28, 420), was[i])); follow(); },
    clear() { input.value = ''; read(); },
  };
}
