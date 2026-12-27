'use strict';
/**
 * Client accounts. Each person is one small file, so two people signing up at the same moment cannot
 * overwrite each other, and a second tiny file per email address makes sure an address is used once.
 * Nobody gets an account without proving the address is theirs: with a code we email (codes.js), or by Google.
 * A sign-in that looks unusual needs a code too, even with the right password.
 *
 *   people/<id>.json          { id, name, email, phone, business, at, agreed, password, google, verified, blocked, offers, sessions, reset, wrong }
 *   people/email-<hash>.txt   the id that owns the address
 *   people/google-<hash>.txt  the id a Google account opens
 *   threads/<enquiry>.jsonl  messages between the client and the owner about one request
 */
const crypto = require('crypto');
const { site } = require('../config');
const cred = require('./credentials');
const activity = require('./activity');
const codes = require('./codes');
const guesses = require('./guesses');
const { isEmail, phoneDigits, text } = require('./details');

/** Names typed all in small letters get their capitals. Anything else is left as the person wrote it. */
const named = (value) => { const name = text(value, 80).replace(/\s+/g, ' '); return name === name.toLowerCase() ? name.replace(/(^|[\s-])(\p{Ll})/gu, (m, gap, letter) => gap + letter.toUpperCase()) : name; };
const leads = require('./leads');
const mail = require('./mail');
const mails = require('../mails');
const store = require('./store');
const { legal } = require('../content');

const guard = guesses({ file: 'people-attempts.json', all: 200 });
const { sha } = cred;
const ID = /^[a-f0-9]{12}$/;
const fileOf = (id) => `people/${id}.json`;
const claimOf = (email) => `people/email-${sha(email).slice(0, 40)}.txt`;
const googleOf = (sub) => `people/google-${sha(sub).slice(0, 40)}.txt`;
const tidy = (value) => text(value, 120).toLowerCase();

/** Accounts made on 27 December 2026 kept two things in another shape. */
const settle = (p) => (p && (typeof p.google === 'string' || (p.agreed && p.agreed.version)) ? { ...p, google: typeof p.google === 'string' ? (p.google ? { sub: p.google, email: p.email } : null) : p.google, ...(p.agreed && p.agreed.version ? { agreed: { at: p.agreed.terms, terms: p.agreed.version }, offersAt: p.agreed.offers || null } : {}) } : p);
const get = (id) => (ID.test(id || '') ? settle(store.readJson(fileOf(id), null)) : null);
const save = (person) => { store.writeJson(fileOf(person.id), person); return person; };
/** Reads the newest copy, changes it and writes it back. */
function change(id, edit) { const person = get(id); if (!person) return null; return save({ ...person, ...edit(person) }); }
const byEmail = (email) => get(store.readText(claimOf(tidy(email))).trim());
const all = () => store.names('people').filter((name) => /^[a-f0-9]{12}\.json$/.test(name)).map((name) => get(name.slice(0, 12))).filter(Boolean).sort((a, b) => b.at.localeCompare(a.at));

/* Recognises a device that has signed in before. */
const deviceMark = (id, personId) => cred.sign(store.secret(), `${id} ${personId}`);
function sender(person, ip, device) {
  const [id, mark] = String(device || '').split('.');
  if (person && id && mark && cred.same(mark, deviceMark(id, person.id))) return { who: `device ${sha(id).slice(0, 16)}`, known: true };
  return { who: `address ${sha(`${ip}`).slice(0, 16)}`, known: false };
}

/* ---------- Sessions ---------- */

