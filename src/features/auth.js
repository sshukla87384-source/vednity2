'use strict';
/**
 * Who may open the admin. One owner, one email address and one password.
 *
 * The password is chosen in the browser with a one-time setup key (ADMIN_SETUP_KEY in the hosting
 * panel), so nobody else ever sees it. Only a scrypt hash is kept. A key works once; putting a new
 * one in the hosting panel is also the way back in when the password is forgotten.
 *
 * admin.json           { email, password, usedKeys, secret, sessions }
 * admin-attempts.json  recent wrong passwords, on disk because the host stops the app when it is idle
 */
const crypto = require('crypto');
const { promisify } = require('util');
const { settings } = require('../config');
const store = require('./store');
const { isEmail } = require('./details');

const FILE = 'admin.json';
const ATTEMPTS = 'admin-attempts.json';
const DAY = 24 * 3600 * 1000;
const SESSION_DAYS = 30;
const WINDOW = 15 * 60 * 1000;
const MAX_EACH = 5;
const MAX_ALL = 40;

const scrypt = promisify(crypto.scrypt);
const COST = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const sha = (value) => crypto.createHash('sha256').update(String(value)).digest('hex');
const same = (a, b) => { const x = Buffer.from(sha(a)); const y = Buffer.from(sha(b)); return crypto.timingSafeEqual(x, y); };
const random = () => crypto.randomBytes(32).toString('base64url');

const read = () => ({ usedKeys: [], sessions: [], ...store.readJson(FILE, {}) });
const write = (state) => store.writeJson(FILE, state);

/** The address the owner signs in with. */
const email = () => read().email || settings.adminEmail;
const tidy = (value) => String(value || '').trim().toLowerCase().slice(0, 120);

/* ---------- The password ---------- */

async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = await scrypt(password.normalize('NFKC'), salt, 64, COST);
  return { salt: salt.toString('base64'), hash: hash.toString('base64'), at: new Date().toISOString() };
}
async function matches(password, kept) {
  const hash = await scrypt(String(password).normalize('NFKC'), Buffer.from(kept.salt, 'base64'), 64, COST);
  return crypto.timingSafeEqual(hash, Buffer.from(kept.hash, 'base64'));
}
/** A reason the password will not do, or an empty string. */
function weakness(password, again) {
  if (password.length < 10) return 'Use at least 10 characters. Three or four words together work well.';
  if (password.length > 200) return 'That is longer than 200 characters.';
  if (new Set(password).size < 5 || /^(password|vednity|qwerty|admin|welcome|india|satyam|12345)[\W\d_]*$/i.test(password)) return 'That one is easy to guess. Add a word or two that have nothing to do with you.';
  if (password !== again) return 'The two passwords are not the same.';
  return '';
}

/* ---------- Slowing down guesses ---------- */

function allowed(who, known) {
  const now = Date.now();
  const kept = store.readJson(ATTEMPTS, {});
  const recent = Object.fromEntries(Object.entries(kept).map(([key, times]) => [key, times.filter((t) => now - t < WINDOW)]).filter(([, times]) => times.length));
  const mine = recent[who] || [];
  // A phone that has signed in before keeps its own count, so a stranger's guesses cannot lock the owner out.
  const all = Object.values(recent).reduce((sum, times) => sum + times.length, 0);
  if (mine.length >= MAX_EACH || (!known && all >= MAX_ALL)) {
    const oldest = mine.length >= MAX_EACH ? mine[0] : now;
    return { ok: false, minutes: Math.max(1, Math.ceil((WINDOW - (now - oldest)) / 60000)) };
  }
  // Counted before the password is looked at, so many guesses sent at once cannot slip past.
  recent[who] = [...mine, now];
  store.writeJson(ATTEMPTS, recent);
  return { ok: true, last: mine.length + 1 === MAX_EACH };
}
function forgive(who) {
  const kept = store.readJson(ATTEMPTS, {});
  delete kept[who];
  store.writeJson(ATTEMPTS, kept);
}

const signDevice = (secret, id) => crypto.createHmac('sha256', secret).update(`device ${id}`).digest('base64url');
/** Which counter this visitor's guesses go on: their own device if it signed in before, else their address. */
function sender(state, ip, device) {
  const [id, signature] = String(device || '').split('.');
  if (state.secret && id && signature && same(signature, signDevice(state.secret, id))) return { who: `device ${sha(id).slice(0, 16)}`, known: true };
  return { who: `address ${sha(`${state.secret || ''}${ip}`).slice(0, 16)}`, known: false };
}

/* ---------- Sessions ---------- */

