'use strict';
/**
 * The signature (DKIM) on emails that leave through the hosting server.
 *
 * The server sends for thousands of websites, so on its own nothing shows that a message is really from
 * us, and Gmail puts it in spam. We sign each message with a key that never leaves the data folder. Its
 * other half stands in the domain's DNS, where a mail program looks it up and sees the signature is ours.
 *
 *   dkim.json  { selector, publicKey, privateKey, at }, made once per domain
 */
const crypto = require('crypto');
const fs = require('fs');
const dns = require('dns').promises;
const path = require('path');
const { site, settings } = require('../config');
const store = require('./store');

const file = () => settings.keyFile || store.file('dkim.json');
const load = () => { try { const kept = JSON.parse(fs.readFileSync(file(), 'utf8')); return kept.privateKey && kept.selector ? kept : null; } catch { return null; } };
let made = null;

function pair() {
  if (made) return made;
  made = load();
  if (!made) {
    const fresh = crypto.generateKeyPairSync('rsa', { modulusLength: 2048, publicKeyEncoding: { type: 'spki', format: 'der' }, privateKeyEncoding: { type: 'pkcs8', format: 'pem' } });
    fs.mkdirSync(path.dirname(file()), { recursive: true, mode: 0o700 });
    // Two copies of the app may start together: the first one to write the file wins.
    try { fs.writeFileSync(file(), JSON.stringify({ selector: 'site1', publicKey: fresh.publicKey.toString('base64'), privateKey: fresh.privateKey, at: new Date().toISOString() }), { flag: 'wx', mode: 0o600 }); } catch (err) { if (err.code !== 'EEXIST') throw err; }
    made = load();
  }
  return made;
}

/** The DNS record that belongs to our key. */
const record = () => ({ name: `${pair().selector}._domainkey`, type: 'TXT', value: `v=DKIM1; k=rsa; p=${pair().publicKey}` });

const seen = { at: 0, found: false };
/** Is the record in DNS? A yes is remembered for six hours, a no for two minutes. */
async function published() {
  if (Date.now() - seen.at < (seen.found ? 6 * 3600 * 1000 : 120 * 1000)) return seen.found;
  let timer;
  try {
    const late = new Promise((resolve) => { timer = setTimeout(resolve, 4000, []); });
    const texts = await Promise.race([dns.resolveTxt(`${record().name}.${site.domain}`), late]);
    seen.found = texts.some((parts) => parts.join('').replace(/\s/g, '').includes(`p=${pair().publicKey}`));
  } catch { seen.found = false; } finally { clearTimeout(timer); }
  seen.at = Date.now();
  return seen.found;
}

/** What nodemailer needs to sign, or null while the record is missing: a signature nobody can check does harm. */
const signer = async () => (await published() ? { domainName: site.domain, keySelector: pair().selector, privateKey: pair().privateKey } : null);

module.exports = { record, published, signer };
