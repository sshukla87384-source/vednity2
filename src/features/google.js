'use strict';
/**
 * "Continue with Google", by Google's own standard (OpenID Connect). The visitor goes to Google and comes
 * back with a note signed by Google that says who they are. We ask for a name and an email address and
 * nothing else, load nothing from Google on our pages, and need no secret: the note is checked with
 * Google's public keys.
 *
 * Google only sends people back to addresses its owner has listed. `watch()` asks Google whether ours is on
 * the list, and the button appears by itself once it is.
 */
const crypto = require('crypto');
const { site, settings } = require('../config');
const cred = require('./credentials');
const details = require('./details');
const store = require('./store');

const DOOR = 'https://accounts.google.com/o/oauth2/v2/auth';
const KEYS = 'https://www.googleapis.com/oauth2/v3/certs';
const LIFE = 15 * 60 * 1000;
const FILE = 'google.json';

const back = `${site.accounts}/account/google/done`;
const id = () => { details.refresh(); return settings.google.id; };
const ask = (more) => `${DOOR}?${new URLSearchParams({ client_id: id(), redirect_uri: back, response_type: 'id_token', scope: 'openid email profile', prompt: 'select_account', ...more })}`;
const web = (...args) => module.exports.fetch(...args);

/* ---------- Is it switched on? ---------- */

const known = () => { const kept = store.readJson(FILE, {}); return kept.id === id() && kept.back === back ? kept : {}; };
const ready = () => Boolean(id()) && Boolean(known().ok);
let asking = null;
/** Looks again every two minutes while Google says no, and once a day after it said yes. Never throws. */
function watch() {
  const kept = known();
  if (!id() || (kept.at && Date.now() - kept.at < (kept.ok ? 24 * 3600 * 1000 : 120 * 1000))) return Promise.resolve(ready());
  if (!asking) {
    asking = (async () => {
      try {
        const res = await web(ask({ state: 'look', nonce: 'look' }), { redirect: 'manual', signal: AbortSignal.timeout(6000) });
        const to = res.headers.get('location') || '';
        // A listed address leads to the page where people pick their account, any other to an error page.
        const ok = res.status >= 300 && res.status < 400 && /^https:\/\/accounts\.google\.com\//.test(to) && !/\/oauth\/error|[?&]authError=/.test(to);
        store.writeJson(FILE, { id: id(), back, ok, at: Date.now() });
      } catch (err) { console.error('[google] could not ask:', err && err.message); }
      return ready();
    })().finally(() => { asking = null; });
  }
  return asking;
}

/* ---------- The trip there and back ---------- */

/** Where to send the visitor, and the note we keep in their browser until they return. */
function begin({ next = '', link = '' } = {}) {
  const seed = cred.random(32);
  const note = Buffer.from(JSON.stringify({ seed, at: Date.now(), next, link })).toString('base64url');
  return { url: ask({ state: cred.sign(seed, 'state'), nonce: cred.sign(seed, 'nonce') }), note: `${note}.${cred.sign(store.secret(), note)}`, maxAge: LIFE };
}
function read(value) {
  const [note, mark] = String(value || '').split('.');
  if (!note || !mark || !cred.same(mark, cred.sign(store.secret(), note))) return null;
  try { const kept = JSON.parse(Buffer.from(note, 'base64url')); return Date.now() - kept.at < LIFE ? kept : null; } catch { return null; }
}

let keys = { list: [], until: 0 };
async function keyFor(kid) {
  const find = () => keys.list.find((key) => key.kid === kid);
  if (!find() || Date.now() > keys.until) {
    const res = await web(KEYS, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`keys answered ${res.status}`);
    const life = Number((/max-age=(\d+)/.exec(res.headers.get('cache-control') || '') || [])[1]) || 3600;
    keys = { list: (await res.json()).keys || [], until: Date.now() + Math.min(life, 86400) * 1000 };
  }
  return find();
}
const part = (text) => JSON.parse(Buffer.from(text, 'base64url'));

const OLD = 'That took too long. Press "Continue with Google" again.';
const FAILED = 'Google did not finish the sign-in. Try again, or use your email.';
const no = (message) => ({ ok: false, message });
/** Checks what the visitor brought back: that Google wrote it, for this website, just now, and for this browser. */
async function finish({ token, state, error }, value) {
  const kept = read(value);
  if (error) return no(error === 'access_denied' ? 'You closed the Google page before finishing.' : FAILED);
  if (!kept || !cred.same(state, cred.sign(kept.seed, 'state'))) return no(OLD);
  const [head, body, signature] = String(token || '').slice(0, 6000).split('.');
  let note;
  try {
    const { alg, kid } = part(head);
    note = part(body);
    const jwk = alg === 'RS256' ? await keyFor(kid) : null;
    if (!jwk || !crypto.verify('RSA-SHA256', Buffer.from(`${head}.${body}`), crypto.createPublicKey({ key: jwk, format: 'jwk' }), Buffer.from(signature, 'base64url'))) return no(FAILED);
  } catch (err) { console.error('[google]', err && err.message); return no(FAILED); }
  const now = Date.now() / 1000;
  const fits = ['https://accounts.google.com', 'accounts.google.com'].includes(note.iss) && note.aud === id() && note.exp > now - 60 && note.iat < now + 300 && cred.same(note.nonce, cred.sign(kept.seed, 'nonce')) && note.sub;
  if (!fits) return no(FAILED);
  if (!note.email || note.email_verified !== true) return no('Google has not confirmed that email address yet. Use your email and a code instead.');
  return { ok: true, sub: String(note.sub), email: String(note.email).toLowerCase(), name: String(note.name || note.email.split('@')[0]), next: kept.next, link: kept.link };
}

module.exports = { ready, watch, begin, finish, back, fetch: (...args) => fetch(...args) };
