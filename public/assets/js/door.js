/**
 * The sign-in pages. The forms work without this file; with it the lock moves, answers arrive in place, the step
 * with the emailed code follows in the same card, and success is a small show.
 */
import { $, $$, el } from './tools.js';
import { wheels } from './code.js';

const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
const vault = $('[data-vault]'); const card = $('[data-card]'); const spot = $('[data-spot]');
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

/* ---------- Success ---------- */

async function success({ title, text }, next) {
  if (title) $('[data-hello-title]').textContent = title; if (text) $('[data-hello-text]').textContent = text;
  if (document.activeElement) document.activeElement.blur();
  document.body.classList.remove('is-typing'); document.body.classList.add('is-in'); window.scrollTo({ top: 0, behavior: 'instant' });
  if (window.navigator.vibrate) window.navigator.vibrate(30);
  const show = tell('win'); setTimeout(() => { $('[data-hello]').hidden = false; }, calm.matches ? 0 : 1250); await show;
  window.location.replace(next);
}

/* ---------- One card: its boxes, its checks, and what comes back ---------- */

const send = async (form) => {
  try {
    const res = await fetch(form.action, { method: 'POST', headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(new FormData(form)) });
    return await res.json();
  } catch { return { ok: false, message: navigator.onLine ? 'The website did not answer. Try again.' : 'You are offline. Connect and try again.' }; }
};

