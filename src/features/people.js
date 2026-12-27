'use strict';
/**
 * Client accounts. There is one for both websites, and it lives with vednity.com: people sign up and sign
 * in at vednity.com/account. This admin reads the same list, answers requests, closes accounts and sends
 * offers to those who asked for them.
 *
 *   people.json   in the data folder of vednity.com, on the same server (its src/features/people.js)
 *
 * Both websites write to it, so a change takes the same lock and swaps the whole file in at once.
 */
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { site, settings } = require('../config');
const cred = require('./credentials');
const { phoneDigits } = require('./details');
const store = require('./store');

const ID = /^[a-f0-9]{12}$/;
const folder = () => settings.accountsDir;
const file = () => path.join(folder(), 'people.json');
const reachable = () => { try { fs.accessSync(folder(), fs.constants.R_OK | fs.constants.W_OK); return true; } catch { return false; } };

let known = { mark: '', people: {} };
function read() {
  let mark = '';
  try { const s = fs.statSync(file()); mark = `${s.ino}:${s.mtimeMs}:${s.size}`; } catch { return {}; }
  if (mark !== known.mark) {
    // A file that is being replaced, or cannot be read for a moment: keep what we had.
    try { known = { mark, people: JSON.parse(fs.readFileSync(file(), 'utf8')) }; } catch (err) { console.error('[people] the accounts could not be read:', err && err.message); }
  }
  return known.people;
}
const pause = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
function change(edit) {
  const lock = path.join(folder(), '.lock');
  let mine = false;
  for (let tries = 0; tries < 50 && !mine; tries += 1) {
    try { fs.mkdirSync(lock); mine = true; } catch (err) {
      if (err.code !== 'EEXIST') break;
      try { if (Date.now() - fs.statSync(lock).mtimeMs > 4000) fs.rmdirSync(lock); } catch { /* someone else cleared it */ }
      pause(10);
    }
  }
  try {
    if (!fs.existsSync(file())) return;
    const people = JSON.parse(fs.readFileSync(file(), 'utf8'));
    edit(people);
    const draft = `${file()}.${process.pid}.${crypto.randomBytes(3).toString('hex')}.tmp`;
    fs.writeFileSync(draft, JSON.stringify(people), { mode: 0o600 });
    fs.renameSync(draft, file());
  } finally { if (mine) { try { fs.rmdirSync(lock); } catch { /* already gone */ } } }
}

/** The phone number the way this admin uses it: digits only, with the country code. WhatsApp opens nothing without one. */
const shown = (person) => (person ? { ...person, phone: person.phone ? phoneDigits(person.phone) : '' } : null);
const get = (id) => shown((ID.test(id || '') && read()[id]) || null);
const all = () => Object.values(read()).map(shown).sort((a, b) => b.at.localeCompare(a.at));
const byEmail = (email) => { const address = String(email || '').trim().toLowerCase(); return address ? shown(Object.values(read()).find((person) => person.email === address) || null) : null; };
/** The account behind an enquiry: the one it was sent from, or the one with the same confirmed address. */
function behind(lead) {
  const person = (lead.account && get(lead.account)) || byEmail(lead.email);
  return person && person.verified && !person.blocked ? person : null;
}
const block = (id, blocked) => change((people) => { if (people[id]) Object.assign(people[id], { blocked, sessions: blocked ? [] : people[id].sessions }); });
const erase = (id) => change((people) => { delete people[id]; });

/* ---------- Offers: a signed link turns them off without signing in ---------- */

const secret = () => { store.claim('secret.txt', cred.random()); return store.readText('secret.txt').trim(); };
const stopKey = (id) => cred.sign(secret(), `offers ${id}`).slice(0, 24);
const stopUrl = (id) => `${site.origin}/account/stop?p=${id}&k=${stopKey(id)}`;
const mayStop = (id, key) => ID.test(id || '') && cred.same(key, stopKey(id));
const stopOffers = (id) => change((people) => { const person = people[id]; if (person && person.offers) Object.assign(person, { offers: false, agreed: { ...person.agreed, stopped: new Date().toISOString() } }); });
/** Asked for offers, and the address is confirmed to be theirs. */
const wantOffers = () => all().filter((person) => person.offers && person.verified && !person.blocked);

/** Accounts used to be kept here, one file each. vednity.com takes them over at its start; then the old files go. */
function tidy() {
  const people = read(); let gone = 0;
  for (const name of store.names('people')) {
    const [, id] = /^([a-f0-9]{12})\.json$/.exec(name) || [];
    if (id && !people[id]) return gone;
  }
  for (const name of store.names('people')) { store.remove(`people/${name}`); gone += 1; }
  return gone;
}

module.exports = { reachable, get, all, byEmail, behind, block, erase, stopUrl, mayStop, stopOffers, wantOffers, tidy };
