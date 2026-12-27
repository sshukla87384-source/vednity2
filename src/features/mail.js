'use strict';
/**
 * Sends email. What the emails say and how they look is in src/mails.
 *
 * Two ways out, the better one first:
 *   mailbox  the one saved in the admin, or in hPanel
 *   server   the hosting server's own mail program, signed by us (see dkim.js). It needs no password,
 *            but the host lets only 100 a day through, so codes go first and offers never use it
 */
const fs = require('fs');
const { site, settings } = require('../config');
const details = require('./details');
const dkim = require('./dkim');
const limits = require('./limits');
const store = require('./store');
const mails = require('../mails');

const PROGRAMS = ['/usr/sbin/sendmail', '/usr/lib/sendmail'];
const DAY = 24 * 3600 * 1000;
const tally = limits('mail-count.json');

const canRun = (file) => { try { fs.accessSync(file, fs.constants.X_OK); return true; } catch { return false; } };
const program = () => process.env.SENDMAIL_PATH || (settings.production ? PROGRAMS.find(canRun) || '' : '');

function route() {
  details.refresh();
  const { smtp } = settings;
  if (smtp.user && smtp.pass) return 'mailbox';
  return program() ? 'server' : 'off';
}

let transporter = null;
let builtFor = '';
function mailer() {
  const way = route();
  if (way === 'off') return null;
  const { smtp } = settings;
  // Built again when the mailbox is changed in the admin.
  const key = JSON.stringify([way, smtp]);
  if (!transporter || builtFor !== key) {
    // Loaded lazily so the site starts even if mail is never configured.
    const nodemailer = require('nodemailer');
    transporter = way === 'server'
      ? nodemailer.createTransport({ sendmail: true, newline: 'unix', path: program(), dkim: dkim.options() })
      : nodemailer.createTransport({
        host: smtp.host,
        port: smtp.port,
        secure: smtp.secure,
        // Never send the mailbox password over a connection that is not encrypted. Tests use a server on this machine.
        requireTLS: !smtp.secure && !['127.0.0.1', 'localhost'].includes(smtp.host),
        auth: { user: smtp.user, pass: smtp.pass },
        connectionTimeout: 12000,
        greetingTimeout: 12000,
        socketTimeout: 20000,
      });
    builtFor = key;
  }
  return transporter;
}

const from = () => `"Vednity" <${route() === 'server' ? site.mailFrom : settings.smtp.from}>`;
/** An answer address at Gmail under a message from our own domain is what forged mail looks like, so the server's emails carry none. */
const reply = (to) => (route() === 'server' ? undefined : to || undefined);
const body = ({ text, html }) => ({ text, html: route() === 'server' ? mails.plain(html) : html });

/** Resolves to true when the mail server has taken the message, and never throws. `first` is for codes: they may use the whole daily limit. */
async function send({ to, subject, text, html, replyTo, headers, first = false }) {
  const transport = mailer();
  if (!transport) return false;
  if (route() === 'server' && !tally.allow('sent', first ? 98 : 80, DAY)) { console.error('[mail] the server\'s daily limit is reached; connect a mailbox in the admin'); return false; }
  try {
    await transport.sendMail({ from: from(), to: to || settings.smtp.to, replyTo: reply(replyTo), subject, ...body({ text, html }), headers: { 'Auto-Submitted': 'auto-generated', ...headers } });
    return true;
  } catch (err) {
    console.error('[mail] not sent:', err && err.code, err && err.responseCode);
    return false;
  }
}

/**
 * The host may stop the app as soon as it has answered, so an answer waits a moment for its email to leave.
 * If the mail server is slow, the visitor is not kept: the email carries on by itself.
 */
const briefly = (work, ms = 6000) => { let timer; return Promise.race([work, new Promise((done) => { timer = setTimeout(done, ms, false); })]).finally(() => clearTimeout(timer)); };

/** Sends one email to the owner, so they know enquiries will arrive. Answers in words they can act on. */
async function test(to = settings.smtp.to) {
  const transport = mailer();
  if (!transport) return { ok: false, message: 'Save the mailbox and its password first.' };
  try {
    const message = mails.test();
    await transport.sendMail({ from: from(), to, subject: message.subject, ...body(message) });
    return { ok: true, message: `Sent to ${to}. If it is not there in a minute, look in spam.` };
  } catch (err) {
    console.error('[mail] test failed:', err && err.code, err && err.responseCode);
    if (err && err.code === 'EAUTH') return { ok: false, message: 'The mail server refused the sign-in. Check the mailbox address and its password.' };
    if (err && ['ECONNECTION', 'ETIMEDOUT', 'ESOCKET', 'EDNS'].includes(err.code)) return { ok: false, message: 'The mail server did not answer. Try again in a few minutes.' };
    return { ok: false, message: 'The mail server would not send it. Check that the mailbox exists and can send email.' };
  }
}

/**
 * Says in the log whether the signature can be checked yet. To test delivery, put addresses in
 * mail-check-to.txt in the data folder, one a line: a sample goes to each at the next start, and the
 * file goes away. A word after the address picks the sample: code, welcome or enquiry.
 */
async function atStart() {
  if (route() === 'server') {
    const { dkim: published } = await dkim.check();
    console.log(published ? '[mail] sent by the server, signed; the DNS has our key' : `[mail] sent by the server, signed; add TXT ${dkim.name()} = ${dkim.record()}`);
  }
  const wanted = store.readText('mail-check-to.txt').split('\n').map((line) => line.trim().split(/\s+/)).filter(([to]) => details.isEmail(to || '')).slice(0, 5);
  if (!wanted.length) return;
  store.remove('mail-check-to.txt');
  const asha = { id: '000000000000', name: 'Asha Verma', email: 'asha@example.org', phone: '' };
  const samples = { code: () => mails.code({ name: 'Asha', code: '482913', purpose: 'join' }), welcome: () => mails.welcome(asha), enquiry: () => mails.enquiry({ ...asha, need: 'Website', message: 'A sample enquiry. We sell handmade lamps and would like a website that takes orders from India and abroad.' }, '0000000000') };
  for (const [to, kind] of wanted) {
    // eslint-disable-next-line no-await-in-loop
    console.log(`[mail] sample (${kind || 'code'}) sent:`, await send({ to, first: true, ...(samples[kind] || samples.code)() }));
  }
}

module.exports = { atStart, route, ready: () => route() !== 'off', bulk: () => route() === 'mailbox', send, briefly, test };