function wire(arriving = false) {
  const form = $('[data-door-form]', card); if (!form) return;
  const button = $('button[type="submit"]', form); button.dataset.label = button.textContent; const carried = window.location.hash;
  let clock = 0; let sending = false; let code = null;

  $$('[data-show]', form).forEach((show) => {
    const field = document.getElementById(show.dataset.show); show.hidden = false;
    show.addEventListener('click', () => { const on = field.type === 'password'; const at = field.selectionEnd; field.type = on ? 'text' : 'password'; show.textContent = on ? 'Hide' : 'Show'; field.focus({ preventScroll: true }); try { field.setSelectionRange(at, at); } catch { /* not every type allows it */ } });
  });
  // The link in an email or a message carries its key after the #, which browsers never send to a server.
  if ('carriesKey' in form.dataset) {
    const take = () => { const key = new URLSearchParams(window.location.hash.slice(1)).get('key'); if (!key) return; $('[name="key"]', form).value = key; $('[data-key-row]', form).hidden = true; window.history.replaceState(null, '', window.location.pathname); };
    take(); window.addEventListener('hashchange', take);
  }

  const fields = $$('.field', form); const ticks = $$('[data-need]', form);
  const place = (field, text) => { const node = $(`[data-error="${field.name}"]`, form); if (node) node.textContent = text; if (text) field.setAttribute('aria-invalid', 'true'); else field.removeAttribute('aria-invalid'); };
  const said = $('[data-said]', form);
  const say = (text, good = false) => { if (!said) return; said.textContent = text; said.hidden = !text; said.classList.toggle('door__said--good', good); };
  ticks.forEach((box) => box.addEventListener('change', () => place(box, '')));
  fields.forEach((field) => {
    const wheel = field.closest('[data-wheels]');
    if (!wheel) { let size = field.value.length; field.addEventListener('input', () => { tell('key', field.value.length >= size); size = field.value.length; }); }
    field.addEventListener('input', () => { place(field, ''); say(''); });
    field.addEventListener('focus', () => { document.body.classList.add('is-typing'); tell('lean', fine.matches ? 1 : 0); });
    field.addEventListener('blur', () => { tell('lean', 0); setTimeout(() => { if (!document.activeElement || !document.activeElement.classList.contains('field')) document.body.classList.remove('is-typing'); }, 60); });
    if (field.type === 'password') {
      const caps = (event) => { const on = event.getModifierState && event.getModifierState('CapsLock'); const node = $(`[data-error="${field.name}"]`, form); if (on && !node.textContent) { node.textContent = 'Caps Lock is on.'; node.dataset.caps = '1'; } else if (!on && node.dataset.caps) { node.textContent = ''; delete node.dataset.caps; } };
      field.addEventListener('keyup', caps); field.addEventListener('keydown', caps);
    }
  });
  const holder = $('[data-wheels]', form);
  if (holder) code = wheels(holder, { onKey: (added) => tell('key', added), onFull: () => form.requestSubmit() });

  /* How good the new password is: one lamp for each step. */
  const meter = $('[data-meter]', form);
  if (meter) {
    const field = $('[name="password"]', form); const words = ['Too short', 'Easy to guess', 'Good', 'Strong'];
    field.addEventListener('input', () => {
      const value = field.value; meter.hidden = !value; const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(value)).length;
      const level = value.length < 10 ? 0 : new Set(value).size < 5 || /^(password|vednity|qwerty|admin|welcome|12345)/i.test(value) ? 1 : value.length >= 16 || (value.length >= 12 && kinds > 2) ? 3 : 2;
      meter.dataset.level = level; $('[data-meter-word]', meter).textContent = words[level];
    });
  }

  /* A long form, one part at a time, so the lock stays in sight. */
  const parts = $$('[data-step]', form); const back = $('[data-back]', card); const heading = $('h1', card); let part = 0;
  function turnTo(next, focus = true) {
    if (parts.length < 2) return; const last = next === parts.length - 1; const forward = next >= part; part = next;
    parts.forEach((node, i) => { node.hidden = i !== part; }); heading.textContent = parts[part].dataset.step; button.textContent = last ? button.dataset.label : 'Next';
    back.hidden = part === 0; back.previousElementSibling.hidden = part > 0; $$('[data-intro], [data-other]', card).forEach((node) => { node.hidden = part > 0; });
    if (!focus) return; parts[part].classList.remove('is-next', 'is-prev'); void parts[part].offsetWidth; parts[part].classList.add(forward ? 'is-next' : 'is-prev');
    [0, 70, 140, 210].forEach((ms) => setTimeout(() => tell('key', forward), ms)); $('.field', parts[part]).focus({ preventScroll: !fine.matches });
  }
  if (back) back.addEventListener('click', () => turnTo(part - 1));

  function blocked(seconds) {
    clearInterval(clock); const until = Date.now() + seconds * 1000; tell('blocked', true); button.disabled = true;
    const show = () => { const left = Math.ceil((until - Date.now()) / 1000); if (left <= 0) { clearInterval(clock); button.disabled = false; button.textContent = button.dataset.label; say(''); tell('blocked', false); return; } button.textContent = `Wait ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; };
    show(); clock = setInterval(show, 1000);
  }
  function check() {
    let first = null; const fail = (field, text) => { place(field, text); first = first || field; };
    fields.forEach((field) => {
      if (field.closest('[hidden]')) return; const value = field.value.trim(); const name = ($(`label[for="${field.id}"]`, form)?.childNodes[0].textContent || '').trim().toLowerCase();
      if (field.closest('[data-wheels]')) { if (value.length !== 6) fail(field, 'Type all six digits from the email.'); } else if (field.required && !value) fail(field, `Type your ${field.type === 'password' ? 'password' : name.replace(/^your /, '')}.`);
      else if (field.type === 'email' && value && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) fail(field, 'That email address looks incomplete.');
      else if (field.autocomplete === 'new-password' && field.name === 'password' && value.length < 10) fail(field, 'Use at least 10 characters. Three or four words together work well.');
      else if (field.name === 'again' && field.value !== $('[name="password"]', form).value) fail(field, 'The two passwords are not the same.');
    });
    ticks.forEach((box) => { if (!box.closest('[hidden]') && !box.checked) fail(box, box.dataset.need); });
    return first;
  }
  function refuse(answer) {
    tell('no'); card.classList.remove('is-no'); void card.offsetWidth; card.classList.add('is-no');
    if (window.navigator.vibrate) window.navigator.vibrate([40, 50, 40]);
    say(answer.message || ''); let first = null;
    Object.entries(answer.errors || {}).forEach(([name, text]) => { const field = $(`[name="${name}"]`, form); if (!field) return; const row = field.closest('[data-key-row]'); if (row) row.hidden = false; const at = parts.findIndex((node) => node.contains(field)); if (at >= 0 && at !== part && !first) turnTo(at, false); place(field, text); first = first || field; });
    if (code) { code.clear(); first = $('input', holder); if (answer.errors && answer.errors.code) place(first, answer.errors.code); } else if (!Object.keys(answer.errors || {}).length) first = $('[type="password"]', form);
    if (answer.wait) blocked(answer.wait); else if (first) first.focus({ preventScroll: !fine.matches });
  }

  turnTo(0, false);
  form.addEventListener('submit', async (event) => {
    event.preventDefault(); if (sending || button.disabled) return;
    const first = check(); if (first) { tell('no'); first.focus(); return; }
    if (part < parts.length - 1) { turnTo(part + 1); return; }
    sending = true; say(''); button.disabled = true; button.textContent = `${button.dataset.busy}…`; if (document.activeElement) document.activeElement.blur(); tell('busy', true);
    const began = Date.now(); const answer = await send(form);
    // Long enough to see the lock at work, even when the answer is quick.
    await wait(Math.max(0, 750 - (Date.now() - began)));
    tell('busy', false); sending = false;
    if (answer.card) { swap(answer); return; }
    if (answer.ok) { success(answer.hello, answer.next + (/[#]key=/.test(carried) && !('carriesKey' in form.dataset) ? carried : '')); return; }
    button.disabled = false; button.textContent = button.dataset.label;
    if (answer.gone && code) { say(answer.message); button.textContent = 'Start again'; $$('.door__foot', card).forEach((node) => { node.hidden = true; }); button.type = 'button'; button.addEventListener('click', () => window.location.assign('login')); tell('no'); return; }
    refuse(answer);
  });

  /* The email got lost: the same code once more, after a short wait. */
  const more = $('[data-again]', card);
  if (more) {
    const link = $('button', more); const label = link.textContent; let left = Number(more.dataset.again); let timer = 0;
    const count = () => { clearInterval(timer); const show = () => { link.disabled = left > 0; link.textContent = left > 0 ? `${label} in ${left} s` : label; if (left <= 0) clearInterval(timer); left -= 1; }; show(); timer = setInterval(show, 1000); };
    count();
    more.addEventListener('submit', async (event) => { event.preventDefault(); if (link.disabled) return; link.disabled = true; link.textContent = 'Sending…'; const answer = await send(more); say(answer.message || '', answer.ok); if (answer.more === false) { more.hidden = true; return; } left = answer.wait || 0; count(); $('input', holder).focus({ preventScroll: true }); });
  }
  if (arriving) (code ? $('input', holder) : heading).focus({ preventScroll: true });
}

/** The next step takes the place of this one. Its address does too, so a phone that forgets the page finds the way back. */
function swap({ card: markup, at }) {
  card.classList.remove('is-no'); card.classList.add('is-leaving'); if (at) window.history.replaceState(null, '', at);
  [0, 80, 160, 240].forEach((ms) => setTimeout(() => tell('key', true), ms));
  setTimeout(() => {
    const fresh = new DOMParser().parseFromString(markup, 'text/html'); card.replaceChildren(...fresh.body.childNodes); card.classList.remove('is-leaving'); card.classList.add('is-coming');
    setTimeout(() => card.classList.remove('is-coming'), 700); document.body.classList.remove('is-typing'); wire(true);
  }, calm.matches ? 0 : 260);
}

/* Back from Google: hand in the note it put after the #, then either in, or an explanation. */
const google = $('[data-google-back]');
async function handIn() {
  const note = new URLSearchParams(window.location.hash.slice(1)); window.history.replaceState(null, '', window.location.pathname);
  ['id_token', 'state', 'error'].forEach((name) => { $(`[name="${name}"]`, google).value = note.get(name) || ''; });
  tell('busy', true); const [answer] = await Promise.all([send(google), wait(700)]); tell('busy', false);
  if (answer.ok) { success(answer.hello, answer.next); return; }
  tell('no'); card.classList.add('is-no'); $('h1', card).textContent = 'That did not work'; $('[data-google-wait]').hidden = true; $('[data-google-foot]').hidden = false; const said = $('[data-said]', google); said.textContent = answer.message; said.hidden = false;
}
if (google) handIn(); else wire();
// Coming back with the back button must not show the end of the last sign-in.
window.addEventListener('pageshow', (event) => { if (event.persisted) window.location.reload(); });