function open(person, agent, stay) {
  const started = cred.begin(person.sessions || [], agent, stay, `${person.id}.`);
  const now = save({ ...person, sessions: started.sessions, seen: new Date().toISOString() });
  const id = cred.random(12);
  return { ok: true, person: now, first: !person.seen, token: started.token, maxAge: started.maxAge, device: `${id}.${deviceMark(id, person.id)}` };
}
function session(token) {
  const person = get(String(token || '').split('.')[0]);
  if (!person || person.blocked) return null;
  const found = cred.current(person.sessions || [], token);
  return found ? { person, csrf: cred.formKey(token), devices: person.sessions.filter((s) => s.until > Date.now()).map((s) => ({ id: s.id.slice(0, 16), at: s.at, agent: s.agent, here: s.id === found.id })).reverse() } : null;
}
const close = (id, token) => change(id, (p) => ({ sessions: cred.without(p.sessions, token) }));
const closeOne = (id, short) => change(id, (p) => ({ sessions: p.sessions.filter((s) => s.id.slice(0, 16) !== short) }));
const closeOthers = (id, token) => change(id, (p) => ({ sessions: cred.only(p.sessions, token) }));

/* ---------- Making an account ---------- */

function checkDetails(body) {
  const errors = {};
  const person = { name: named(body.name), email: tidy(body.email), phone: phoneDigits(body.phone) };
  if (person.name.length < 2) errors.name = 'Tell us your name.';
  if (!isEmail(person.email)) errors.email = 'That email address looks incomplete.';
  if (person.phone && (person.phone.length < 11 || person.phone.length > 15)) errors.phone = 'Type the full number with its country code.';
  return { person, errors };
}
const guessable = (person) => ['vednity', person.email.split('@')[0], ...person.name.split(/\s+/)];

const CLOSED = { ok: false, message: 'This account is closed. Message us on WhatsApp if that is a mistake.' };
const TAKEN = { ok: false, errors: { email: 'There is already an account with this email. Sign in instead.' }, exists: true };

/** Checks what was typed on the join page and emails a code. There is no account until the code comes back. */
async function begin(body, { ip }) {
  const { person, errors } = checkDetails(body);
  const weak = cred.weakness(String(body.password || ''), undefined, guessable(person));
  if (weak) errors.password = weak;
  if (!body.agree) errors.agree = 'Tick this to make an account.';
  if (Object.keys(errors).length) return { ok: false, errors };
  // The same traps the enquiry form uses: a hidden box, and a form filled in faster than a person can.
  const trap = leads.spamCheck({ name: person.name, business: '', message: '', email: person.email }, body);
  if (trap.isSpam) return { ok: false, message: 'That did not go through. Wait a few seconds and try again.' };
  if (byEmail(person.email)) return TAKEN;
  const password = await cred.hashPassword(String(body.password));
  return codes.ask({ kind: 'join', to: person.email, name: person.name, ip, data: { ...person, password, agreed: consent(), offers: Boolean(body.offers), stay: Boolean(body.stay) } });
}
/** What someone said yes to, and when. `terms` is the date on the policies they could read at that moment. */
const consent = () => ({ at: new Date().toISOString(), terms: legal.updated });
function make({ name, email, phone = '', password = null, google = null, offers = false, agreed }) {
  const id = crypto.randomBytes(6).toString('hex');
  if (!store.claim(claimOf(email), id)) return null;
  return save({ id, name, email, phone, at: new Date().toISOString(), password, google, verified: true, agreed, blocked: false, offers, ...(offers ? { offersAt: agreed.at } : {}), sessions: [] });
}
const KINDS = ['join', 'verify', 'check'];
const lockOf = (person) => sha(person.password ? person.password.hash : '');
/** The code came back: makes the account, or lets the person in. */
function finish(ticket, typed, { agent }) {
  const done = codes.check(ticket, typed, KINDS);
  if (!done.ok) return done;
  const { data } = done;
  if (done.kind === 'join') { const made = make(data); return made ? { ...open(made, agent, data.stay), made: true } : { ok: false, gone: true, message: TAKEN.errors.email }; }
  const person = get(data.id);
  if (!person || person.blocked) return { ...CLOSED, gone: true };
  // The password was changed while the code was on its way.
  if (lockOf(person) !== data.lock) return { ok: false, gone: true, message: 'Your password has changed since. Sign in with the new one.' };
  return { ...open({ ...person, verified: true, wrong: [] }, agent, data.stay), known: true };
}
/* ---------- Signing in ---------- */

