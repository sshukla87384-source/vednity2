'use strict';
/**
 * Six-digit codes sent by email. An account is made, and a forgotten password replaced, only after the
 * code from the email has been typed in the same browser that asked for it.
 *
 *   codes/<id>.json  { id, purpose, email, data, secret, code, until, tries, sent, at, passed }
 *
 * Only hashes of the code and of the browser's ticket are stored. A code lives ten minutes and allows
 * five tries; a new one can be asked for after 45 seconds.
 */
const crypto = require('crypto');
const cred = require('./credentials');
const limits = require('./limits');
const store = require('./store');

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const LIFE = 10 * MINUTE;
const TRIES = 5;
const AGAIN = 45 * 1000;
const counts = limits('codes-sent.json');

const fileOf = (id) => `codes/${id}.json`;
const secretKey = () => { store.claim('secret.txt', cred.random()); return store.readText('secret.txt').trim(); };
const hashOf = (id, code) => cred.sign(secretKey(), `code ${id} ${code}`);
const digits = () => String(crypto.randomInt(0, 1000000)).padStart(6, '0');
const save = (record) => { store.writeJson(fileOf(record.id), record); return record; };

/** The record this browser's ticket opens, while it is still of use. */
function open(ticket) {
  const [id, secret] = String(ticket || '').split('.');
  if (!/^[a-f0-9]{16}$/.test(id || '') || !secret) return null;
  const record = store.readJson(fileOf(id), null);
  return record && cred.same(record.secret, cred.sha(secret)) && Date.now() - record.at < HOUR ? record : null;
}
const drop = (record) => { if (record) store.remove(fileOf(record.id)); };
function sweep() {
  for (const name of store.names('codes')) {
    const record = /^[a-f0-9]{16}\.json$/.test(name) ? store.readJson(`codes/${name}`, null) : null;
    if (!record || Date.now() - record.at > HOUR) store.remove(`codes/${name}`);
  }
}

/** Strangers cannot use our forms to fill somebody's inbox. */
const room = (email, ip) => counts.allow(`to ${cred.sha(email).slice(0, 20)}`, 6, HOUR) && counts.allow(`from ${cred.sha(ip || '').slice(0, 20)}`, 15, HOUR);
const TOO_MANY = 'Several codes were sent already. Wait an hour, or message us on WhatsApp.';

/** Puts a new code in the record and returns it, to be emailed. */
function fresh(record) {
  const code = digits();
  save({ ...record, code: hashOf(record.id, code), until: Date.now() + LIFE, tries: 0, sent: Date.now() });
  return code;
}

/** `real: false` makes a ticket that no code opens, so a stranger cannot learn whether an address has an account. */
function start({ purpose, email, data = {}, ip, real = true }) {
  sweep();
  if (!room(email, ip)) return { ok: false, status: 429, message: TOO_MANY };
  const id = crypto.randomBytes(8).toString('hex');
  const secret = cred.random();
  const code = fresh({ id, purpose, email, data, real, secret: cred.sha(secret), at: Date.now(), passed: false });
  return { ok: true, ticket: `${id}.${secret}`, code: real ? code : '' };
}

/** A ticket for a step that needs no code, because the address has been proven another way. */
function hold({ purpose, email, data = {} }) {
  const id = crypto.randomBytes(8).toString('hex');
  const secret = cred.random();
  save({ id, purpose, email, data, real: true, secret: cred.sha(secret), at: Date.now(), sent: 0, until: 0, tries: TRIES, passed: true });
  return `${id}.${secret}`;
}

/** Another code for the same ticket. */
function again(ticket, ip) {
  const record = open(ticket);
  if (!record || record.passed) return { ok: false, gone: true };
  const wait = Math.ceil((record.sent + AGAIN - Date.now()) / 1000);
  if (wait > 0) return { ok: false, wait, message: `Wait ${wait} seconds, then ask again.` };
  if (!room(record.email, ip)) return { ok: false, message: TOO_MANY };
  const code = fresh({ ...record, at: Date.now() });
  return { ok: true, record, code: record.real ? code : '' };
}

/** Compares what was typed. The right code can be used once. */
function check(ticket, typed) {
  const record = open(ticket);
  if (!record || record.passed) return { ok: false, gone: true };
  if (Date.now() > record.until) return { ok: false, message: 'That code is too old. Ask for a new one.' };
  if (record.tries >= TRIES) return { ok: false, message: 'That was the fifth try. Ask for a new code.' };
  // Counted before it is compared, so many tries at once cannot slip past.
  save({ ...record, tries: record.tries + 1 });
  const code = String(typed || '').replace(/\D/g, '');
  if (!record.real || !cred.same(hashOf(record.id, code), record.code)) {
    const left = TRIES - record.tries - 1;
    return { ok: false, message: left ? `That code is not right. ${left} ${left === 1 ? 'try' : 'tries'} left.` : 'That code is not right. That was the fifth try, so ask for a new code.' };
  }
  save({ ...record, tries: TRIES, passed: true, at: Date.now() });
  return { ok: true, record };
}
/** For the step after the code: the record, if its code was typed in the last fifteen minutes. */
const passed = (ticket, purpose) => { const record = open(ticket); return record && record.passed && record.purpose === purpose && Date.now() - record.at < 15 * MINUTE ? record : null; };

/** Seconds until another code may be asked for. */
const waitFor = (record) => Math.max(0, Math.ceil((record.sent + AGAIN - Date.now()) / 1000));

module.exports = { start, hold, again, check, open, passed, drop, waitFor, MINUTES: LIFE / MINUTE };
