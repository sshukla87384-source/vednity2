'use strict';
/** Sends email to the owner through the mailbox saved in the admin (or in hPanel). Plain text only. */
const { site, settings } = require('../config');
const details = require('./details');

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

/** Resolves to true when the mail server has taken the message, and never throws. */
async function send({ to, subject, text, replyTo }) {
  const transport = mailer();
  if (!transport) return false;
  const { smtp } = settings;
  try {
    await transport.sendMail({ from: `"Vednity website" <${smtp.from}>`, to: to || smtp.to, replyTo: replyTo || undefined, subject, text });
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
async function test() {
  const transport = mailer();
  if (!transport) return { ok: false, message: 'Save the mailbox and its password first.' };
  const { smtp } = settings;
  try {
    await transport.sendMail({ from: `"Vednity website" <${smtp.from}>`, to: smtp.to, subject: 'Your website can email you', text: `This is a test from ${site.origin}/admin.\n\nFrom now on you get a copy of every new enquiry, and a note when someone signs in to your admin.` });
    return { ok: true, message: `Sent to ${smtp.to}. If it is not there in a minute, look in spam.` };
  } catch (err) {
    console.error('[mail] test failed:', err && err.code, err && err.responseCode);
    if (err && err.code === 'EAUTH') return { ok: false, message: 'The mail server refused the sign-in. Check the mailbox address and its password.' };
    if (err && ['ECONNECTION', 'ETIMEDOUT', 'ESOCKET', 'EDNS'].includes(err.code)) return { ok: false, message: 'The mail server did not answer. Try again in a few minutes.' };
    return { ok: false, message: 'The mail server would not send it. Check that the mailbox exists and can send email.' };
  }
}

module.exports = { ready: () => Boolean(mailer()), send, briefly, test };
