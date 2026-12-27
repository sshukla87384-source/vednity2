'use strict';
/**
 * Site details the owner changes from the admin: phone, email, hours, social links, enquiry email and
 * visit counting. `src/config.js` holds the starting values; anything saved here is laid over them.
 */
const { site, settings } = require('../config');
const store = require('./store');

const FILE = 'site.json';
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const NETWORKS = [
  { id: 'instagram', label: 'Instagram', hosts: ['instagram.com'] },
  { id: 'youtube', label: 'YouTube', hosts: ['youtube.com', 'youtu.be'] },
  { id: 'facebook', label: 'Facebook', hosts: ['facebook.com', 'fb.com'] },
  { id: 'linkedin', label: 'LinkedIn', hosts: ['linkedin.com'] },
  { id: 'x', label: 'X', hosts: ['x.com', 'twitter.com'] },
  { id: 'google', label: 'Google reviews', hosts: ['google.com', 'google.co.in', 'goo.gl', 'g.page', 'share.google'] },
];
const MAIL_HOSTS = {
  hostinger: { label: 'Hostinger mailbox', host: 'smtp.hostinger.com', port: 465, secure: true },
  gmail: { label: 'Gmail', host: 'smtp.gmail.com', port: 465, secure: true },
};

const first = {
  site: { ...site, social: [...site.social], openDays: [...site.openDays] },
  smtp: { ...settings.smtp },
  analytics: { ...settings.analytics },
  google: { ...settings.google },
};
let saved = {};
let version = -1;

/* ---------- Words made from the hours ---------- */

const clock = (time) => { const [h, m] = time.split(':').map(Number); return `${(h + 11) % 12 + 1}${m ? `:${String(m).padStart(2, '0')}` : ''} ${h < 12 ? 'am' : 'pm'}`; };
function daysText(days) {
  const at = days.map((day) => DAYS.indexOf(day)).sort((a, b) => a - b);
  if (at.length === 7) return 'Every day';
  const run = at.length > 2 && at.every((n, i) => i === 0 || n === at[i - 1] + 1);
  if (run) return `${DAYS[at[0]]} to ${DAYS[at[at.length - 1]]}`;
  const names = at.map((n) => DAYS[n]);
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0];
}
const phoneText = (digits) => (/^91\d{10}$/.test(digits) ? `+91 ${digits.slice(2, 7)} ${digits.slice(7)}` : `+${digits}`);

/* ---------- Laying saved values over the starting ones ---------- */

function apply() {
  const s = saved;
  const phone = s.phone || first.site.phoneLink.replace(/\D/g, '');
  const openDays = s.openDays || first.site.openDays;
  const opens = s.opens || first.site.opens;
  const closes = s.closes || first.site.closes;
  Object.assign(site, {
    phoneLink: `+${phone}`,
    phoneDisplay: phoneText(phone),
    whatsapp: s.whatsapp || first.site.whatsapp,
    email: s.email || first.site.email,
    openDays, opens, closes,
    daysText: daysText(openDays),
    hours: `${daysText(openDays)}, ${clock(opens)} to ${clock(closes)} IST`,
    social: s.social ? NETWORKS.filter((n) => s.social[n.id]).map((n) => ({ label: n.label, url: s.social[n.id] })) : first.site.social,
  });
  const mail = s.mail && s.mail.user && s.mail.pass ? s.mail : null;
  Object.assign(settings.smtp, first.smtp, mail ? { ...MAIL_HOSTS[mail.kind] || MAIL_HOSTS.hostinger, user: mail.user, pass: mail.pass, from: mail.user, to: mail.to || mail.user } : {});
  Object.assign(settings.analytics, first.analytics, s.counting || {});
  Object.assign(settings.google, first.google, s.google ? { id: s.google.id || s.google.clientId || '' } : {});
}

/** Picks up a change, also one made by another copy of the app. True when something is different. */
function refresh() {
  const now = store.changedAt(FILE);
  if (now === version) return false;
  version = now;
  saved = store.readJson(FILE, {});
  apply();
  return true;
}
function save(part) {
  refresh();
  store.writeJson(FILE, { ...saved, ...part });
  version = -1;
  refresh();
}

/* ---------- Checking what was typed ---------- */

const text = (value, max = 200) => String(value === undefined || value === null ? '' : value).replace(/\r\n?/g, '\n').trim().slice(0, max);
/** Digits with a country code. Ten digits alone are taken to be an Indian mobile number. */
function phoneDigits(value) {
  let digits = text(value, 30).replace(/\D/g, '').replace(/^00/, '');
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  if (digits.length === 10) digits = `91${digits}`;
  return digits;
}
const isEmail = (value) => /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]{2,}$/.test(value);

