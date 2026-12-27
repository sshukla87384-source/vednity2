'use strict';
/**
 * Client accounts. Each person is one small file, so two people signing up at the same moment cannot
 * overwrite each other, and a second tiny file per email address makes sure an address is used once.
 *
 *   people/<id>.json          { id, name, email, phone, at, password, google, verified, blocked, offers, agreed, sessions, reset }
 *   people/email-<hash>.txt   the id that owns the address
 *   people/google-<hash>.txt  the id that owns a Google account
 *
 * Nobody gets an account without showing that the email address is theirs: with a code sent to it, or
 * by signing in with Google. `agreed` keeps when they said yes to the terms and to offers, and to which
 * version of the terms.
 *   threads/<enquiry>.jsonl  messages between the client and the owner about one request
 */
const crypto = require('crypto');
const { site } = require('../config');
const cred = require('./credentials');
const guesses = require('./guesses');
const { isEmail, phoneDigits, text } = require('./details');

/** Names typed all in small letters get their capitals. Anything else is left as the person wrote it. */
const named = (value) => { const name = text(value, 80).replace(/\s+/g, ' '); return name === name.toLowerCase() ? name.replace(/(^|[\s-])(\p{Ll})/gu, (m, gap, letter) => gap + letter.toUpperCase()) : name; };
const leads = require('./leads');
const store = require('./store');
const { legal } = require('../content');

const guard = guesses({ file: 'people-attempts.json', all: 200 });
const { sha } = cred;
const ID = /^[a-f0-9]{12}$/;
const fileOf = (id) => `people/${id}.json`;
const claimOf = (email) => `people/email-${sha(email).slice(0, 40)}.txt`;
const googleOf = (sub) => `people/google-${sha(sub).slice(0, 40)}.txt`;
const tidy = (value) => text(value, 120).toLowerCase();

const get = (id) => (ID.test(id || '') ? store.readJson(fileOf(id), null) : null);
const save = (person) => { store.writeJson(fileOf(person.id), person); return person; };
/** Reads the newest copy, changes it and writes it back. */
function change(id, edit) { const person = get(id); if (!person) return null; return save({ ...person, ...edit(person) }); }
const byEmail = (email) => get(store.readText(claimOf(tidy(email))).trim());
const all = () => store.names('people').filter((name) => /^[a-f0-9]{12}\.json$/.test(name)).map((name) => get(name.slice(0, 12))).filter(Boolean).sort((a, b) => b.at.localeCompare(a.at));

/* A secret of our own, used only to recognise a device that has signed in before. */
const serverSecret = () => { store.claim('secret.txt', cred.random()); return store.readText('secret.txt').trim(); };
const deviceMark = (id, personId) => cred.sign(serverSecret(), `${id} ${personId}`);
function sender(person, ip, device) {
  const [id, mark] = String(device || '').split('.');
  if (person && id && mark && cred.same(mark, deviceMark(id, person.id))) return { who: `device ${sha(id).slice(0, 16)}`, known: true };
  return { who: `address ${sha(`${ip}`).slice(0, 16)}`, known: false };
}

/* ---------- Sessions ---------- */

function open(person, agent, stay) {
  const started = cred.begin(person.sessions || [], agent, stay, `${person.id}.`);
  save({ ...person, sessions: started.sessions, seen: new Date().toISOString() });
  const id = cred.random(12);
  return { ok: true, person, token: started.token, maxAge: started.maxAge, device: `${id}.${deviceMark(id, person.id)}` };
}
function session(token) {
  const person = get(String(token || '').split('.')[0]);
  if (!person || person.blocked) return null;
  const found = cred.current(person.sessions || [], token);
  return found ? { person, csrf: cred.formKey(token), devices: cred.live(person.sessions) } : null;
}
/** Remembers where someone is, so the greeting and the times fit their day. */
function place(id, zone) {
  const name = String(zone || '').slice(0, 60);
  try { new Intl.DateTimeFormat('en', { timeZone: name }); } catch { return; }
  const person = get(id);
  if (name && person && person.zone !== name) change(id, () => ({ zone: name }));
}
const close = (id, token) => change(id, (p) => ({ sessions: cred.without(p.sessions, token) }));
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

/** What someone said yes to, and when. Offers are a separate yes. */
const consent = (offers) => { const now = new Date().toISOString(); return { terms: now, version: legal.updated, how: 'ticked on the sign-up page, then confirmed the address', ...(offers ? { offers: now } : {}) }; };
const AGREE = 'Tick this box to make an account.';

