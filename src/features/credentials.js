'use strict';
/** Passwords, one-time links and sessions, done the same way for the owner and for clients. Only hashes are ever stored. */
const crypto = require('crypto');
const { promisify } = require('util');

const DAY = 24 * 3600 * 1000;
const STAY_DAYS = 30;
const VISIT = 12 * 3600 * 1000;

const scrypt = promisify(crypto.scrypt);
const COST = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const sha = (value) => crypto.createHash('sha256').update(String(value)).digest('hex');
const same = (a, b) => crypto.timingSafeEqual(Buffer.from(sha(a)), Buffer.from(sha(b)));
const random = (bytes = 32) => crypto.randomBytes(bytes).toString('base64url');
const sign = (secret, text) => crypto.createHmac('sha256', secret).update(text).digest('base64url');

/* Each hash takes 32 MB for a moment, so only a few run at once and the rest wait their turn. */
let running = 0;
const waiting = [];
async function turn(work) {
  if (running >= 3) await new Promise((resolve) => waiting.push(resolve));
  running += 1;
  try { return await work(); } finally { running -= 1; const next = waiting.shift(); if (next) next(); }
}
const derive = (password, salt) => turn(() => scrypt(String(password).slice(0, 400).normalize('NFKC'), salt, 64, COST));

async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = await derive(password, salt);
  return { salt: salt.toString('base64'), hash: hash.toString('base64'), at: new Date().toISOString() };
}
const nobody = { salt: Buffer.alloc(16).toString('base64'), hash: Buffer.alloc(64).toString('base64') };
/** Takes the same time whether or not there is a password to compare with. */
async function matches(password, kept) {
  const against = kept || nobody;
  const hash = await derive(password || '', Buffer.from(against.salt, 'base64'));
  return crypto.timingSafeEqual(hash, Buffer.from(against.hash, 'base64')) && Boolean(kept);
}

const EASY = /^(password|passwort|vednity|qwerty|qwertyuiop|admin|welcome|india|iloveyou|letmein|12345|123456789)[\W\d_]*$/i;
/** A reason the password will not do, or an empty string. `about` holds words a stranger could guess: the name, the email. */
function weakness(password, again, about = []) {
  if (password.length < 10) return 'Use at least 10 characters. Three or four words together work well.';
  if (password.length > 200) return 'That is longer than 200 characters.';
  const plain = password.toLowerCase();
  const guessable = about.map((word) => String(word || '').toLowerCase()).filter((word) => word.length > 3).some((word) => plain.includes(word) && plain.replace(word, '').length < 8);
  if (new Set(password).size < 5 || EASY.test(password) || guessable) return 'That one is easy to guess. Add a word or two that have nothing to do with you.';
  if (again !== undefined && password !== again) return 'The two passwords are not the same.';
  return '';
}

/* ---------- Sessions: a list kept with the account ---------- */

/** `stay` keeps this device signed in for a month. Without it the cookie goes when the browser closes, and after 12 hours at most. */
function begin(sessions, agent, stay, prefix = '') {
  const token = `${prefix}${random()}`;
  const now = Date.now();
  const list = sessions.filter((s) => s.until > now).slice(-9);
  list.push({ id: sha(token), at: now, until: now + (stay ? STAY_DAYS * DAY : VISIT), agent: String(agent || '').slice(0, 200) });
  return { token, sessions: list, maxAge: stay ? STAY_DAYS * DAY : undefined };
}
const current = (sessions, token) => { const id = sha(token); return sessions.find((s) => s.id === id && s.until > Date.now()) || null; };
const without = (sessions, token) => { const id = sha(token); return sessions.filter((s) => s.id !== id); };
const only = (sessions, token) => { const id = sha(token); return sessions.filter((s) => s.id === id); };
const live = (sessions) => sessions.filter((s) => s.until > Date.now()).length;
const formKey = (token) => sign(token, 'form');

/* ---------- One-time links ---------- */

/** What is stored, and what goes in the link. */
function ticket(minutes) { const code = random(24); return { code, kept: { id: sha(code), until: Date.now() + minutes * 60000 } }; }
const opens = (kept, code) => Boolean(kept && kept.until > Date.now() && code && same(kept.id, sha(String(code).trim())));

module.exports = { sha, same, random, sign, hashPassword, matches, weakness, begin, current, without, only, live, formKey, ticket, opens, STAY_DAYS };