function link(value, hosts) {
  const typed = text(value, 300);
  if (!typed) return { url: '' };
  try {
    const url = new URL(/^https?:\/\//i.test(typed) ? typed : `https://${typed}`);
    const host = url.hostname.toLowerCase();
    if (!/^https?:$/.test(url.protocol) || url.username || !host.includes('.')) return { bad: true };
    if (hosts && !hosts.some((h) => host === h || host.endsWith(`.${h}`))) return { bad: true };
    url.protocol = 'https:';
    return { url: url.href };
  } catch { return { bad: true }; }
}

function saveContact(body) {
  const errors = {};
  const phone = phoneDigits(body.phone);
  const whatsapp = phoneDigits(body.whatsapp) || phone;
  const email = text(body.email, 120).toLowerCase();
  const openDays = DAYS.filter((day) => [].concat(body.days || []).includes(day));
  const time = (value) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(text(value)) ? text(value) : '');
  const opens = time(body.opens);
  const closes = time(body.closes);
  if (phone.length < 11 || phone.length > 15) errors.phone = 'Type the full number with its country code.';
  if (whatsapp.length < 11 || whatsapp.length > 15) errors.whatsapp = 'Type the full number with its country code.';
  if (!isEmail(email)) errors.email = 'That email address looks incomplete.';
  if (!openDays.length) errors.days = 'Tick at least one day.';
  if (!opens || !closes || opens >= closes) errors.hours = 'Closing time must be later than opening time.';
  const social = {};
  for (const n of NETWORKS) {
    const result = link(body[n.id], n.hosts);
    if (result.bad) errors[n.id] = `Paste the full link from ${n.label}.`;
    else if (result.url) social[n.id] = result.url;
  }
  if (Object.keys(errors).length) return { ok: false, errors };
  save({ phone, whatsapp, email, openDays, opens, closes, social });
  return { ok: true };
}

function saveMail(body) {
  refresh();
  if (body.remove) { save({ mail: null }); return { ok: true, removed: true }; }
  const errors = {};
  const before = saved.mail || {};
  const kind = MAIL_HOSTS[body.kind] ? body.kind : 'hostinger';
  const user = text(body.mail_user, 120).toLowerCase();
  const to = text(body.mail_to, 120).toLowerCase();
  // Google shows app passwords in groups of four; the spaces are not part of them.
  const typed = String(body.mail_pass || '').slice(0, 200);
  const pass = (kind === 'gmail' ? typed.replace(/\s/g, '') : typed) || (before.user === user && before.kind === kind ? before.pass : '');
  if (!isEmail(user)) errors.mail_user = 'That email address looks incomplete.';
  if (to && !isEmail(to)) errors.mail_to = 'That email address looks incomplete.';
  if (!pass) errors.mail_pass = 'Type the password of this mailbox.';
  if (Object.keys(errors).length) return { ok: false, errors };
  save({ mail: { kind, user, pass, to } });
  return { ok: true };
}

function saveCounting(body) {
  const ga4 = text(body.ga4, 20).toUpperCase();
  const metaPixel = text(body.meta_pixel, 24);
  const errors = {};
  if (ga4 && !/^G-[A-Z0-9]{6,14}$/.test(ga4)) errors.ga4 = 'It starts with G- and has letters and numbers after it.';
  if (metaPixel && !/^\d{8,20}$/.test(metaPixel)) errors.meta_pixel = 'A Pixel ID is numbers only.';
  if (Object.keys(errors).length) return { ok: false, errors };
  save({ counting: { ga4, metaPixel } });
  return { ok: true };
}

/** The ID Google gives a website that offers "Continue with Google". Empty switches it off. */
function saveGoogle(body) {
  const id = body.remove ? '' : text(body.google_id, 200);
  if (id && !/^[\w-]+\.apps\.googleusercontent\.com$/.test(id)) return { ok: false, errors: { google_id: 'It ends with .apps.googleusercontent.com. Copy the client ID, not the secret.' } };
  save({ google: { id } });
  return { ok: true, removed: !id };
}

/** What the admin forms show. The mailbox password is never sent back to the browser. */
function current() {
  refresh();
  const social = Object.fromEntries(NETWORKS.map((n) => [n.id, (site.social.find((s) => s.label === n.label) || {}).url || '']));
  const { mail } = saved;
  return {
    phone: site.phoneDisplay, whatsapp: phoneText(site.whatsapp), email: site.email, days: site.openDays, opens: site.opens, closes: site.closes, ...social,
    // Before a mailbox is saved, the form suggests the owner's own address.
    kind: (mail && mail.kind) || (settings.adminEmail.endsWith('@gmail.com') ? 'gmail' : 'hostinger'), mail_user: (mail && mail.user) || settings.adminEmail, mail_to: (mail && mail.to) || '', hasMail: Boolean(mail && mail.pass),
    google_id: settings.google.id,
    ga4: settings.analytics.ga4, meta_pixel: settings.analytics.metaPixel,
  };
}

refresh();

module.exports = { DAYS, NETWORKS, MAIL_HOSTS, refresh, version: () => version, current, saveContact, saveMail, saveCounting, saveGoogle, phoneDigits, phoneText, isEmail, link, text };
