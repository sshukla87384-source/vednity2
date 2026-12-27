/** The sign-in pages. The form works without this file; with it the lock moves, answers arrive in place, and success is a small show. */
import { $, $$, el } from './tools.js';
import { dial } from './dial.js';

const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
const vault = $('[data-vault]'); const card = $('[data-card]'); const spot = $('[data-spot]'); const form = $('[data-door-form]');
const root = document.documentElement; const wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
root.classList.add('js');

/* ---------- The lock: live 3D where the device can draw it, three pictures where it cannot ---------- */

const lights = (lamps) => lamps.forEach(([x, y, z], i) => { root.style.setProperty(`--x${i}`, `${(-x / z * 13).toFixed(1)}px`); root.style.setProperty(`--y${i}`, `${(y / z * 13).toFixed(1)}px`); });

function pictures() {
  const box = el('div', 'stills'); const starts = vault.dataset.vault === 'close' ? 'open' : 'shut'; const ends = starts === 'open' ? 'shut' : 'open';
  const add = (name) => { const img = new Image(); img.alt = ''; img.src = vault.dataset[name]; img.className = `stills__${name}`; box.append(img); return img; };
  const all = { shut: add('shut'), open: add('open'), done: add('done') }; const show = (name) => Object.entries(all).forEach(([key, img]) => img.classList.toggle('is-on', key === name));
  show(starts); vault.replaceChildren(); spot.append(box);
  const play = (name, ms) => { box.classList.remove(name); void box.offsetWidth; box.classList.add(name); setTimeout(() => box.classList.remove(name), ms); };
  const nothing = () => {};
  return { look: nothing, lean: nothing, key: (added) => play(added ? 'is-key' : 'is-back', 160), busy: (on) => box.classList.toggle('is-busy', on), no: () => play('is-no', 620), blocked: (on) => box.classList.toggle('is-blocked', on),
    async win() { box.classList.remove('is-busy', 'is-blocked'); document.body.classList.add('is-centred'); show(ends); play('is-pop', 500); await wait(560); box.classList.add('is-turning'); await wait(230); show('done'); await wait(1500); } };
}

