'use strict';
/**
 * A signature on every email the hosting server sends for us. Without it Gmail cannot tell that a
 * message really comes from this website, and puts it in spam.
 *
 * The key pair is made once, on the server, and stays in the data folder (dkim.json). Only the public
 * half leaves it: it goes into the domain's DNS as a TXT record, printed in the log and in the admin.
 */
const crypto = require('crypto');
const dns = require('dns').promises;
const { site } = require('../config');
const store = require('./store');

const FILE = 'dkim.json';
const SELECTOR = 'site1';

function pair() {
  const kept = store.readJson(FILE, null);
  if (kept && kept.privateKey) return kept;
  const made = crypto.generateKeyPairSync('rsa', { modulusLength: 2048, publicKeyEncoding: { type: 'spki', format: 'der' }, privateKeyEncoding: { type: 'pkcs8', format: 'pem' } });
  // Two copies of the app may start together: the first one to write the file wins.
  store.claim(FILE, JSON.stringify({ selector: SELECTOR, publicKey: made.publicKey.toString('base64'), privateKey: made.privateKey, at: new Date().toISOString() }));
  return store.readJson(FILE, null);
}

const name = () => `${pair().selector}._domainkey`;
const record = () => `v=DKIM1; k=rsa; p=${pair().publicKey}`;
/** What Nodemailer needs to sign a message. */
const options = () => ({ domainName: site.domain, keySelector: pair().selector, privateKey: pair().privateKey });

const txt = async (host) => { try { return (await dns.resolveTxt(host)).map((parts) => parts.join('')); } catch { return []; } };
/** Looks the three records up, the way a mail server does. */
async function check() {
  const [own, top, policy] = await Promise.all([txt(`${name()}.${site.domain}`), txt(site.domain), txt(`_dmarc.${site.domain}`)]);
  return {
    dkim: own.some((line) => line.replace(/\s/g, '').includes(`p=${pair().publicKey}`)),
    spf: top.some((line) => /^v=spf1\b/i.test(line)),
    dmarc: policy.some((line) => /^v=DMARC1\b/i.test(line)),
  };
}

module.exports = { name, record, options, check };
