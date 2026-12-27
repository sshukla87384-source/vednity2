'use strict';
/**
 * Client accounts. Each person is one small file, so two people signing up at the same moment cannot
 * overwrite each other, and a second tiny file per email address makes sure an address is used once.
 *
 *   people/<id>.json         { id, name, email, phone, at, password, verified, blocked, offers, sessions, verify, reset }
 *   people/email-<hash>.txt  the id that owns the address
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
const mail = require('./mail');
const mails = require('../mails');
const store = require('./store');

const guard = guesses({ file: 'people-attempts.json', all: 200 });
const { sha } = cred;
const ID = /^[a-f0-9]{12}$/;
const fileOf = (id) => `people/${id}.json`;
const claimOf = (email) => `people/email-${sha(email).slice(0, 40)}.txt`;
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

const newToday = leads.rateLimiter({ windowMs: 60 * 60 * 1000, max: 5 });
async function create(body, { ip, agent, stay }) {
  const { person, errors } = checkDetails(body);
  const weak = cred.weakness(String(body.password || ''), undefined, guessable(person));
  if (weak) errors.password = weak;
  if (Object.keys(errors).length) return { ok: false, errors };
  // The same traps the enquiry form uses: a hidden box, and a form filled in faster than a person can.
  const trap = leads.spamCheck({ name: person.name, business: '', message: '', email: person.email }, body);
  if (trap.isSpam) return { ok: false, message: 'That did not go through. Wait a few seconds and try again.' };
  if (byEmail(person.email)) return { ok: false, errors: { email: 'There is already an account with this email. Sign in instead.' }, exists: true };
  if (!newToday(ip)) return { ok: false, status: 429, message: 'Several accounts were just made from this connection. Try again in an hour.' };
  const password = await cred.hashPassword(String(body.password));
  const id = crypto.randomBytes(6).toString('hex');
  if (!store.claim(claimOf(person.email), id)) return { ok: false, errors: { email: 'There is already an account with this email. Sign in instead.' }, exists: true };
  const made = save({ id, ...person, at: new Date().toISOString(), password, verified: false, blocked: false, offers: Boolean(body.offers), sessions: [] });
  return open(made, agent, stay);
}

/* ---------- Signing in ---------- */

async function signIn({ email, password, ip, agent, device, stay }) {
  const person = byEmail(email);
  const { who, known } = sender(person, ip, device);
  const gate = guard.allow(who, known);
  const tooMany = (g) => ({ ok: false, status: 429, wait: g.seconds, message: `Too many wrong tries. Wait ${guesses.words(g.seconds)} and try again.` });
  if (!gate.ok) return tooMany(gate);
  const right = await cred.matches(password, person && person.password);
  if (!right) return { ok: false, ...(gate.left ? {} : { status: 429, wait: gate.seconds }), message: gate.left ? `That email or password is not right.${gate.left < 3 ? ` ${gate.left} ${gate.left === 1 ? 'try' : 'tries'} left.` : ''}` : `That email or password is not right. That was the fifth try, so wait ${guesses.words(gate.seconds)}.` };
  guard.forgive(who);
  if (person.blocked) return { ok: false, message: 'This account is closed. Message us on WhatsApp if that is a mistake.' };
  return open(get(person.id), agent, stay);
}

/* ---------- Links by email: confirming an address, replacing a password ---------- */

const link = (page, person, code) => `${site.origin}/account/${page}#key=${person.id}.${code}`;
/** Splits what the link carried into the person and the code. */
const fromKey = (key) => { const [id, ...rest] = String(key || '').trim().split('.'); return { person: get(id), code: rest.join('.') }; };