const lock = (async () => {
  if (!calm.matches) {
    try {
      const { lockScene } = await import(`./lock.js${new URL(import.meta.url).search}`);
      const live = await lockScene(vault, { unlocked: vault.dataset.vault === 'close', anchor: spot, onLamps: lights, force: /[?&]draw=1/.test(window.location.search) });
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

/* ---------- The card leans towards the pointer ---------- */

if (fine.matches && !calm.matches) {
  window.addEventListener('pointermove', (event) => {
    const box = card.getBoundingClientRect(); const x = (event.clientX - box.left - box.width / 2) / window.innerWidth; const y = (event.clientY - box.top - box.height / 2) / window.innerHeight;
    card.style.setProperty('--ry', `${(x * 9).toFixed(2)}deg`); card.style.setProperty('--rx', `${(-y * 8).toFixed(2)}deg`);
  }, { passive: true });
}

/* ---------- The boxes ---------- */

const dials = new Map($$('[data-dial]').map((field) => [field, dial(field, (added) => tell('key', added))]));
$$('[data-show]').forEach((button) => {
  const field = document.getElementById(button.dataset.show); button.hidden = false;
  button.addEventListener('click', () => { const on = field.type === 'password'; const at = field.selectionEnd; field.type = on ? 'text' : 'password'; button.textContent = on ? 'Hide' : 'Show'; dials.get(field)?.show(on); field.focus({ preventScroll: true }); try { field.setSelectionRange(at, at); } catch { /* not every type allows it */ } });
});
// The link in an email or a message carries its key after the #, which browsers never send to a server.
const carried = window.location.hash;
if (form && 'carriesKey' in form.dataset) {
  const take = () => { const key = new URLSearchParams(window.location.hash.slice(1)).get('key'); if (!key) return; $('[name="key"]', form).value = key; $('[data-key-row]', form).hidden = true; window.history.replaceState(null, '', window.location.pathname); };
  take(); window.addEventListener('hashchange', take);
}

const fields = form ? $$('.field', form) : [];
const place = (field, text) => { const node = $(`[data-error="${field.name}"]`, form); if (node) node.textContent = text; if (text) field.setAttribute('aria-invalid', 'true'); else field.removeAttribute('aria-invalid'); };
const said = form && $('[data-said]', form);
const say = (text) => { if (!said) return; said.textContent = text; said.hidden = !text; };
fields.forEach((field) => {
  if (!('dial' in field.dataset)) { let size = field.value.length; field.addEventListener('input', () => { tell('key', field.value.length >= size); size = field.value.length; }); }
  field.addEventListener('input', () => { place(field, ''); say(''); });
  field.addEventListener('focus', () => { document.body.classList.add('is-typing'); tell('lean', fine.matches ? 1 : 0); });
  field.addEventListener('blur', () => { tell('lean', 0); setTimeout(() => { if (!fields.includes(document.activeElement)) document.body.classList.remove('is-typing'); }, 60); });
  if ('dial' in field.dataset) {
    const caps = (event) => { const on = event.getModifierState && event.getModifierState('CapsLock'); const node = $(`[data-error="${field.name}"]`, form); if (on && !node.textContent) { node.textContent = 'Caps Lock is on.'; node.dataset.caps = '1'; } else if (!on && node.dataset.caps) { node.textContent = ''; delete node.dataset.caps; } };
    field.addEventListener('keyup', caps); field.addEventListener('keydown', caps);
  }
});

/* How good the new password is: one lamp for each step. */
const meter = form && $('[data-meter]', form);
if (meter) {
  const field = $('[name="password"]', form); const words = ['Too short', 'Easy to guess', 'Good', 'Strong'];
  field.addEventListener('input', () => {
    const value = field.value; meter.hidden = !value; const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(value)).length;
    const level = value.length < 10 ? 0 : new Set(value).size < 5 || /^(password|vednity|qwerty|admin|welcome|12345)/i.test(value) ? 1 : value.length >= 16 || (value.length >= 12 && kinds > 2) ? 3 : 2;
    meter.dataset.level = level; $('[data-meter-word]', meter).textContent = words[level];
  });
}

/* ---------- A long form, one part at a time, so the lock stays in sight ---------- */

const parts = form ? $$('[data-step]', form) : []; const back = $('[data-back]'); const heading = $('h1', card); let part = 0;
function turnTo(next, focus = true) {
  if (parts.length < 2) return; const button = $('button[type="submit"]', form); const last = next === parts.length - 1; const forward = next >= part; part = next;
  parts.forEach((node, i) => { node.hidden = i !== part; }); heading.textContent = parts[part].dataset.step; button.textContent = last ? button.dataset.label : 'Next';
  back.hidden = part === 0; back.previousElementSibling.hidden = part > 0; $$('[data-intro], .fine', card).forEach((node) => { if (!node.closest('[data-step]')) node.hidden = part > 0; });
  if (!focus) return; parts[part].classList.remove('is-next', 'is-prev'); void parts[part].offsetWidth; parts[part].classList.add(forward ? 'is-next' : 'is-prev');
  [0, 70, 140, 210].forEach((ms) => setTimeout(() => tell('key', forward), ms)); $('.field', parts[part]).focus({ preventScroll: !fine.matches });
}
if (back) back.addEventListener('click', () => turnTo(part - 1));

/* ---------- Sending ---------- */


let clock = 0;
function blocked(seconds, button) {
  clearInterval(clock); const until = Date.now() + seconds * 1000; const label = button.dataset.label; tell('blocked', true); button.disabled = true;
  const show = () => { const left = Math.ceil((until - Date.now()) / 1000); if (left <= 0) { clearInterval(clock); button.disabled = false; button.textContent = label; say(''); tell('blocked', false); return; } button.textContent = `Wait ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; };
  show(); clock = setInterval(show, 1000);
}
function check() {
  let first = null; const fail = (field, text) => { place(field, text); first = first || field; };
  fields.forEach((field) => {
    if (field.closest('[hidden]')) return; const value = field.value.trim(); const name = ($(`label[for="${field.id}"]`, form)?.childNodes[0].textContent || '').trim().toLowerCase();
    if (field.required && !value) fail(field, field.type === 'email' ? 'Type your email.' : field.dataset.dial !== undefined ? 'Type your password.' : `Type your ${name}.`);
    else if (field.type === 'email' && value && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) fail(field, 'That email address looks incomplete.');
    else if (field.autocomplete === 'new-password' && field.name === 'password' && value.length < 10) fail(field, 'Use at least 10 characters. Three or four words together work well.');
    else if (field.name === 'again' && field.value !== $('[name="password"]', form).value) fail(field, 'The two passwords are not the same.');
  });
  return first;
}
function refuse(answer, button) {
  tell('no'); card.classList.remove('is-no'); void card.offsetWidth; card.classList.add('is-no');
  if (window.navigator.vibrate) window.navigator.vibrate([40, 50, 40]);
  say(answer.message || ''); let first = null;
  Object.entries(answer.errors || {}).forEach(([name, text]) => { const field = $(`[name="${name}"]`, form); if (!field) return; const row = field.closest('[data-key-row]'); if (row) row.hidden = false; place(field, text); const at = parts.findIndex((node) => node.contains(field)); if (at >= 0 && at !== part && !first) turnTo(at, false); first = first || field; });
  if (!Object.keys(answer.errors || {}).length) { const password = $('[data-dial]', form); if (password) { dials.get(password).clear(); first = password; } }
  if (answer.wait) blocked(answer.wait, button); else if (first) first.focus({ preventScroll: !fine.matches });
}

if (form) {
  let sending = false; const button = $('button[type="submit"]', form); button.dataset.label = button.textContent; turnTo(0, false);
  form.addEventListener('submit', async (event) => {
    event.preventDefault(); if (sending || button.disabled) return;
    const first = check(); if (first) { tell('no'); first.focus(); return; }
    if (part < parts.length - 1) { turnTo(part + 1); return; }
    sending = true; say(''); button.disabled = true; button.textContent = `${button.dataset.busy}…`; if (document.activeElement) document.activeElement.blur(); tell('busy', true); const began = Date.now();
    let answer;
    try {
      const res = await fetch(form.action, { method: 'POST', headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(new FormData(form)) });
      answer = await res.json();
    } catch { answer = { ok: false, message: navigator.onLine ? 'The website did not answer. Try again.' : 'You are offline. Connect and try again.' }; }
    // Long enough to see the lock at work, even when the answer is quick.
    await wait(Math.max(0, 750 - (Date.now() - began)));
    tell('busy', false); sending = false;
    if (!answer.ok) { button.disabled = false; button.textContent = button.dataset.label; refuse(answer, button); return; }
    $('[data-hello-title]').textContent = answer.hello.title; $('[data-hello-text]').textContent = answer.hello.text;
    document.body.classList.remove('is-typing'); document.body.classList.add('is-in'); window.scrollTo({ top: 0, behavior: 'instant' });
    if (window.navigator.vibrate) window.navigator.vibrate(30);
    const show = tell('win'); setTimeout(() => { $('[data-hello]').hidden = false; }, 1250); await show;
    window.location.assign(answer.next + (/[#]key=/.test(carried) && !('carriesKey' in form.dataset) ? carried : ''));
  });
}
// Coming back with the back button must not show the end of the last sign-in.
window.addEventListener('pageshow', (event) => { if (event.persisted) window.location.reload(); });
