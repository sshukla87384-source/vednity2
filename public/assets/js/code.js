/**
 * The page that asks for the code from an email: six number wheels, and the padlock in 3D above them.
 * Every digit rolls its wheel and turns one on the lock. A wrong code shakes it, the right one opens it.
 * The real box lies over the wheels, so typing, pasting, the phone's own suggestion and screen readers
 * all work as they do anywhere else.
 */
import { $, $$, el } from './tools.js';

const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
const vault = $('[data-vault]'); const card = $('[data-card]'); const spot = $('[data-spot]'); const form = $('[data-code-form]');
const root = document.documentElement; const wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
root.classList.add('js');
$$('[data-zone]').forEach((box) => { try { box.value = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch { /* older browsers */ } });

/* ---------- The lock: live 3D where the device can draw it, three pictures where it cannot ---------- */

const lights = (lamps) => lamps.forEach(([x, y, z], i) => { root.style.setProperty(`--x${i}`, `${(-x / z * 13).toFixed(1)}px`); root.style.setProperty(`--y${i}`, `${(y / z * 13).toFixed(1)}px`); });

function pictures() {
  const box = el('div', 'stills');
  const add = (name) => { const img = new Image(); img.alt = ''; img.src = vault.dataset[name]; img.className = `stills__${name}`; box.append(img); return img; };
  const all = { shut: add('shut'), open: add('open'), done: add('done') }; const show = (name) => Object.entries(all).forEach(([key, img]) => img.classList.toggle('is-on', key === name));
  show('shut'); vault.replaceChildren(); spot.append(box);
  const play = (name, ms) => { box.classList.remove(name); void box.offsetWidth; box.classList.add(name); setTimeout(() => box.classList.remove(name), ms); };
  return { look() {}, key: (added) => play(added ? 'is-key' : 'is-back', 160), busy: (on) => box.classList.toggle('is-busy', on), no: () => play('is-no', 620),
    async win() { box.classList.remove('is-busy'); document.body.classList.add('is-centred'); show('open'); play('is-pop', 500); await wait(560); box.classList.add('is-turning'); await wait(230); show('done'); await wait(1300); } };
}
const lock = (async () => {
  if (!calm.matches) {
    try {
      const { lockScene } = await import(`./lock.js${new URL(import.meta.url).search}`);
      const live = await lockScene(vault, { anchor: spot, onLamps: lights, force: /[?&]draw=1/.test(window.location.search) });
      if (live) {
        vault.classList.add('is-ready');
        window.addEventListener('pointermove', (event) => live.look(event.clientX / window.innerWidth * 2 - 1, event.clientY / window.innerHeight * 2 - 1), { passive: true });
        return live;
      }
    } catch (error) { console.error(error); }
  }
  return pictures();
})();
const tell = (name, ...rest) => lock.then((it) => it[name](...rest));

/* ---------- Six wheels under the real box ---------- */

const SIZE = 6; const box = $('[data-wheels]'); const field = $('.wheels__box', box); const row = el('div', 'wheels__row'); row.setAttribute('aria-hidden', 'true');
const cells = Array.from({ length: SIZE }, () => { const cell = el('span', 'wheel'); row.append(cell); return cell; });
box.append(row); let before = '';

/** Rolls one wheel past a few numbers to the one that was typed. An empty wheel shows nothing. */
function roll(cell, to, from, delay = 0) {
  const strip = el('span', 'wheel__strip'); const start = from === '' ? 5 : Number(from); const faces = [from];
  if (!calm.matches) for (let i = 1; i < 4; i += 1) faces.push(String((start + i * 3) % 10));
  faces.push(to); faces.forEach((face) => strip.append(el('span', 'wheel__face', face)));
  strip.style.setProperty('--turns', faces.length - 1); strip.style.animationDelay = `${delay}ms`; cell.replaceChildren(strip); cell.classList.toggle('is-set', to !== '');
}
cells.forEach((cell) => cell.append(el('span', 'wheel__face', '')));
const aim = () => { const at = document.activeElement === field ? Math.min(before.length, SIZE - 1) : -1; cells.forEach((cell, i) => cell.classList.toggle('is-next', i === at)); };
function read() {
  const value = field.value.replace(/\D/g, '').slice(0, SIZE); if (field.value !== value) field.value = value;
  let turned = 0;
  for (let i = 0; i < SIZE; i += 1) { const now = value[i] || ''; const was = before[i] || ''; if (now !== was) { roll(cells[i], now, was, turned * 55); const added = now !== ''; setTimeout(() => tell('key', added), turned * 55); turned += 1; } }
  before = value; aim(); return value;
}
const place = (text) => { $('[data-error="code"]', form).textContent = text; if (text) field.setAttribute('aria-invalid', 'true'); else field.removeAttribute('aria-invalid'); };
const said = $('[data-said]', form); const say = (text) => { said.textContent = text; said.hidden = !text; };

/* ---------- Sending ---------- */

async function post(address, body) {
  try {
    const res = await fetch(address, { method: 'POST', headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' }, body });
    return await res.json();
  } catch { return { ok: false, message: navigator.onLine ? 'The website did not answer. Try again.' : 'You are offline. Connect and try again.' }; }
}
const button = $('button[type="submit"]', form); const label = button.textContent; let sending = false;
function refuse(text) {
  tell('no'); card.classList.remove('is-no'); void card.offsetWidth; card.classList.add('is-no');
  if (window.navigator.vibrate) window.navigator.vibrate([40, 50, 40]);
  field.value = ''; read(); place(text); field.focus({ preventScroll: true });
}
async function send() {
  if (sending) return;
  if (read().length < SIZE) { place('Type all six digits.'); field.focus(); return; }
  sending = true; place(''); button.disabled = true; button.textContent = `${button.dataset.busy}…`; tell('busy', true); const began = Date.now();
  const answer = await post(form.action, new URLSearchParams(new FormData(form)));
  // Long enough to see the lock at work, even when the answer is quick.
  await wait(Math.max(0, 650 - (Date.now() - began))); tell('busy', false);
  if (!answer.ok) { sending = false; button.disabled = false; button.textContent = label; refuse((answer.errors && answer.errors.code) || answer.message || 'That code is not right.'); return; }
  field.blur(); $('[data-hello-title]').textContent = answer.hello?.title || ''; $('[data-hello-text]').textContent = answer.hello?.text || '';
  document.body.classList.remove('is-typing'); document.body.classList.add('is-in'); window.scrollTo({ top: 0, behavior: 'instant' });
  if (window.navigator.vibrate) window.navigator.vibrate(30);
  const show = tell('win'); setTimeout(() => { $('[data-hello]').hidden = false; }, 1050); await show;
  window.location.assign(answer.next);
}
field.addEventListener('input', () => { place(''); say(''); if (read().length === SIZE) setTimeout(send, 420); });
field.addEventListener('focus', () => { document.body.classList.add('is-typing'); aim(); });
field.addEventListener('blur', () => { aim(); setTimeout(() => { if (document.activeElement !== field) document.body.classList.remove('is-typing'); }, 60); });
form.addEventListener('submit', (event) => { event.preventDefault(); send(); });
read(); field.focus({ preventScroll: true });

/* ---------- Another code ---------- */

const again = $('[data-again]'); const more = $('button', again); const words = more.textContent; let clock = 0;
function hold(seconds) {
  clearInterval(clock); const until = Date.now() + seconds * 1000;
  const show = () => { const left = Math.ceil((until - Date.now()) / 1000); more.disabled = left > 0; more.textContent = left > 0 ? `New code in ${left} s` : words; if (left <= 0) clearInterval(clock); };
  show(); if (seconds > 0) clock = setInterval(show, 1000);
}
hold(Number(again.dataset.wait) || 0);
again.addEventListener('submit', async (event) => {
  event.preventDefault(); more.disabled = true; more.textContent = 'Sending…';
  const answer = await post(again.action, ''); hold(answer.again || 0);
  if (answer.ok) { field.value = ''; read(); place(''); say(answer.message); field.focus({ preventScroll: true }); } else place(answer.message || 'That did not work. Try again.');
});
// Coming back with the back button must not show the end of the last time.
window.addEventListener('pageshow', (event) => { if (event.persisted) window.location.reload(); });