/** The first one is the welcome email; it carries the same link. */
function sendVerify(id, { welcome = false } = {}) {
  const person = get(id);
  if (!person || person.verified || !mail.ready()) return Promise.resolve(false);
  if (person.verify && person.verify.sent > Date.now() - 60000) return Promise.resolve(true);
  const { code, kept } = cred.ticket(3 * 24 * 60);
  change(id, () => ({ verify: { ...kept, sent: Date.now() } }));
  const url = link('confirm', person, code);
  return mail.send({ to: person.email, ...(welcome ? mails.welcome(person, url) : mails.confirm(person, url)) });
}
/** Only the person who is signed in to the account can confirm its address: a stranger who used your email gains nothing. */
function verify(key, signedIn) {
  const { person, code } = fromKey(key);
  if (!person || person.id !== signedIn || !cred.opens(person.verify, code)) return null;
  return change(person.id, () => ({ verified: true, verify: null }));
}

/** Makes a link that replaces the password. The owner can hand it over on WhatsApp when email is not set up. */
function resetLink(person) {
  const { code, kept } = cred.ticket(60);
  change(person.id, (p) => ({ reset: kept, asked: [...(p.asked || []).filter((t) => Date.now() - t < 3600000), Date.now()] }));
  return link('reset', person, code);
}
function forgot(email) {
  const person = byEmail(email);
  if (!person || person.blocked || (person.asked || []).filter((t) => Date.now() - t < 3600000).length >= 3) return;
  const url = resetLink(person);
  mail.send({ to: person.email, ...mails.reset(person.name, url, 'one hour') });
}
async function reset({ key, password = '', again = '', agent }) {
  const fits = () => { const { person, code } = fromKey(key); return person && !person.blocked && cred.opens(person.reset, code) ? person : null; };
  const person = fits();
  if (!person) return { ok: false, field: 'key', message: 'This link has been used or is too old. Ask for a new one.' };
  const weak = cred.weakness(String(password), String(again), guessable(person));
  if (weak) return { ok: false, field: 'password', message: weak };
  const kept = await cred.hashPassword(String(password));
  if (!fits()) return { ok: false, field: 'key', message: 'This link has been used or is too old. Ask for a new one.' };
  return open({ ...get(person.id), password: kept, reset: null, sessions: [] }, agent, true);
}

/* ---------- Changes the person makes ---------- */

function saveDetails(id, body) {
  const before = get(id);
  // The address is the key to the account, so it is changed by us, not in this form.
  const { person, errors } = checkDetails({ ...body, email: before.email });
  if (Object.keys(errors).length) return { ok: false, errors };
  change(id, () => ({ name: person.name, phone: person.phone, offers: Boolean(body.offers) }));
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
  store.remove(fileOf(id));
  leads.detach(id);
}
async function eraseSelf(id, { old, ip, device }) {
  const person = get(id);
  const { who, known } = sender(person, ip, device);
  const gate = guard.allow(who, known);
  if (!gate.ok) return { ok: false, field: 'gone', message: `Too many wrong tries. Wait ${guesses.words(gate.seconds)}.` };
  if (!await cred.matches(old, person.password)) return { ok: false, field: 'gone', message: 'Your password is not right.' };
  guard.forgive(who);
  erase(id);
  return { ok: true };
}
/* Offers: a signed link turns them off without signing in. */
const stopKey = (id) => cred.sign(serverSecret(), `offers ${id}`).slice(0, 24);
const stopUrl = (id) => `${site.origin}/account/stop?p=${id}&k=${stopKey(id)}`;
const mayStop = (id, key) => ID.test(id || '') && cred.same(key, stopKey(id));
const setOffers = (id, on) => change(id, () => ({ offers: Boolean(on) }));
/** Asked for offers, and the address is confirmed to be theirs. */
const wantOffers = () => all().filter((p) => p.offers && p.verified && !p.blocked);

const block = (id, blocked) => change(id, (p) => ({ blocked, sessions: blocked ? [] : p.sessions }));

module.exports = { get, all, create, signIn, session, close, closeOthers, sendVerify, verify, forgot, resetLink, reset, saveDetails, changePassword, erase, eraseSelf, stopUrl, mayStop, setOffers, wantOffers, block, STAY_DAYS: cred.STAY_DAYS };
