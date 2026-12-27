'use strict';
/**
 * Who may open the admin. One owner, one email address and one password.
 *
 * The password is chosen in the browser with a one-time setup key (ADMIN_SETUP_KEY in the hosting
 * panel), so nobody else ever sees it. A forgotten password is replaced through a link sent to the
 * owner's email, or with a new setup key.
 *
 * On a device that has not signed in before, or after wrong tries, the right password is not enough: a code
 * goes to the owner's email first (codes.js). A setup key or an emailed link opens the admin without one.
 *
 * admin.json           { email, password, usedKeys, secret, sessions, reset }
 * admin-attempts.json  recent wrong passwords
 */
const { site, settings } = require('../config');
const activity = require('./activity');
const codes = require('./codes');
const mail = require('./mail');
const store = require('./store');
const cred = require('./credentials');
const guesses = require('./guesses');
const { isEmail } = require('./details');

const FILE = 'admin.json';
const guard = guesses({ file: 'admin-attempts.json', all: 40 });
const { sha, same } = cred;

const read = () => ({ usedKeys: [], sessions: [], ...store.readJson(FILE, {}) });
const write = (state) => store.writeJson(FILE, state);

/** The address the owner signs in with. */
const email = () => read().email || settings.adminEmail;
const tidy = (value) => String(value || '').trim().toLowerCase().slice(0, 120);

const signDevice = (secret, id) => cred.sign(secret, `device ${id}`);
/** Which counter this visitor's guesses go on: their own device if it signed in before, else their address. */
function sender(state, ip, device) {
  const [id, signature] = String(device || '').split('.');
  if (state.secret && id && signature && same(signature, signDevice(state.secret, id))) return { who: `device ${sha(id).slice(0, 16)}`, known: true };
  return { who: `address ${sha(`${state.secret || ''}${ip}`).slice(0, 16)}`, known: false };
}
const tooMany = (gate) => ({ ok: false, status: 429, wait: gate.seconds, message: `Too many wrong tries. Wait ${guesses.words(gate.seconds)} and try again.` });
/** What a wrong try says. It never says whether it was the email or the password. */
const wrong = (gate) => ({ ok: false, wrong: true, last: gate.left === 0, ...(gate.left === 0 ? { status: 429, wait: gate.seconds } : {}), message: gate.left === 0 ? `That email or password is not right. That was the fifth try, so wait ${guesses.words(gate.seconds)}.` : `That email or password is not right.${gate.left < 3 ? ` ${gate.left} ${gate.left === 1 ? 'try' : 'tries'} left.` : ''}` });

function open(state, agent, stay) {
  const started = cred.begin(state.sessions, agent, stay);
  const secret = state.secret || cred.random();
  const id = cred.random(12);
  write({ ...state, secret, sessions: started.sessions });
  return { ok: true, token: started.token, maxAge: started.maxAge, device: `${id}.${signDevice(secret, id)}` };
}

function session(token) {
  if (!token) return null;
  const state = read();
  const found = cred.current(state.sessions, token);
  return found && state.password ? { ...found, csrf: cred.formKey(token) } : null;
}
const close = (token) => { const state = read(); write({ ...state, sessions: cred.without(state.sessions, token) }); };
const closeOthers = (token) => { const state = read(); write({ ...state, sessions: cred.only(state.sessions, token) }); };
const count = () => cred.live(read().sessions);

/* ---------- Setup, reset and sign in ---------- */

function setupState() {
  const { key, expires } = settings.adminSetup;
  const state = read();
  const hasPassword = Boolean(state.password);
  if (key.length < 16) return { ready: false, hasPassword };
  if (expires && !(Date.parse(expires) > Date.now())) return { ready: false, hasPassword };
  return { ready: !state.usedKeys.includes(sha(key)), hasPassword };
}

const about = (address) => ['vednity', 'satyam', address.split('@')[0]];

