'use strict';
/** What the admin and the client accounts share: cookies, headers, form protection, and answers for the 3D sign-in page. */
const express = require('express');
const { settings } = require('../config');

const cookieBase = { httpOnly: true, secure: settings.production, sameSite: 'lax', path: '/' };
/** The __Host- prefix makes browsers refuse the cookie unless it is secure and belongs to this exact address. */
const names = (word) => { const start = settings.production ? '__Host-' : ''; return { session: `${start}${word}`, device: `${start}${word}-device`, code: `${start}${word}-code`, nonce: `${start}${word}-google` }; };
const cookies = (req) => Object.fromEntries(String(req.headers.cookie || '').split(';').map((part) => part.trim().split('=')).filter(([name]) => name).map(([name, ...rest]) => [name, rest.join('=')]));

const page = (res, markup, status = 200) => res.status(status).type('html').send(markup);
const go = (res, address) => res.redirect(303, address);
const guard = (work) => (req, res, next) => Promise.resolve().then(() => work(req, res, next)).catch(next);
const reader = express.urlencoded({ extended: false, limit: '40kb', parameterLimit: 80 });
/** Reads a form. One that was sent empty still counts as a form. */
const small = (req, res, next) => reader(req, res, (err) => { req.body = req.body || {}; next(err); });
const large = express.urlencoded({ extended: false, limit: '6mb', parameterLimit: 80 });

function headers(req, res, next) {
  // `no-transform` also keeps the page out of compression, which could otherwise leak the form key.
  res.set({ 'Cache-Control': 'no-store, no-transform', 'X-Robots-Tag': 'noindex, nofollow', 'Referrer-Policy': 'same-origin', 'X-Frame-Options': 'SAMEORIGIN', 'Cross-Origin-Resource-Policy': 'same-origin' });
  next();
}
/** A form may only be sent from this site. */
function sameSite(req, res, next) {
  if (req.method === 'GET' || req.method === 'HEAD') return next();
  const { origin, host } = req.headers;
  let from = '';
  try { from = new URL(origin).host; } catch { /* missing or "null" */ }
  if (req.method !== 'POST' || !from || from !== host) return res.status(403).type('text/plain').send('This form was sent from another place. Open the page and try again.');
  return next();
}
/** Each form carries a key tied to its session. Runs after the body is read. */
const signed = (req, res, next) => (req.body && req.body.csrf === req.session.csrf ? next() : res.status(403).type('text/plain').send('This page was open for too long. Go back, reload it and try again.'));

const wantsJson = (req) => req.headers.accept === 'application/json';
/** The 3D page asks for JSON and shows the answer in place; without JavaScript the same form gets a page. */
const yes = (req, res, next, hello) => (wantsJson(req) ? res.json({ ok: true, next, hello }) : go(res, next));
function no(req, res, result, markup) {
  const status = result.status || 422;
  if (!wantsJson(req)) return page(res, markup(), status);
  return res.status(status).json({ ok: false, again: result.again || 0, message: result.errors || result.field ? '' : result.message, errors: result.errors || (result.field ? { [result.field]: result.message } : {}), wait: result.wait || 0 });
}
function enter(res, cookie, result) {
  res.cookie(cookie.session, result.token, { ...cookieBase, ...(result.maxAge ? { maxAge: result.maxAge } : {}) });
  res.cookie(cookie.device, result.device, { ...cookieBase, maxAge: 390 * 24 * 3600 * 1000 });
}
const leave = (res, cookie) => res.clearCookie(cookie.session, cookieBase);
/** Short-lived cookies: the ticket that goes with an emailed code, and the question Google must answer. */
const lend = (res, name, value, minutes = 60) => res.cookie(name, value, { ...cookieBase, maxAge: minutes * 60000 });
const takeBack = (res, name) => res.clearCookie(name, cookieBase);
/** Where to go after signing in: only pages of the same section, never its own doors. */
const inside = (root, doors) => (address) => (new RegExp(`^/${root}(/[a-z0-9/-]*)?$`).test(String(address || '')) && !new RegExp(`^/${root}/(${doors.join('|')})`).test(address) ? address : `/${root}`);

function failed(name) {
  // eslint-disable-next-line no-unused-vars
  return (err, req, res, next) => {
    const status = err.status || err.statusCode || 500;
    if (status >= 500) console.error(`[${name}]`, err);
    const words = status === 413 ? 'That picture is too large. Go back and choose a smaller one.' : 'That did not work. Go back and try again.';
    return wantsJson(req) ? res.status(status).json({ ok: false, message: words }) : res.status(status).type('text/plain').send(words);
  };
}
module.exports = { names, cookies, page, go, guard, small, large, headers, sameSite, signed, wantsJson, yes, no, enter, leave, lend, takeBack, inside, failed };