const TAKEN = 'There is already an account with this email. Sign in instead.';
const newToday = leads.rateLimiter({ windowMs: 60 * 60 * 1000, max: 8 });
/** Checks what was typed and gets it ready. The account itself is made when the code comes back. */
async function prepare(body, { ip }) {
  const { person, errors } = checkDetails(body);
  const weak = cred.weakness(String(body.password || ''), undefined, guessable(person));
  if (weak) errors.password = weak;
  if (!body.agree) errors.agree = AGREE;
  if (Object.keys(errors).length) return { ok: false, errors };
  // The same traps the enquiry form uses: a hidden box, and a form filled in faster than a person can.
  const trap = leads.spamCheck({ name: person.name, business: '', message: '', email: person.email }, body);
  if (trap.isSpam) return { ok: false, message: 'That did not go through. Wait a few seconds and try again.' };
  if (byEmail(person.email)) return { ok: false, errors: { email: TAKEN }, exists: true };
  if (!newToday(ip)) return { ok: false, status: 429, message: 'Several accounts were just made from this connection. Try again in an hour.' };
  return { ok: true, details: { ...person, offers: Boolean(body.offers), agreed: consent(body.offers), password: await cred.hashPassword(String(body.password)) } };
}
/** Makes the account. `person.email` has been shown to be theirs. */
function make({ name, email, phone = '', offers = false, agreed, password = null, google = '' }, { agent, stay }) {
  const id = crypto.randomBytes(6).toString('hex');
  if (!store.claim(claimOf(email), id)) return { ok: false, message: TAKEN };
  if (google) store.write(googleOf(google), id);
  const made = save({ id, name: named(name), email, phone, at: new Date().toISOString(), password, google, verified: true, blocked: false, offers, agreed, sessions: [] });
  return { ...open(made, agent, stay), made: true };
}

/* ---------- Signing in ---------- */

const CLOSED = 'This account is closed. Message us on WhatsApp if that is a mistake.';

async function signIn({ email, password, ip, agent, device, stay }) {
  const person = byEmail(email);
  const { who, known } = sender(person, ip, device);
  const gate = guard.allow(who, known);
  const tooMany = (g) => ({ ok: false, status: 429, wait: g.seconds, message: `Too many wrong tries. Wait ${guesses.words(g.seconds)} and try again.` });
  if (!gate.ok) return tooMany(gate);
  const right = await cred.matches(password, person && person.password);
  if (!right) return { ok: false, ...(gate.left ? {} : { status: 429, wait: gate.seconds }), message: gate.left ? `That email or password is not right.${gate.left < 3 ? ` ${gate.left} ${gate.left === 1 ? 'try' : 'tries'} left.` : ''}` : `That email or password is not right. That was the fifth try, so wait ${guesses.words(gate.seconds)}.` };
  guard.forgive(who);
  if (person.blocked) return { ok: false, message: CLOSED };
  // The password alone is not enough on a device we have not seen, after several wrong tries, or when the address was never confirmed.
  if (!person.verified || !known || gate.left <= 1) return { ok: true, unproven: true, person };
  return open(get(person.id), agent, stay);
}
/** Signs in someone who has just typed the code sent to their address. */
function confirm(id, { agent, stay }) {
  const person = get(id);
  if (!person || person.blocked) return { ok: false, message: CLOSED };
  return open({ ...person, verified: true }, agent, stay);
}

/* ---------- Google ---------- */

/**
 * `who` is what Google says. A Google account that is already joined to a person signs in. Otherwise the
 * address decides: `proven` is true when Google runs the mailbox, or when a code has been typed.
 */
function withGoogle(who, { agent, stay, proven }) {
  const joined = get(store.readText(googleOf(who.sub)).trim());
  if (joined && joined.google === who.sub) return joined.blocked ? { ok: false, message: CLOSED } : open(joined, agent, stay);
  if (!proven) return { ok: true, unproven: true };
  const person = byEmail(who.email);
  // Someone new agrees to the terms first; then `make` gives them their account.
  if (!person) return { ok: true, fresh: true };
  if (person.blocked) return { ok: false, message: CLOSED };
  store.write(googleOf(who.sub), person.id);
  // If the address was never confirmed, someone else may have chosen that password: it goes, and so do its sessions.
  return open({ ...person, google: who.sub, verified: true, ...(person.verified ? {} : { password: null, sessions: [] }) }, agent, stay);
}

