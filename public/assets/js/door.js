/** The sign-in forms. They work without this file; with it, answers arrive in place and nothing typed is lost. */
import { $, $$ } from './tools.js';


const card = $('[data-card]'); const form = $('[data-door-form]');
document.documentElement.classList.add('js');
$$('[data-zone]').forEach((box) => { try { box.value = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch { /* older browsers */ } });

$$('[data-show]').forEach((button) => {
  const field = document.getElementById(button.dataset.show); button.hidden = false;
  button.addEventListener('click', () => { const on = field.type === 'password'; field.type = on ? 'text' : 'password'; button.textContent = on ? 'Hide' : 'Show'; });
});

// The link in a message carries its key after the #, which browsers never send to a server.
if (form && 'carriesKey' in form.dataset) {
  const take = () => { const key = new URLSearchParams(window.location.hash.slice(1)).get('key'); if (!key) return; $('[name="key"]', form).value = key; $('[data-key-row]', form).hidden = true; window.history.replaceState(null, '', window.location.pathname); };
  take(); window.addEventListener('hashchange', take);
}

const fields = form ? $$('.field, [name="agree"]', form) : [];
const place = (field, text) => { const node = $(`[data-error="${field.name}"]`, form); if (node) node.textContent = text; if (text) field.setAttribute('aria-invalid', 'true'); else field.removeAttribute('aria-invalid'); };
const said = form && $('[data-said]', form);
const say = (text) => { if (!said) return; said.classList.remove('door__said--good'); said.textContent = text; said.hidden = !text; };
fields.forEach((field) => {
  field.addEventListener('input', () => { place(field, ''); if (!said.hidden) say(''); });
  if (field.type !== 'password') return;
  const caps = (event) => { const on = event.getModifierState && event.getModifierState('CapsLock'); const node = $(`[data-error="${field.name}"]`, form); if (on && !node.textContent) { node.textContent = 'Caps Lock is on.'; node.dataset.caps = '1'; } else if (!on && node.dataset.caps) { node.textContent = ''; delete node.dataset.caps; } };
  field.addEventListener('keyup', caps); field.addEventListener('keydown', caps);
});

/* How good the new password is */
const meter = form && $('[data-meter]', form);
if (meter) {
  const field = $('[name="password"]', form); const words = ['Too short', 'Easy to guess', 'Good', 'Strong'];
  field.addEventListener('input', () => {
    const value = field.value; meter.hidden = !value; const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(value)).length;
    const level = value.length < 10 ? 0 : new Set(value).size < 5 || /^(password|vednity|qwerty|admin|welcome|12345)/i.test(value) ? 1 : value.length >= 16 || (value.length >= 12 && kinds > 2) ? 3 : 2;
    meter.dataset.level = level; $('[data-meter-word]', meter).textContent = words[level];
  });
}

function check() {
  let first = null; const fail = (field, text) => { place(field, text); first = first || field; };
  fields.forEach((field) => {
    if (field.closest('[hidden]')) return; const value = field.value.trim(); const name = ($(`label[for="${field.id}"]`, form)?.childNodes[0].textContent || '').trim().toLowerCase();
    if (field.type === 'checkbox') { if (field.required && !field.checked) fail(field, 'Tick this box to make an account.'); return; }
    if (field.required && !value) fail(field, field.type === 'email' ? 'Type your email.' : field.name === 'password' && field.autocomplete === 'current-password' ? 'Type your password.' : field.name === 'password' ? 'Choose a password.' : `Type ${/^(your|the) /.test(name) ? name : `the ${name}`}.`);
    else if (field.type === 'email' && value && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) fail(field, 'That email address looks incomplete.');
    else if (field.autocomplete === 'new-password' && field.name === 'password' && value.length < 10) fail(field, 'Use at least 10 characters. Three or four words together work well.');
    else if (field.name === 'again' && field.value !== $('[name="password"]', form).value) fail(field, 'The two passwords are not the same.');
  });
  return first;
}

let clock = 0;
function blocked(seconds, button) {
  clearInterval(clock); const until = Date.now() + seconds * 1000; button.disabled = true;
  const show = () => { const left = Math.ceil((until - Date.now()) / 1000); if (left <= 0) { clearInterval(clock); button.disabled = false; button.textContent = button.dataset.label; say(''); return; } button.textContent = `Wait ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; };
  show(); clock = setInterval(show, 1000);
}
function refuse(answer, button) {
  say(answer.message || ''); let first = null;
  Object.entries(answer.errors || {}).forEach(([name, text]) => { const field = $(`[name="${name}"]`, form); if (!field) { say(text); return; } const row = field.closest('[data-key-row]'); if (row) row.hidden = false; place(field, text); first = first || field; });
  if (!first && answer.message) { const password = $('[autocomplete="current-password"]', form); if (password) { password.value = ''; first = password; } }
  if (answer.wait) blocked(answer.wait, button); else if (first) first.focus();
  if (said && !said.hidden) said.scrollIntoView({ block: 'nearest' });
}
async function post(address, body) {
  try {
    const res = await fetch(address, { method: 'POST', headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' }, body });
    return await res.json();
  } catch { return { ok: false, message: navigator.onLine ? 'The website did not answer. Try again.' : 'You are offline. Connect and try again.' }; }
}

if (form) {
  let sending = false; const button = $('button[type="submit"]', form); button.dataset.label = button.textContent;
  form.addEventListener('submit', async (event) => {
    event.preventDefault(); if (sending || button.disabled) return;
    const first = check(); if (first) { first.focus(); return; }
    sending = true; say(''); button.disabled = true; button.textContent = `${button.dataset.busy}…`; card.setAttribute('aria-busy', 'true');
    const answer = await post(form.action, new URLSearchParams(new FormData(form)));
    // Going on to the next page: the button keeps its words, so nobody presses it twice.
    if (answer.ok) { window.location.assign(answer.next); return; }
    sending = false; button.disabled = false; button.textContent = button.dataset.label; card.removeAttribute('aria-busy'); refuse(answer, button);
  });
}

/* ---------- Google's own button ---------- */

const google = $('[data-google]');
if (google) {
  const script = document.createElement('script'); script.src = 'https://accounts.google.com/gsi/client'; script.async = true;
  script.addEventListener('load', () => {
    const spot = $('[data-google-spot]', google); const { client, nonce, next } = google.dataset;
    const zone = $('[data-zone]')?.value || '';
    window.google.accounts.id.initialize({
      client_id: client, nonce, ux_mode: 'popup', context: /join/.test(window.location.pathname) ? 'signup' : 'signin', itp_support: true,
      callback: async ({ credential }) => { google.classList.add('is-busy'); say(''); const answer = await post('/account/google', new URLSearchParams({ credential, next, zone })); if (answer.ok) { window.location.assign(answer.next); return; } google.classList.remove('is-busy'); say(answer.message || 'That did not work. Try again.'); },
    });
    google.classList.add('is-ready');
    window.google.accounts.id.renderButton(spot, { type: 'standard', theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', logo_alignment: 'center', width: Math.min(400, Math.floor(spot.clientWidth)) });
  });
  // Blocked or offline: the page is an ordinary sign-in form.
  script.addEventListener('error', () => google.remove());
  document.head.append(script);
}

// Coming back with the back button shows an ordinary form again.
window.addEventListener('pageshow', (event) => { if (event.persisted) window.location.reload(); });
