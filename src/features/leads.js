'use strict';
/**
 * Enquiries: validate, score for spam, save to disk, and email if SMTP is set.
 *
 * Every enquiry is written to a file before anything else happens, so a mail
 * problem can never lose a lead. Files live in the data folder (see config),
 * outside the app folder, so they survive redeploys:
 *   leads.jsonl  real enquiries, one JSON object per line
 *   spam.jsonl   submissions that looked automated
 *   notes.json   what happened to each one since: its stage, the owner's private note, the last message, the price
 *   threads/     messages between the client and the owner, one file per enquiry
 */
const crypto = require('crypto');
const os = require('os');
const { site, settings, whatsappLink } = require('../config');
const { needs } = require('../content');
const mail = require('./mail');
const mails = require('../mails');
const store = require('./store');

const { append } = store;

/* ---------- Form token: proves the form was open for a few seconds ---------- */

const secret = settings.formSecret
  || crypto.createHash('sha256').update(`${__dirname}|${os.hostname()}|vednity-forms`).digest('hex');
const sign = (value) => crypto.createHmac('sha256', secret).update(value).digest('hex').slice(0, 32);

function issueToken(now = Date.now()) {
  const stamp = String(now);
  return `${stamp}.${sign(stamp)}`;
}

/** Age of a token in milliseconds, or null when it is missing or forged. */
function tokenAge(token, now = Date.now()) {
  const [stamp, signature] = String(token || '').split('.');
  if (!/^\d{12,14}$/.test(stamp || '') || !signature) return null;
  const expected = sign(stamp);
  if (signature.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null;
  return now - Number(stamp);
}

/* ---------- Validation ---------- */

const clean = (value, max) => String(value === undefined || value === null ? '' : value)
  // eslint-disable-next-line no-control-regex
  .replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
  .trim()
  .slice(0, max);

const WHEN = ['This month', 'In one to three months', 'No hurry'];

function validate(body = {}) {
  const lead = {
    name: clean(body.name, 80),
    phone: clean(body.phone, 24),
    email: clean(body.email, 120).toLowerCase(),
    business: clean(body.business, 140),
    // The form lets people tick several things; keep only answers we offered.
    need: [].concat(body.need || []).map((item) => clean(item, 60)).filter((item, i, all) => needs.includes(item) && all.indexOf(item) === i).join(', '),
    message: clean(body.message, 2000),
    // Asked only in the form inside an account.
    ...(WHEN.includes(body.when) ? { when: body.when } : {}),
    ...(clean(body.budget, 60) ? { budget: clean(body.budget, 60) } : {}),
    page: clean(body.page, 200),
    checkedSite: clean(body.checked_site, 300),
    checkedScore: clean(body.checked_score, 20),
  };
  const errors = {};
  if (lead.name.length < 2) errors.name = 'Tell us your name.';
  const digits = lead.phone.replace(/\D/g, '');
  if (lead.phone && (digits.length < 10 || digits.length > 15)) errors.phone = 'That phone number looks incomplete.';
  if (lead.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(lead.email)) errors.email = 'That email address looks incomplete.';
  if (!lead.phone && !lead.email) errors.phone = 'Give us a phone number or an email so we can reply.';
  if (!lead.need) lead.need = needs[0];
  return { lead, errors, ok: Object.keys(errors).length === 0 };
}

function spamCheck(lead, body = {}) {
  let score = 0;
  const reasons = [];
  const add = (points, reason) => { score += points; reasons.push(reason); };

  if (clean(body.ref_code, 200)) add(5, 'filled the hidden box');
  const age = tokenAge(body.t);
  if (age === null) add(1, 'no form token');
  else if (age < 2500) add(3, 'sent within 2.5 seconds');
  else if (age > 48 * 3600 * 1000) add(1, 'stale form token');

  const text = `${lead.name} ${lead.business} ${lead.message}`;
  const links = (text.match(/https?:\/\/|www\./gi) || []).length;
  if (links >= 2) add(2, 'several links');
  if (/[\u0400-\u04FF]/.test(text)) add(2, 'cyrillic text');
  if (links >= 1 && /\b(backlinks?|guest post|casino|crypto|forex|loan offer|viagra|porn)\b/i.test(text)) add(3, 'sales pitch with link');
  if (/^no\.?reply/i.test(lead.email)) add(2, 'no-reply address');

  return { score, reasons, isSpam: score >= 3 };
}

/* ---------- Email ---------- */

/** A copy of the enquiry for the owner. Replying to it writes to the person who asked. */
const notify = (lead, id) => mail.send({ ...mails.enquiry(lead, id, mail.route() === 'mailbox'), replyTo: lead.email });

/* ---------- Public API ---------- */

/**
 * @returns {Promise<{ok: boolean, errors?: object, whatsapp?: string}>}
 */
async function submit(body, { ip = '', account = '' } = {}) {
  const { lead, errors, ok } = validate(body);
  if (!ok) return { ok: false, errors };

  // Someone who is signed in has already shown they are a person.
  const spam = account ? { reasons: [], isSpam: false } : spamCheck(lead, body);
  const id = crypto.randomBytes(5).toString('hex');
  const record = {
    id,
    at: new Date().toISOString(),
    ...lead,
    // A short one-way hash: enough to spot repeat senders without keeping the address.
    sender: ip ? crypto.createHmac('sha256', secret).update(ip).digest('hex').slice(0, 12) : '',
    spam: spam.reasons,
    ...(account ? { account } : {}),
  };

  await append(spam.isSpam ? 'spam.jsonl' : 'leads.jsonl', record);
  if (!spam.isSpam) {
    console.log(`[leads] new enquiry ${id} (${lead.need})`);
    await mail.briefly(notify(lead, id));
  } else {
    console.log(`[leads] filtered as spam ${id}: ${spam.reasons.join(', ')}`);
  }

  const lines = [
    'Hi Vednity, I just sent an enquiry from your website.',
    `Name: ${lead.name}`,
    lead.business && `Business: ${lead.business}`,
    `I need: ${lead.need}`,
    lead.checkedSite && `Website check: ${lead.checkedScore} for ${lead.checkedSite}`,
  ].filter(Boolean);
  return { ok: true, whatsapp: whatsappLink(lines.join('\n')), replyTime: site.replyTime };
}

/** Simple sliding-window limiter, per key, kept in memory. */
function rateLimiter({ windowMs, max }) {
  const hits = new Map();
  return function allow(key) {
    const now = Date.now();
    const recent = (hits.get(key) || []).filter((time) => now - time < windowMs);
    if (recent.length >= max) {
      hits.set(key, recent);
      return false;
    }
    recent.push(now);
    hits.set(key, recent);
    if (hits.size > 5000) {
      for (const [k, times] of hits) if (!times.some((time) => now - time < windowMs)) hits.delete(k);
    }
    return true;
  };
}

/* ---------- For the admin ---------- */

const STAGES = [
  { id: 'new', label: 'New' },
  { id: 'talking', label: 'Talking' },
  { id: 'won', label: 'Won' },
  { id: 'done', label: 'Delivered' },
  { id: 'lost', label: 'Closed' },
];
const NOTES = 'notes.json';

/** Newest first, each with its stage and note. */
function list({ spam = false } = {}) {
  const notes = store.readJson(NOTES, {});
  return store.readLines(spam ? 'spam.jsonl' : 'leads.jsonl')
    .map((lead) => ({ ...lead, isSpam: spam, stage: 'new', note: '', ...notes[lead.id] }))
    .reverse();
}
const find = (id) => list().find((lead) => lead.id === id) || list({ spam: true }).find((lead) => lead.id === id) || null;

function mark(id, { stage, note }) {
  const notes = store.readJson(NOTES, {});
  const next = { ...notes[id] };
  if (STAGES.some((s) => s.id === stage)) next.stage = stage;
  if (note !== undefined) next.note = clean(note, 4000);
  next.changed = new Date().toISOString();
  store.writeJson(NOTES, { ...notes, [id]: next });
}
/** Erases an enquiry and everything written about it. */
function erase(ids) {
  const gone = [...store.takeLines('leads.jsonl', ids), ...store.takeLines('spam.jsonl', ids)];
  const notes = store.readJson(NOTES, {});
  ids.forEach((id) => store.remove(threadOf(id)));
  if (ids.some((id) => notes[id])) { for (const id of ids) delete notes[id]; store.writeJson(NOTES, notes); }
  return gone.length;
}
async function notSpam(id) {
  const [record] = store.takeLines('spam.jsonl', [id]);
  if (record) await append('leads.jsonl', { ...record, spam: [] });
  return Boolean(record);
}

/* ---------- Messages about one enquiry, between a client with an account and the owner ---------- */

const threadOf = (id) => `threads/${id}.jsonl`;
const thread = (id) => store.readLines(threadOf(id));
const note = (id, change) => { const notes = store.readJson(NOTES, {}); store.writeJson(NOTES, { ...notes, [id]: { ...notes[id], ...change } }); };
async function say(id, from, words) {
  const message = { at: new Date().toISOString(), from, text: clean(words, 3000) };
  if (!message.text) return null;
  await append(threadOf(id), message);
  note(id, { last: message, [from === 'owner' ? 'ownerSaw' : 'clientSaw']: message.at });
  return message;
}
/** The price of the work, written by the owner. The client agrees to it in their account. A new price has to be agreed to again. */
const price = (id, body) => {
  const quote = { amount: clean(body.amount, 40), covers: clean(body.covers, 1500), at: new Date().toISOString() };
  if (!/\d/.test(quote.amount) || quote.covers.length < 5) return null;
  note(id, { quote });
  return quote;
};
/** `at` is the price the client was looking at, so nobody agrees to one that has just changed. */
function agree(lead, at) {
  if (!lead.quote || lead.quote.agreed || lead.quote.at !== at) return null;
  const quote = { ...lead.quote, agreed: new Date().toISOString() };
  note(lead.id, { quote, stage: 'won' });
  return quote;
}
/** Something waits for the client: an answer they have not read, or a price they have not agreed to. */
const waits = (lead) => (lead.quote && !lead.quote.agreed && !['lost', 'done'].includes(lead.stage) ? 'price' : unread(lead, 'client') ? 'answer' : '');

/** Is the newest message from the other side, and not read yet? */
const unread = (lead, side) => Boolean(lead.last && lead.last.from !== side && lead.last.at > (lead[`${side}Saw`] || ''));
const saw = (lead, side) => { if (unread(lead, side)) note(lead.id, { [`${side}Saw`]: lead.last.at }); };

/** Requests a client may see: those sent while signed in, and older ones from an address they have confirmed. */
const belongs = (lead, person) => lead.account === person.id || (person.verified && !lead.account && Boolean(lead.email) && lead.email === person.email);
const ofPerson = (person) => list().filter((lead) => belongs(lead, person));
const detach = (account) => ['leads.jsonl', 'spam.jsonl'].forEach((name) => store.editLines(name, (lead) => { if (lead.account !== account) return null; const { account: gone, ...rest } = lead; return rest; }));

module.exports = { WHEN, price, agree, waits, thread, say, unread, saw, ofPerson, detach, submit, validate, spamCheck, issueToken, tokenAge, rateLimiter, STAGES, list, find, mark, erase, notSpam };
