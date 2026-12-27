'use strict';
/**
 * Enquiries: validate, score for spam, save to disk, and email if SMTP is set.
 *
 * Every enquiry is written to a file before anything else happens, so a mail
 * problem can never lose a lead. Files live in the data folder (see config),
 * outside the app folder, so they survive redeploys:
 *   leads.jsonl  real enquiries, one JSON object per line
 *   spam.jsonl   submissions that looked automated
 *   notes.json   what the owner did with each one in the admin: its stage and a private note
 */
const crypto = require('crypto');
const os = require('os');
const { site, settings, whatsappLink } = require('../config');
const { needs } = require('../content');
const details = require('./details');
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
  .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
  .trim()
  .slice(0, max);

function validate(body = {}) {
  const lead = {
    name: clean(body.name, 80),
    phone: clean(body.phone, 24),
    email: clean(body.email, 120).toLowerCase(),
    business: clean(body.business, 140),
    // The form lets people tick several things; keep only answers we offered.
    need: [].concat(body.need || []).map((item) => clean(item, 60)).filter((item, i, all) => needs.includes(item) && all.indexOf(item) === i).join(', '),
    message: clean(body.message, 2000),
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

let transporter = null;
let builtFor = '';
function mailer() {
  details.refresh();
  const { smtp } = settings;
  if (!smtp.user || !smtp.pass || !smtp.to) return null;
  // Built again when the mailbox is changed in the admin.
  const key = JSON.stringify(smtp);
  if (!transporter || builtFor !== key) {
    // Loaded lazily so the site starts even if mail is never configured.
    const nodemailer = require('nodemailer');
    transporter = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.secure,
      auth: { user: smtp.user, pass: smtp.pass },
      connectionTimeout: 12000,
      greetingTimeout: 12000,
      socketTimeout: 20000,
    });
    builtFor = key;
  }
  return transporter;
}

function describe(lead) {
  return [
    `Name: ${lead.name}`,
    lead.phone && `Phone: ${lead.phone}`,
    lead.email && `Email: ${lead.email}`,
    lead.business && `Business: ${lead.business}`,
    `Needs: ${lead.need}`,
    lead.checkedSite && `Website check: ${lead.checkedSite} (${lead.checkedScore || 'no score'})`,
    lead.message && `\n${lead.message}`,
  ].filter(Boolean).join('\n');
}

async function notify(lead, id) {
  const transport = mailer();
  if (!transport) return false;
  const { smtp } = settings;
  await transport.sendMail({
    from: `"Vednity website" <${smtp.from}>`,
    to: smtp.to,
    replyTo: lead.email || undefined,
    subject: `New enquiry: ${lead.name} (${lead.need})`,
    text: `${describe(lead)}\n\nOpen it: ${site.origin}/admin/enquiries/${id}\nSent from ${site.origin}${lead.page || '/'}`,
  });
  return true;
}

/** Sends one email to the owner, so they know enquiries will arrive. Answers in words they can act on. */
async function testMail() {
  const transport = mailer();
  if (!transport) return { ok: false, message: 'Save the mailbox and its password first.' };
  const { smtp } = settings;
  try {
    await transport.sendMail({ from: `"Vednity website" <${smtp.from}>`, to: smtp.to, subject: 'Your website can email you', text: `This is a test from ${site.origin}/admin.\n\nNew enquiries will arrive here from now on.` });
    return { ok: true, message: `Sent to ${smtp.to}. If it is not there in a minute, look in spam.` };
  } catch (err) {
    console.error('[leads] test email failed:', err && err.code, err && err.responseCode);
    if (err && err.code === 'EAUTH') return { ok: false, message: 'The mail server refused the sign-in. Check the mailbox address and its password.' };
    if (err && ['ECONNECTION', 'ETIMEDOUT', 'ESOCKET', 'EDNS'].includes(err.code)) return { ok: false, message: 'The mail server did not answer. Try again in a few minutes.' };
    return { ok: false, message: 'The mail server would not send it. Check that the mailbox exists and can send email.' };
  }
}

/* ---------- Public API ---------- */

/**
 * @returns {Promise<{ok: boolean, errors?: object, whatsapp?: string}>}
 */
async function submit(body, { ip = '' } = {}) {
  const { lead, errors, ok } = validate(body);
  if (!ok) return { ok: false, errors };

  const spam = spamCheck(lead, body);
  const id = crypto.randomBytes(5).toString('hex');
  const record = {
    id,
    at: new Date().toISOString(),
    ...lead,
    // A short one-way hash: enough to spot repeat senders without keeping the address.
    sender: ip ? crypto.createHmac('sha256', secret).update(ip).digest('hex').slice(0, 12) : '',
    spam: spam.reasons,
  };

  await append(spam.isSpam ? 'spam.jsonl' : 'leads.jsonl', record);
  if (!spam.isSpam) {
    notify(lead, id).catch((err) => console.error('[leads] email failed:', err && err.message));
    console.log(`[leads] new enquiry ${id} (${lead.need})`);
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
  if (ids.some((id) => notes[id])) { for (const id of ids) delete notes[id]; store.writeJson(NOTES, notes); }
  return gone.length;
}
async function notSpam(id) {
  const [record] = store.takeLines('spam.jsonl', [id]);
  if (record) await append('leads.jsonl', { ...record, spam: [] });
  return Boolean(record);
}

module.exports = { submit, validate, spamCheck, issueToken, tokenAge, rateLimiter, testMail, STAGES, list, find, mark, erase, notSpam };