/** Chooses the password with a key: the setup key from the hosting panel, or the code from a reset email. */
async function choose({ by, key, password = '', again = '', ip, agent, stay = true }) {
  const valid = () => (by === 'setup' ? setupState().ready : Boolean(read().reset && read().reset.until > Date.now()));
  const fits = () => (by === 'setup' ? same(String(key || '').trim(), settings.adminSetup.key) : cred.opens(read().reset, key));
  if (!valid()) return { ok: false, closed: true };
  const who = `${by} ${sha(ip).slice(0, 16)}`;
  const gate = guard.allow(who);
  if (!gate.ok) return tooMany(gate);
  if (!fits()) return { ok: false, field: 'key', message: by === 'setup' ? 'That setup key is not right. Open the link again, or copy the key once more.' : 'That code is not right. Open the link in the newest email.' };
  const weak = cred.weakness(String(password), String(again), about(email()));
  if (weak) { guard.forgive(who); return { ok: false, field: 'password', message: weak }; }
  const kept = await cred.hashPassword(String(password));
  // Read again after the slow hash: if two people sent the key together, only the first one counts.
  if (!valid() || !fits()) return { ok: false, closed: true };
  const state = read();
  guard.clear();
  // A new password signs every other device out.
  return open({ ...state, password: kept, reset: null, usedKeys: by === 'setup' ? [...state.usedKeys, sha(settings.adminSetup.key)].slice(-20) : state.usedKeys, secret: cred.random(), sessions: [] }, agent, stay);
}
const setup = (body) => choose({ ...body, by: 'setup' });
const reset = (body) => choose({ ...body, by: 'reset' });

/** Makes a link for a forgotten password. Returns nothing when the address is not the owner's; the page never tells. */
function forgot(typed) {
  const state = read();
  const hour = 3600 * 1000;
  const asked = (state.asked || []).filter((t) => Date.now() - t < hour);
  if (!state.password || !same(tidy(typed), state.email || settings.adminEmail) || asked.length >= 4) return null;
  const { code, kept } = cred.ticket(30);
  write({ ...state, reset: kept, asked: [...asked, Date.now()] });
  return { code, to: state.email || settings.adminEmail };
}
const resetReady = () => { const { reset: kept } = read(); return Boolean(kept && kept.until > Date.now()); };

async function signIn({ email: typed, password, ip, agent, device, stay = true }) {
  const state = read();
  if (!state.password) return { ok: false, message: 'No password has been set yet.' };
  const { who, known } = sender(state, ip, device);
  const gate = guard.allow(who, known);
  if (!gate.ok) return tooMany(gate);
  // Both are always checked, so the answer takes as long either way.
  const rightPassword = await cred.matches(password, state.password);
  if (!same(tidy(typed), state.email || settings.adminEmail) || !rightPassword) return wrong(gate);
  guard.forgive(who);
  if ((!known || activity.wrongLately() >= 3) && mail.ready()) return codes.ask({ kind: 'owner', to: email(), name: site.founder, device: activity.device(agent), ip, data: { stay: Boolean(stay), lock: sha(state.password.hash) } });
  return open(read(), agent, stay);
}
const KINDS = ['owner'];
/** The code came back. */
function finish(ticket, typed, { agent }) {
  const done = codes.check(ticket, typed, KINDS);
  if (!done.ok) return done;
  const state = read();
  if (!state.password || sha(state.password.hash) !== done.data.lock) return { ok: false, gone: true, message: 'The password has changed since. Sign in with the new one.' };
  return open(state, agent, done.data.stay);
}

async function changePassword({ old, password = '', again = '', token, ip, device }) {
  const state = read();
  const { who, known } = sender(state, ip, device);
  const gate = guard.allow(who, known);
  if (!gate.ok) return { ...tooMany(gate), field: 'old' };
  if (!await cred.matches(old, state.password)) return { ok: false, field: 'old', message: 'Your current password is not right.' };
  guard.forgive(who);
  const weak = cred.weakness(String(password), String(again), about(email()));
  if (weak) return { ok: false, field: 'password', message: weak };
  const kept = await cred.hashPassword(String(password));
  write({ ...read(), password: kept, reset: null });
  closeOthers(token);
  return { ok: true };
}

async function changeEmail({ email: typed, old, ip, device }) {
  const state = read();
  const { who, known } = sender(state, ip, device);
  const next = tidy(typed);
  if (!isEmail(next)) return { ok: false, field: 'email', message: 'That email address looks incomplete.' };
  const gate = guard.allow(who, known);
  if (!gate.ok) return { ...tooMany(gate), field: 'now' };
  if (!await cred.matches(old, state.password)) return { ok: false, field: 'now', message: 'Your password is not right.' };
  guard.forgive(who);
  write({ ...read(), email: next, reset: null });
  return { ok: true };
}

module.exports = { email, setupState, setup, reset, resetReady, forgot, signIn, finish, KINDS, changePassword, changeEmail, session, close, closeOthers, count, SESSION_DAYS: cred.STAY_DAYS };
