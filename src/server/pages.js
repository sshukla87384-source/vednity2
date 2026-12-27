'use strict';
/** Serves the pages. Each one is rendered once, at start-up, and sent from memory. */
const express = require('express');
const site = require('../pages');

const memory = new Map();
const cached = (key, render) => {
  if (!memory.has(key)) memory.set(key, String(render()));
  return memory.get(key);
};
const send = (res, markup, status = 200) => res.status(status).set({
  'Content-Type': 'text/html; charset=utf-8',
  'Cache-Control': status === 200 ? 'public, max-age=0, must-revalidate' : 'no-store',
}).send(String(markup));

const router = express.Router();
for (const [path, render] of site.routes) router.get(path, (req, res) => send(res, cached(path, render)));
router.get('/thanks', (req, res) => send(res, cached('/thanks', site.thanks)));

// Addresses from the earlier sites.
const moved = {
  '/index.html': '/', '/privacy.html': '/privacy', '/terms.html': '/terms', '/404.html': '/',
  '/privacy-policy': '/privacy', '/terms-and-conditions': '/terms', '/refund-policy': '/refunds', '/cookie-policy': '/cookies',
  '/portfolio': '/work', '/start': '/contact',
};
router.get(Object.keys(moved), (req, res) => res.redirect(301, moved[req.path]));

/** Render everything now, so the first visitor is not the one who waits. */
function warm() {
  for (const [path, render] of site.routes) cached(path, render);
  cached('404', site.notFound);
  cached('500', site.serverError);
}

module.exports = {
  router,
  warm,
  send,
  notFound: (res) => send(res, cached('404', site.notFound), 404),
  serverError: (res, status) => send(res, cached('500', site.serverError), status),
};
