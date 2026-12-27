'use strict';
/**
 * "Continue with Google". Google's own button hands the page a signed note that says who the person is;
 * here the note is checked before anyone is let in: Google's signature, that it was made for this
 * website, that it is fresh, and that it answers the question this browser was given (the nonce).
 */
const crypto = require('crypto');
const { settings } = require('../config');
const cred = require('./credentials');

const KEYS = 'https://www.googleapis.com/oauth2/v3/certs';
let known = { keys: [], until: 0 };

/** Google's public keys, kept as long as Google says they are good for. */
async function keysFrom(address = KEYS) {
  const res = await fetch(address, { signal: AbortSignal.timeout(6000) });
  if (!res.ok) throw new Error(`Google's keys: ${res.status}`);
  const life = Number((/max-age=(\d+)/.exec(res.headers.get('cache-control') || '') || [])[1]) || 3600;
  known = { keys: (await res.json()).keys || [], until: Date.now() + Math.min(life, 86400) * 1000 };
}
async function keyFor(kid) {
  const find = () => known.keys.find((key) => key.kid === kid);
  if (!find() || Date.now() > known.until) await keysFrom(module.exports.address);
  return find();
}

const part = (text) => JSON.parse(Buffer.from(text, 'base64url').toString('utf8'));

/** @returns {Promise<null | {sub: string, email: string, name: string, sure: boolean}>} `sure`: Google itself runs this mailbox, so the address needs no code. */
async function read(credential, nonce) {
  const { clientId } = settings.google;
  const text = String(credential || '');
  const [head, body, signature] = text.split('.');
  if (!clientId || !nonce || !signature || text.length > 6000) return null;
  let header; let note;
  try { header = part(head); note = part(body); } catch { return null; }
  if (header.alg !== 'RS256') return null;
  const key = await keyFor(header.kid);
  if (!key) return null;
  const right = crypto.verify('RSA-SHA256', Buffer.from(`${head}.${body}`), crypto.createPublicKey({ key, format: 'jwk' }), Buffer.from(signature, 'base64url'));
  const now = Date.now() / 1000;
  if (!right || note.aud !== clientId || !['accounts.google.com', 'https://accounts.google.com'].includes(note.iss)) return null;
  if (!(note.exp > now - 30) || !(note.iat < now + 300) || !note.nonce || !cred.same(note.nonce, nonce)) return null;
  const email = String(note.email || '').toLowerCase();
  if (!note.sub || !email || note.email_verified !== true) return null;
  return { sub: String(note.sub), email, name: String(note.name || email.split('@')[0]).slice(0, 80), sure: /@(gmail|googlemail)\.com$/.test(email) || Boolean(note.hd) };
}

module.exports = { read, on: () => Boolean(settings.google.clientId), address: KEYS };