function open(state, agent) {
  const token = random();
  const now = Date.now();
  const sessions = state.sessions.filter((s) => s.until > now).slice(-9);
  sessions.push({ id: sha(token), at: now, until: now + SESSION_DAYS * DAY, agent: String(agent || '').slice(0, 200) });
  const secret = state.secret || random();
  const id = crypto.randomBytes(12).toString('base64url');
  write({ ...state, secret, sessions });
  return { ok: true, token, device: `${id}.${signDevice(secret, id)}`, maxAge: SESSION_DAYS * DAY };
}

function session(token) {
  if (!token) return null;
  const state = read();
  const id = sha(token);
  const found = state.sessions.find((s) => s.id === id && s.until > Date.now());
  if (!found || !state.password) return null;
  return { ...found, csrf: crypto.createHmac('sha256', token).update('form').digest('base64url') };
}
function close(token) {
  const state = read();
  const id = sha(token);
  write({ ...state, sessions: state.sessions.filter((s) => s.id !== id) });
}
function closeOthers(token) {
  const state = read();
  const id = sha(token);
  write({ ...state, sessions: state.sessions.filter((s) => s.id === id) });
}
const count = () => read().sessions.filter((s) => s.until > Date.now()).length;

/* ---------- Setup and sign in ---------- */

function setupState() {
  const { key, expires } = settings.adminSetup;
  const state = read();
  const hasPassword = Boolean(state.password);
  if (key.length < 16) return { ready: false, hasPassword };
  if (expires && !(Date.parse(expires) > Date.now())) return { ready: false, hasPassword };
  return { ready: !state.usedKeys.includes(sha(key)), hasPassword };
}

async function setup({ key, password = '', again = '', ip, agent }) {
  if (!setupState().ready) return { ok: false, closed: true };
  const gate = allowed(`setup ${sha(ip).slice(0, 16)}`, false);
  if (!gate.ok) return { ok: false, message: `Too many tries. Wait ${gate.minutes} minutes.` };
  if (!same(String(key || '').trim(), settings.adminSetup.key)) return { ok: false, field: 'key', message: 'That setup key is not right. Open the link again, or copy the key once more.' };
  const weak = weakness(String(password), String(again));
  if (weak) { forgive(`setup ${sha(ip).slice(0, 16)}`); return { ok: false, field: 'password', message: weak }; }
  const kept = await hashPassword(String(password));
  // Read again after the slow hash: if two people sent the key together, only the first one counts.
  if (!setupState().ready) return { ok: false, closed: true };
  const state = read();
  store.writeJson(ATTEMPTS, {});
  // A new password signs every other device out.
  return open({ ...state, password: kept, usedKeys: [...state.usedKeys, sha(settings.adminSetup.key)].slice(-20), secret: random(), sessions: [] }, agent);
}

async function signIn({ email: typed, password, ip, agent, device }) {
  const state = read();
  if (!state.password) return { ok: false, message: 'No password has been set yet.' };
  const { who, known } = sender(state, ip, device);
  const gate = allowed(who, known);
  if (!gate.ok) return { ok: false, status: 429, message: `Too many wrong tries. Wait ${gate.minutes} ${gate.minutes === 1 ? 'minute' : 'minutes'} and try again.` };
  // Both are always checked, and the answer never says which one was wrong.
  const rightPassword = await matches(String(password || '').slice(0, 400), state.password);
  if (!same(tidy(typed), state.email || settings.adminEmail) || !rightPassword) return { ok: false, wrong: true, last: gate.last, message: 'That email or password is not right.' };
  forgive(who);
  return open(read(), agent);
}

async function changePassword({ old, password = '', again = '', token, ip, device }) {
  const state = read();
  const { who, known } = sender(state, ip, device);
  const gate = allowed(who, known);
  if (!gate.ok) return { ok: false, field: 'old', message: `Too many wrong passwords. Wait ${gate.minutes} minutes and try again.` };
  if (!await matches(String(old || '').slice(0, 400), state.password)) return { ok: false, field: 'old', message: 'Your current password is not right.' };
  forgive(who);
  const weak = weakness(String(password), String(again));
  if (weak) return { ok: false, field: 'password', message: weak };
  const kept = await hashPassword(String(password));
  write({ ...read(), password: kept });
  closeOthers(token);
  return { ok: true };
}

async function changeEmail({ email: typed, old, ip, device }) {
  const state = read();
  const { who, known } = sender(state, ip, device);
  const next = tidy(typed);
  if (!isEmail(next)) return { ok: false, field: 'email', message: 'That email address looks incomplete.' };
  const gate = allowed(who, known);
  if (!gate.ok) return { ok: false, field: 'now', message: `Too many wrong passwords. Wait ${gate.minutes} minutes and try again.` };
  if (!await matches(String(old || '').slice(0, 400), state.password)) return { ok: false, field: 'now', message: 'Your password is not right.' };
  forgive(who);
  write({ ...read(), email: next });
  return { ok: true };
}

module.exports = { email, setupState, setup, signIn, changePassword, changeEmail, session, close, closeOthers, count, SESSION_DAYS };
