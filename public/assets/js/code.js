/**
 * The box for the emailed code, as the number wheels of a lock. Each digit rolls its own wheel into place.
 * One ordinary box lies over the wheels and does all the work, so pasting, the phone's "fill in the code"
 * and screen readers are unchanged.
 */
import { el } from './tools.js';

const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
const LENGTH = 6; const TURN = 11; // ten digits and an empty face

export function wheels(holder, { onKey, onFull } = {}) {
  const box = holder.querySelector('input'); const row = el('div', 'wheels__row'); row.setAttribute('aria-hidden', 'true');
  const all = Array.from({ length: LENGTH }, () => {
    const wheel = el('div', 'wheel'); const strip = el('div', 'wheel__strip');
    // Three turns of the same faces, so a wheel can always roll forwards.
    for (let turn = 0; turn < 3; turn += 1) for (let n = 0; n < TURN; n += 1) strip.append(n ? el('span', '', String(n - 1)) : el('span', 'is-blank', ''));
    wheel.append(strip); row.append(wheel); return { wheel, strip, at: 0, face: 0 };
  });
  holder.prepend(row); holder.classList.add('is-live');
  let before = ''; let told = '';

  function roll(one, face, delay) {
    if (face === one.face) return; one.face = face;
    // Onwards to the face, always at least a few digits further, so it is seen to turn.
    let to = one.at - (one.at % TURN) + face; while (to - one.at < 5) to += TURN;
    if (to >= TURN * 3 - 1 || calm.matches || !face) { to = face ? TURN + face : TURN; if (face) { one.strip.style.transition = 'none'; one.strip.style.setProperty('--at', Math.max(0, to - 7)); void one.strip.offsetHeight; one.strip.style.transition = ''; } }
    one.strip.style.transitionDelay = `${delay}ms`; one.strip.style.setProperty('--at', to); one.at = to;
  }
  function mark() { const at = document.activeElement === box ? Math.min(box.value.length, LENGTH - 1) : -1; all.forEach((one, i) => { one.wheel.classList.toggle('is-next', i === at); one.wheel.classList.toggle('is-set', i < box.value.length); }); }
  function read() {
    const value = box.value.replace(/\D/g, '').slice(0, LENGTH); if (value !== box.value) box.value = value;
    if (value !== before) {
      const longer = value.length >= before.length; const many = Math.abs(value.length - before.length) || 1;
      all.forEach((one, i) => roll(one, value[i] ? Number(value[i]) + 1 : 0, many > 1 ? i * 70 : 0));
      if (onKey) for (let i = 0; i < Math.min(many, LENGTH); i += 1) setTimeout(() => onKey(longer), i * 70);
      before = value;
    }
    mark();
    // Sent by itself once, when the sixth digit is in and has been seen to land.
    if (value.length === LENGTH && value !== told && onFull) { told = value; setTimeout(() => { if (box.value === value) onFull(); }, calm.matches ? 100 : 850); }
  }
  ['input', 'change'].forEach((name) => box.addEventListener(name, read)); ['focus', 'blur', 'keyup', 'click'].forEach((name) => box.addEventListener(name, mark));
  // The cursor always stands at the end, because the wheels are filled from the left.
  box.addEventListener('click', () => { try { box.setSelectionRange(LENGTH, LENGTH); } catch { /* not every browser */ } });
  [150, 700].forEach((ms) => setTimeout(read, ms)); read();
  return { clear() { box.value = ''; read(); } };
}