async function signIn({ email, password, ip, agent, device, stay }) {
  const person = byEmail(email);
  const { who, known } = sender(person, ip, device);
  const gate = guard.allow(who, known);
  const tooMany = (g) => ({ ok: false, status: 429, wait: g.seconds, message: `Too many wrong tries. Wait ${guesses.words(g.seconds)} and try again.` });
  if (!gate.ok) return tooMany(gate);
  const right = await cred.matches(password, person && person.password);
  const lately = ((person && person.wrong) || []).filter((t) => Date.now() - t < 3600000);
  if (!right && person) change(person.id, () => ({ wrong: [...lately, Date.now()].slice(-10) }));
  if (!right) return { ok: false, ...(gate.left ? {} : { status: 429, wait: gate.seconds }), message: gate.left ? `That email or password is not right.${gate.left < 3 ? ` ${gate.left} ${gate.left === 1 ? 'try' : 'tries'} left.` : ''}` : `That email or password is not right. That was the fifth try, so wait ${guesses.words(gate.seconds)}.` };
  guard.forgive(who);
  if (person.blocked) return CLOSED;
  // The password is right, but is it them? A device we have not seen, or wrong tries before this one, needs the code as well.
  const kind = !person.verified ? 'verify' : !known || lately.length >= 3 ? 'check' : '';
  if (kind && mail.ready()) return codes.ask({ kind, to: person.email, name: person.name, device: activity.device(agent), ip, data: { id: person.id, stay: Boolean(stay), lock: lockOf(person) } });
  return { ...open({ ...get(person.id), wrong: [] }, agent, stay), known };
}

/** Google says who this is. Opens their account, joins Google to the one they have, or makes a new one. */
function withGoogle({ sub, email, name }, { agent, device, link }) {
  const linked = get(store.readText(googleOf(sub)).trim());
  const person = linked || (link ? get(link) : byEmail(email));
  if (link && (!person || person.id !== link)) return { ok: false, message: 'That Google account opens another Vednity account.' };
  if (person && person.blocked) return CLOSED;
  if (!person) {
    const made = make({ name: named(name), email, google: { sub, email }, agreed: consent() });
    if (!made) return { ok: false, message: 'Try that once more.' };
    store.write(googleOf(sub), made.id);
    return { ...open(made, agent, true), made: true };
  }
  if (!linked) {
    if (person.google && person.google.sub !== sub) return { ok: false, message: 'Another Google account is already joined to this one. Sign in with your email.' };
    store.write(googleOf(sub), person.id);
    // Whoever made this account never proved the address. Its real owner is here now, so the old way in goes.
    const fresh = person.verified ? {} : { password: null, reset: null, sessions: [], verified: true };
    save({ ...person, ...fresh, google: { sub, email } });
  }
  return { ...open(get(person.id), agent, true), known: sender(person, '', device).known };
}
/** Only for someone who has a password, so nobody locks themselves out. */
function leaveGoogle(id) {
  const person = get(id);
  if (!person || !person.google || !person.password) return false;
  store.remove(googleOf(person.google.sub));
  change(id, () => ({ google: null }));
  return true;
}

/* ---------- Replacing a password ---------- */

const link = (page, person, code) => `${site.accounts}/account/${page}#key=${person.id}.${code}`;
/** Splits what the link carried into the person and the code. */
const fromKey = (key) => { const [id, ...rest] = String(key || '').trim().split('.'); return { person: get(id), code: rest.join('.') }; };

/** Makes a link that replaces the password. The owner can also hand it over on WhatsApp. `mailed`: using it proves the address. */
function resetLink(person, mailed = false) {
  const { code, kept } = cred.ticket(60);
  change(person.id, (p) => ({ reset: { ...kept, mailed }, asked: [...(p.asked || []).filter((t) => Date.now() - t < 3600000), Date.now()] }));
  return link('reset', person, code);
}
function forgot(email) {
  const person = byEmail(email);
  if (!person || person.blocked || (person.asked || []).filter((t) => Date.now() - t < 3600000).length >= 3) return;
  const url = resetLink(person, true);
  return mail.send({ to: person.email, ...mails.reset(person.name, url, 'one hour') });
}
async function reset({ key, password = '', again = '', agent }) {
  const fits = () => { const { person, code } = fromKey(key); return person && !person.blocked && cred.opens(person.reset, code) ? person : null; };
  const person = fits();
  if (!person) return { ok: false, field: 'key', message: 'This link has been used or is too old. Ask for a new one.' };
  const weak = cred.weakness(String(password), String(again), guessable(person));
  if (weak) return { ok: false, field: 'password', message: weak };
  const kept = await cred.hashPassword(String(password));
  if (!fits()) return { ok: false, field: 'key', message: 'This link has been used or is too old. Ask for a new one.' };
  const now = get(person.id);
  return open({ ...now, password: kept, verified: now.verified || Boolean(now.reset.mailed), reset: null, sessions: [] }, agent, true);
}