/* ---------- A new password ---------- */

/** The owner can hand this link over on WhatsApp, to someone who cannot read their email. */
function resetLink(person) {
  const { code, kept } = cred.ticket(60);
  change(person.id, () => ({ reset: kept }));
  return `${site.origin}/account/reset#key=${person.id}.${code}`;
}
/** Splits what the link carried into the person and the code. */
const fromKey = (key) => { const [id, ...rest] = String(key || '').trim().split('.'); const person = get(id); return person && !person.blocked && cred.opens(person.reset, rest.join('.')) ? person : null; };

/** `proven` is the id of someone who typed the code from their email. Without it the link's key must fit. */
async function reset({ key, proven = '', password = '', again = '', agent }) {
  const fits = () => { const person = proven ? get(proven) : fromKey(key); return person && !person.blocked ? person : null; };
  const person = fits();
  const old = { ok: false, field: 'key', message: 'This link has been used or is too old. Ask for a new one.' };
  if (!person) return old;
  const weak = cred.weakness(String(password), String(again), guessable(person));
  if (weak) return { ok: false, field: 'password', message: weak };
  const kept = await cred.hashPassword(String(password));
  if (!fits()) return old;
  // A code proves the address. A link handed over on WhatsApp does not.
  const now = get(person.id);
  return open({ ...now, password: kept, reset: null, verified: now.verified || Boolean(proven), sessions: [] }, agent, true);
}

/* ---------- Changes the person makes ---------- */

/** Offers on or off, with the time it was last switched. */
const choice = (person, on) => (Boolean(on) === Boolean(person.offers) ? {} : { offers: Boolean(on), agreed: { ...person.agreed, [on ? 'offers' : 'stopped']: new Date().toISOString() } });

function saveDetails(id, body) {
  const before = get(id);
  // The address is the key to the account, so it is changed by us, not in this form.
  const { person, errors } = checkDetails({ ...body, email: before.email });
  if (Object.keys(errors).length) return { ok: false, errors };
  change(id, (p) => ({ name: person.name, phone: person.phone, ...choice(p, body.offers) }));
  return { ok: true };
}
async function changePassword(id, { old, password = '', again = '', token, ip, device }) {
  const person = get(id);
  const { who, known } = sender(person, ip, device);
  const gate = guard.allow(who, known);
  if (!gate.ok) return { ok: false, field: 'old', message: `Too many wrong tries. Wait ${guesses.words(gate.seconds)}.` };
  if (!person.password) return { ok: false, field: 'old', message: 'This account has no password yet.' };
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
  if (person.google) store.remove(googleOf(person.google));
  store.remove(fileOf(id));
  leads.detach(id);
}
async function eraseSelf(id, { old, ip, device }) {
  const person = get(id);
  const { who, known } = sender(person, ip, device);
  const gate = guard.allow(who, known);
  if (!gate.ok) return { ok: false, field: 'gone', message: `Too many wrong tries. Wait ${guesses.words(gate.seconds)}.` };
  // Someone who only uses Google has no password, so they type their address instead.
  if (!person.password) { if (tidy(old) !== person.email) return { ok: false, field: 'gone', message: 'Type the email address of this account.' }; } else if (!await cred.matches(old, person.password)) return { ok: false, field: 'gone', message: 'Your password is not right.' };
  guard.forgive(who);
  erase(id);
  return { ok: true };
}
/* Offers: a signed link turns them off without signing in. */
const stopKey = (id) => cred.sign(serverSecret(), `offers ${id}`).slice(0, 24);
const stopUrl = (id) => `${site.origin}/account/stop?p=${id}&k=${stopKey(id)}`;
const mayStop = (id, key) => ID.test(id || '') && cred.same(key, stopKey(id));
const setOffers = (id, on) => change(id, (p) => choice(p, on));
/** Asked for offers, and the address is confirmed to be theirs. */
const wantOffers = () => all().filter((p) => p.offers && p.verified && !p.blocked);

const block = (id, blocked) => change(id, (p) => ({ blocked, sessions: blocked ? [] : p.sessions }));

module.exports = { get, all, byEmail, prepare, make, consent, AGREE, signIn, confirm, withGoogle, session, place, close, closeOthers, resetLink, reset, saveDetails, changePassword, erase, eraseSelf, stopUrl, mayStop, setOffers, wantOffers, block, isClosed: (person) => Boolean(person && person.blocked), STAY_DAYS: cred.STAY_DAYS };
