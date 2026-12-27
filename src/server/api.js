'use strict';
/** POST /api/check and /api/lead, and the same enquiry form for browsers without JavaScript. */
const express = require('express');
const { checkWebsite } = require('../features/check');
const leads = require('../features/leads');
const pages = require('../pages');
const { send } = require('./pages');
const { who } = require('./account');

/** Someone signed in gets the request in their account as well. */
const account = (req) => { const signed = who(req); return signed ? signed.person.id : ''; };

const TOO_MANY = 'You have sent several enquiries already. Message us on WhatsApp instead.';
const ip = (req) => req.ip || String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || (req.socket && req.socket.remoteAddress) || 'unknown';
const allowCheck = leads.rateLimiter({ windowMs: 10 * 60 * 1000, max: 12 });
const allowCheckGlobal = leads.rateLimiter({ windowMs: 60 * 1000, max: 40 });
const allowLead = leads.rateLimiter({ windowMs: 10 * 60 * 1000, max: 5 });

const api = express.Router();
api.use(express.json({ limit: '20kb' }));
api.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });

api.get('/form-token', (req, res) => res.json({ token: leads.issueToken() }));

let running = 0;
api.post('/check', async (req, res) => {
  if (!allowCheck(ip(req)) || !allowCheckGlobal('all')) return res.status(429).json({ ok: false, message: 'That is a lot of checks in a short time. Try again in a few minutes.' });
  if (running >= 6) return res.status(503).json({ ok: false, message: 'The checker is busy right now. Try again in a few seconds.' });
  running += 1;
  try {
    return res.json(await checkWebsite(req.body && req.body.url));
  } catch (err) {
    if (err && err.friendly) return res.status(422).json({ ok: false, code: err.code, message: err.message });
    console.error('[check]', err);
    return res.status(500).json({ ok: false, message: 'The check did not finish. Try again in a minute.' });
  } finally {
    running -= 1;
  }
});

api.post('/lead', async (req, res) => {
  if (!allowLead(ip(req))) return res.status(429).json({ ok: false, message: TOO_MANY });
  try {
    const result = await leads.submit(req.body || {}, { ip: ip(req), account: account(req) });
    if (!result.ok) return res.status(422).json({ ok: false, errors: result.errors, message: 'Check the boxes marked below and send again.' });
    return res.json(result);
  } catch (err) {
    console.error('[lead]', err);
    return res.status(500).json({ ok: false, message: 'We could not save that. Message us on WhatsApp instead.' });
  }
});
api.use((req, res) => res.status(404).json({ ok: false, message: 'Not found' }));

const form = express.Router();
form.post('/contact', express.urlencoded({ extended: false, limit: '20kb' }), async (req, res, next) => {
  try {
    if (!allowLead(ip(req))) return send(res, pages.contact({ errors: { form: TOO_MANY } }), 429);
    const result = await leads.submit(req.body || {}, { ip: ip(req), account: account(req) });
    if (!result.ok) return send(res, pages.contact({ errors: result.errors, values: req.body || {} }), 422);
    return res.redirect(303, '/thanks');
  } catch (err) {
    return next(err);
  }
});

module.exports = { api, form };
