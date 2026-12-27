'use strict';
/** What happened at the admin's door. The owner sees the list under Account and gets an email about the ones that matter. */
const mail = require('./mail');
const mails = require('../mails');
const store = require('./store');

const FILE = 'activity.jsonl';
const KEEP = 200;
const MAX_AGE = 90 * 24 * 3600 * 1000;

const KINDS = {
  in: { label: 'Signed in', subject: 'New sign-in to your Vednity admin', line: 'Someone signed in to your website admin with your email and password.' },
  wrong: { label: 'Wrong email or password' },
  code: { label: 'Right password on an unusual sign-in, code emailed' },
  badcode: { label: 'Wrong code' },
  locked: { label: 'Blocked after 5 wrong tries', subject: 'Wrong passwords at your Vednity admin', line: 'Someone typed a wrong email or password five times. They are blocked for 15 minutes. They did not get in.' },
  forgot: { label: 'Link for a new password asked for' },
  setup: { label: 'New password chosen', subject: 'Your Vednity admin password was set', line: 'A new admin password was chosen, with a setup key or a link from your email. Every other device was signed out.' },
  password: { label: 'Password changed', subject: 'Your Vednity admin password was changed', line: 'The admin password was changed. Every other device was signed out.' },
  email: { label: 'Sign-in email changed', subject: 'Your Vednity admin email was changed', line: 'The email used to sign in to your admin was changed.' },
  others: { label: 'Other devices signed out' },
  out: { label: 'Signed out' },
};

/** "Chrome on Android", from the long line a browser sends about itself. */
function device(agent) {
  const text = String(agent || '');
  const first = (pairs, fallback) => (pairs.find(([pattern]) => pattern.test(text)) || [null, fallback])[1];
  const browser = first([[/Edg|EdgA|EdgiOS/, 'Edge'], [/OPR|Opera/, 'Opera'], [/SamsungBrowser/, 'Samsung Internet'], [/Firefox|FxiOS/, 'Firefox'], [/Chrome|CriOS/, 'Chrome'], [/Safari/, 'Safari']], 'An unknown browser');
  const system = first([[/iPhone/, 'iPhone'], [/iPad/, 'iPad'], [/Android/, 'Android'], [/Windows/, 'Windows'], [/Mac OS X|Macintosh/, 'Mac'], [/Linux/, 'Linux']], 'an unknown device');
  return `${browser} on ${system}`;
}

const read = () => store.readLines(FILE).filter((event) => KINDS[event.kind] && Date.now() - Date.parse(event.at) < MAX_AGE);

async function record(kind, { ip = '', agent = '', to = [], detail = '' } = {}) {
  const type = KINDS[kind];
  const before = read();
  const now = new Date();
  // Repeated attacks get one email in half an hour, so a stranger cannot flood the owner's inbox.
  const quiet = kind === 'locked' && before.some((event) => event.kind === 'locked' && event.told && now - Date.parse(event.at) < 30 * 60 * 1000);
  const tell = Boolean(type.subject) && !quiet && mail.ready();
  const event = { at: now.toISOString(), kind, device: device(agent), ip: String(ip).slice(0, 60), detail, told: tell };
  store.write(FILE, `${[...before.slice(-(KEEP - 1)), event].map((e) => JSON.stringify(e)).join('\n')}\n`);
  if (!tell) return;
  const message = mails.alert({ subject: type.subject, line: type.line, detail, event });
  await mail.briefly(Promise.all([...new Set([].concat(to))].filter(Boolean).map((address) => mail.send({ to: address, ...message }))), 5000);
}

/** Wrong passwords in the last hour, from anywhere. */
const wrongLately = () => read().filter((event) => ['wrong', 'locked'].includes(event.kind) && Date.now() - Date.parse(event.at) < 3600000).length;

const recent = (count = 20) => read().slice(-count).reverse().map((event) => ({ ...event, label: KINDS[event.kind].label, alarming: ['wrong', 'locked', 'badcode'].includes(event.kind) }));

module.exports = { record, recent, wrongLately, device };
