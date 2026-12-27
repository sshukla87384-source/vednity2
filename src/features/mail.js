'use strict';
/**
 * Sends email. What the emails say and how they look is in src/mails. Two ways out, best first:
 *
 *   mailbox  a Gmail or Hostinger mailbox saved in the admin (or in hPanel)
 *   server   the hosting server's own mail program, signed with our key (see seal.js). Needs no password, but
 *            the host lets only about 100 a day through, so the last ones are kept for sign-in codes
 */
const fs = require('fs');
const { settings } = require('../config');
const details = require('./details');
const limits = require('./limits');
const seal = require('./seal');
const mails = require('../mails');

const DAY = 24 * 3600 * 1000;
const tally = limits('mail-count.json');
const PROGRAMS = ['/usr/sbin/sendmail', '/usr/lib/sendmail'];
let found;
function program() {
  if (settings.sendmail !== 'auto') return settings.sendmail;
  if (found === undefined) found = PROGRAMS.find((file) => { try { fs.accessSync(file, fs.constants.X_OK); return true; } catch { return false; } }) || '';
  return found;
}
/** 'mailbox', 'server' or 'off'. */
function route() {
  details.refresh();
  const { user, pass } = settings.smtp;
  if (user && pass) return 'mailbox';
  return program() ? 'server' : 'off';
}

let transporter = null;
let builtFor = '';
function mailer() {
  const by = route();
  if (by === 'off') return null;
  const { smtp } = settings;
  // Built again when the mailbox is changed in the admin.
  const key = JSON.stringify([by, smtp, program()]);
  if (!transporter || builtFor !== key) {
    // Loaded lazily so the site starts even if mail is never configured.
    const nodemailer = require('nodemailer');
    transporter = nodemailer.createTransport(by === 'server' ? { sendmail: true, newline: 'unix', path: program() } : {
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
  return { transport: transporter, from: by === 'server' ? settings.sender : smtp.from, server: by === 'server' };
}

/** `code`: a sign-in code, which may use the whole daily limit. */
async function hand({ to, replyTo, code = false, ...message }) {
  const post = mailer();
  if (!post) return false;
  if (post.server && !tally.allow('sent', code ? 98 : 80, DAY)) { console.error('[mail] the daily limit of the server is reached; save a mailbox in the admin'); return false; }
  const dkim = post.server ? await seal.signer() : null;
  await post.transport.sendMail({
    ...message,
    from: `"Vednity" <${post.from}>`,
    to: to || settings.smtp.to,
    // An answer address somewhere else, under a message from our own domain, is what forged mail looks like.
    replyTo: post.server ? undefined : replyTo || undefined,
    // Tells mail programs a machine sent it, so nobody's holiday reply comes back.
    headers: { 'Auto-Submitted': 'auto-generated', ...message.headers },
    ...(dkim ? { dkim } : {}),
  });
  return true;
}

/** Resolves to true when the mail server has taken the message, and never throws. */
const send = (message) => hand(message).catch((err) => { console.error('[mail] not sent:', err && err.code, err && err.responseCode); return false; });

/**
 * The host may stop the app as soon as it has answered, so an answer waits a moment for its email to leave.
 * If the mail server is slow, the visitor is not kept: the email carries on by itself.
 */
const briefly = (work, ms = 6000) => { let timer; return Promise.race([work, new Promise((done) => { timer = setTimeout(done, ms, undefined); })]).finally(() => clearTimeout(timer)); };

/** Sends one email to the owner, so they know enquiries will arrive. Answers in words they can act on. */
async function test() {
  if (route() === 'off') return { ok: false, message: 'Save the mailbox and its password first.' };
  try {
    await hand(mails.test());
    return { ok: true, message: `Sent to ${settings.smtp.to}. If it is not there in a minute, look in spam and mark it "Not spam".` };
  } catch (err) {
    console.error('[mail] test failed:', err && err.code, err && err.responseCode);
    if (err && err.code === 'EAUTH') return { ok: false, message: 'The mail server refused the sign-in. Check the mailbox address and its password.' };
    if (err && ['ECONNECTION', 'ETIMEDOUT', 'ESOCKET', 'EDNS'].includes(err.code)) return { ok: false, message: 'The mail server did not answer. Try again in a few minutes.' };
    return { ok: false, message: 'The mail server would not send it. Check that the mailbox exists and can send email.' };
  }
}

/** For the admin: how email leaves, and whether the signature can be checked. */
async function status() {
  const by = route();
  return { by, from: from(), to: settings.smtp.to, signed: by === 'server' ? await seal.published() : true, record: by === 'server' ? seal.record() : null };
}
/** Once, at start-up: writes the DNS record in the log if it still has to be published. */
async function announce() {
  try { const now = await status(); if (!now.signed) console.log(`[mail] publish this TXT record so emails are not taken for spam: ${now.record.name} = ${now.record.value}`); } catch (err) { console.error('[mail]', err && err.message); }
}

/** The address our emails come from. */
const from = () => (route() === 'mailbox' ? settings.smtp.from : settings.sender);

module.exports = { ready: () => route() !== 'off', route, from, send, briefly, test, status, announce };
