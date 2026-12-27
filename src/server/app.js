'use strict';
/** Puts the site together: guards, files, pages, enquiries, the admin, client accounts, then errors. */
const express = require('express');
const compression = require('compression');
const guards = require('./guards');
const files = require('./files');
const pages = require('./pages');
const { api, form } = require('./api');
const admin = require('./admin');
const account = require('./account');
const media = require('./media');
const { site, settings } = require('../config');

const app = express();
app.disable('x-powered-by');
// On Hostinger a visitor comes through three addresses. With fewer, everybody would share one limit on tries.
app.set('trust proxy', Number(process.env.TRUST_PROXY) || (settings.production ? 3 : 1));
app.use(...guards);
app.use(compression());
app.use('/media', media);
app.use((req, res, next) => (req.path.startsWith('/assets/') ? next() : pages.fresh(req, res, next)));
app.use(files);
app.use(pages.router);
app.use('/api', api);
app.use(form);
app.use('/admin', admin);
// Clients of both websites sign in at vednity.com. Here only the links in emails already sent keep working.
const elsewhere = site.accounts !== site.origin;
app.use('/account', (req, res, next) => (!elsewhere || /^\/stop\/?$/.test(req.path) ? next() : req.method === 'GET' ? res.redirect(302, `${site.accounts}${req.originalUrl}`) : res.status(410).type('text/plain').send(`Sign in at ${site.accounts}/account`)), account.router);

app.use((req, res) => pages.notFound(res));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  const status = err.status || err.statusCode || 500;
  if (status === 404) return req.path.startsWith('/assets/') ? res.status(404).type('text/plain').send('Not found') : pages.notFound(res);
  if (status >= 500) console.error('[server]', err);
  if (req.path.startsWith('/api/')) return res.status(status).json({ ok: false, message: status === 413 ? 'That message is too long.' : 'Something went wrong.' });
  return pages.serverError(res, status >= 400 && status < 600 ? status : 500);
});

// An offer that was being sent when the host stopped the app carries on now.
if (process.env.NODE_ENV !== 'test') setTimeout(() => require('../features/offers').resume(), 4000).unref();

try { pages.warm(); } catch (err) { console.error('[server] a page failed to render at start-up:', err); }

module.exports = app;