/* ---------- Changes the person makes ---------- */

function saveDetails(id, body) {
  const before = get(id);
  // The address is the key to the account, so it is changed by us, not in this form.
  const { person, errors } = checkDetails({ ...body, email: before.email });
  if (Object.keys(errors).length) return { ok: false, errors };
  change(id, () => ({ name: person.name, phone: person.phone, business: text(body.business, 140) }));
  return { ok: true };
}
async function changePassword(id, { old, password = '', again = '', token, ip, device }) {
  const person = get(id);
  const { who, known } = sender(person, ip, device);
  const gate = guard.allow(who, known);
  if (!gate.ok) return { ok: false, field: 'old', message: `Too many wrong tries. Wait ${guesses.words(gate.seconds)}.` };
  if (!await cred.matches(old, person.password)) return { ok: false, field: 'old', message: 'Your current password is not right.' };
  guard.forgive(who);
  const weak = cred.weakness(String(password), String(again), guessable(person));
  if (weak) return { ok: false, field: 'password', message: weak };
  const kept = await cred.hashPassword(String(password));
  change(id, (p) => ({ password: kept, reset: null, sessions: cred.only(p.sessions, token) }));
  return { ok: true };
}
/** Takes the account away. Requests already sent stay with us as enquiries, without the account. */
function erase(id) {
  const person = get(id);
  if (!person) return;
  store.remove(claimOf(person.email));
  if (person.google) store.remove(googleOf(person.google.sub));
  store.remove(fileOf(id));
  leads.detach(id);
}
async function eraseSelf(id, { old, ip, device }) {
  const person = get(id);
  // Someone who only uses Google has no password to type, so they type their address.
  if (!person.password) { if (tidy(old) !== person.email) return { ok: false, field: 'gone', message: 'Type your email address exactly as it is above.' }; erase(id); return { ok: true }; }
  const { who, known } = sender(person, ip, device);
  const gate = guard.allow(who, known);
  if (!gate.ok) return { ok: false, field: 'gone', message: `Too many wrong tries. Wait ${guesses.words(gate.seconds)}.` };
  if (!await cred.matches(old, person.password)) return { ok: false, field: 'gone', message: 'Your password is not right.' };
  guard.forgive(who);
  erase(id);
  return { ok: true };
}
/* Offers: a signed link turns them off without signing in. */
const stopKey = (id) => cred.sign(store.secret(), `offers ${id}`).slice(0, 24);
const stopUrl = (id) => `${site.accounts}/account/stop?p=${id}&k=${stopKey(id)}`;
const mayStop = (id, key) => ID.test(id || '') && cred.same(key, stopKey(id));
const setOffers = (id, on) => change(id, () => ({ offers: Boolean(on), offersAt: on ? new Date().toISOString() : null }));
/** Asked for offers, and the address is confirmed to be theirs. */
const wantOffers = () => all().filter((p) => p.offers && p.verified && !p.blocked);

const block = (id, blocked) => change(id, (p) => ({ blocked, sessions: blocked ? [] : p.sessions }));

module.exports = { KINDS, get, all, begin, finish, signIn, withGoogle, leaveGoogle, session, close, closeOne, closeOthers, forgot, resetLink, reset, saveDetails, changePassword, erase, eraseSelf, stopUrl, mayStop, setOffers, wantOffers, block, STAY_DAYS: cred.STAY_DAYS };
