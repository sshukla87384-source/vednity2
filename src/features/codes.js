'use strict';
/**
 * Six-digit codes sent by email. Nothing happens until the right one comes back. One is asked for:
 *
 *   join    before an account is made
 *   verify  once, from people whose account is older than these codes
 *   check   when the password is right but the sign-in looks unusual: a device we have not seen, or wrong tries before it
 *   owner   the same, at the admin
 *
 * What the person is waiting to do is kept in codes/<hash of their ticket>.json. The ticket lives in a cookie,
 * so coming back from the mail app to a page the phone has forgotten still works. The code itself is not
 * stored: it is worked out from the ticket and our own secret, and is the same if it has to be sent again.
 */
const crypto = require('crypto');
const cred = require('./credentials');
const guesses = require('./guesses');
const mail = require('./mail');
const mails = require('../mails');
const store = require('./store');

const LIFE = 15 * 60 * 1000;
const TRIES = 5;
const SENDS = 4;
const GAP = 40 * 1000;

const limits = guesses({ file: 'code-counts.json', all: 400, minutes: 60 });
const fileOf = (ticket) => `codes/${cred.sha(ticket).slice(0, 40)}.json`;
/** `kinds`: what this door accepts, so a client's ticket is worth nothing at the admin. */
function read(ticket, kinds) {
  const kept = /^[\w-]{43}$/.test(ticket || '') ? store.readJson(fileOf(ticket), null) : null;
  return kept && kept.until > Date.now() && kinds.includes(kept.kind) ? kept : null;
}
const codeOf = (ticket) => String(crypto.createHmac('sha256', store.secret()).update(`code ${ticket}`).digest().readUInt32BE(0) % 1000000).padStart(6, '0');
const TOO_MANY = { ok: false, status: 429, message: 'Many codes were just asked for. Wait an hour, or message us on WhatsApp.' };

function tidy() {
  for (const name of store.names('codes')) if (Date.now() - store.changedAt(`codes/${name}`) > 24 * 3600 * 1000) store.remove(`codes/${name}`);
}

const NO_MAIL = { ok: false, status: 503, message: 'We cannot send your code just now. Try again in a few minutes, or message us on WhatsApp.' };
/** False only when the email certainly did not leave. */
const post = async (kept, digits) => await mail.briefly(mail.send({ to: kept.to, code: true, ...mails.code(kept.name, digits, kept.kind, kept.device) }), 9000) !== false;

/** Emails a code and answers with the ticket that waits for it. @returns {Promise<{ok: true, ticket: string} | {ok: false, message: string}>} */
async function ask({ kind, to, name, device = '', data, ip }) {
  if (!mail.ready()) return NO_MAIL;
  // Counted by address, so nobody can fill a stranger's inbox, and by connection.
  if (!limits.allow(`to ${cred.sha(to).slice(0, 16)}`, false, 5).ok || !limits.allow(`from ${cred.sha(ip || '').slice(0, 16)}`, false, 15).ok) return TOO_MANY;
  tidy();
  const ticket = cred.random(32);
  const kept = { kind, to, name, device, data, until: Date.now() + LIFE, tries: 0, sent: [Date.now()] };
  store.writeJson(fileOf(ticket), kept);
  if (await post(kept, codeOf(ticket))) return { ok: true, ticket };
  store.remove(fileOf(ticket));
  return NO_MAIL;
}

/** What the page shows while it waits for the code. */
function look(ticket, kinds) {
  const kept = read(ticket, kinds);
  if (!kept) return null;
  return { kind: kept.kind, to: kept.to, wait: Math.max(0, Math.ceil((kept.sent[kept.sent.length - 1] + GAP - Date.now()) / 1000)), more: kept.sent.length < SENDS };
}

const OLD = { ok: false, gone: true, message: 'This code is too old. Start again and we send a new one.' };
function check(ticket, typed, kinds) {
  const kept = read(ticket, kinds);
  if (!kept) return OLD;
  // Counted before looking, so many guesses sent at once cannot slip past.
  store.writeJson(fileOf(ticket), { ...kept, tries: kept.tries + 1 });
  if (!cred.same(String(typed || '').replace(/\D/g, ''), codeOf(ticket))) {
    const left = TRIES - kept.tries - 1;
    if (left > 0) return { ok: false, message: `That is not the code we sent. ${left} ${left === 1 ? 'try' : 'tries'} left.` };
    store.remove(fileOf(ticket));
    return { ok: false, gone: true, message: 'That was the fifth wrong code. Start again and we send a new one.' };
  }
  store.remove(fileOf(ticket));
  return { ok: true, kind: kept.kind, to: kept.to, data: kept.data };
}

/** The same code once more, for an email that got lost. */
async function again(ticket, kinds) {
  const kept = read(ticket, kinds);
  if (!kept) return OLD;
  const now = look(ticket, kinds);
  if (now.wait) return { ok: false, wait: now.wait, message: `Wait ${now.wait} seconds, then ask again.` };
  if (!now.more || !limits.allow(`to ${cred.sha(kept.to).slice(0, 16)}`, false, 8).ok) return { ok: false, message: 'We have sent it several times. Look in spam, or message us on WhatsApp.' };
  store.writeJson(fileOf(ticket), { ...kept, until: Date.now() + LIFE, sent: [...kept.sent, Date.now()] });
  return await post(kept, codeOf(ticket)) ? { ok: true } : NO_MAIL;
}
const drop = (ticket, kinds) => { if (read(ticket, kinds)) store.remove(fileOf(ticket)); };

module.exports = { ask, look, check, again, drop, LIFE };
