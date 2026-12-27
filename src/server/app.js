'use strict';
/** Puts the site together: guards, files, pages, enquiries, then errors. */
const express = require('express');
const compression = require('compression');
const guards = require('./guards');
const files = require('./files');
const pages = require('./pages');
const { api, form } = require('./api');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(...guards);
app.use(compression());
app.use(files);
app.use(pages.router);
app.use('/api', api);
app.use(form);

app.use((req, res) => pages.notFound(res));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  const status = err.status || err.statusCode || 500;
  if (status === 404) return req.path.startsWith('/assets/') ? res.status(404).type('text/plain').send('Not found') : pages.notFound(res);
  if (status >= 500) console.error('[server]', err);
  if (req.path.startsWith('/api/')) return res.status(status).json({ ok: false, message: status === 413 ? 'That message is too long.' : 'Something went wrong.' });
  return pages.serverError(res, status >= 400 && status < 600 ? status : 500);
});

try { pages.warm(); } catch (err) { console.error('[server] a page failed to render at start-up:', err); }

module.exports = app;
