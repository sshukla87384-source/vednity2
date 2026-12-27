'use strict';
/**
 * Clients of both websites sign in at vednity.com. Here /account only leads there, and keeps the link
 * that stops offer emails.
 */
const express = require('express');
const { site } = require('../config');
const people = require('../features/people');
const { html, door } = require('../ui/door');
const { page, small, headers } = require('./private');

const deep = (href, label) => html`<a class="btn btn--big btn--deep" href="${href}">${label}</a>`;
const stop = ({ done = false, id, key, bad = false }) => door({ label: 'Vednity', home: '/', title: 'Offer emails', heading: bad ? 'This link is not right' : done ? 'No more offers' : 'Stop offer emails?', body: bad
  ? html`<p>Open the link in the newest email again, or change it in your account.</p>${deep(`${site.accounts}/details?from=in`, 'Open my account')}`
  : done ? html`<p>We will not email you offers. Answers to your own requests still come. You can switch offers on again in your account.</p>${deep('/', 'Go to the website')}`
    : html`<p>Answers to your own requests still come.</p><form class="stack" method="post" action="/account/stop?p=${id}&amp;k=${key}"><button class="btn btn--big btn--deep" type="submit">Stop them</button></form>` });

const router = express.Router();
router.use(headers);
router.get('/stop', (req, res) => page(res, stop({ id: req.query.p, key: req.query.k, bad: !people.mayStop(req.query.p, req.query.k) })));
/* Mail programs press this button for people, without coming from our site, so the signed link is the proof. */
router.post('/stop', small, (req, res) => {
  const { p: id, k: key } = req.query;
  if (!people.mayStop(id, key)) return page(res, stop({ bad: true }), 400);
  people.stopOffers(id);
  return page(res, stop({ done: true }));
});

/** Old links keep working: a request here is the same request there, with "in-" in front of its number. */
router.use((req, res) => {
  const [, id] = /^\/requests\/([a-f0-9]{10})\/?$/.exec(req.path) || [];
  const known = { '/join': '/join', '/forgot': '/forgot', '/details': '/details', '/new': '/new' }[req.path.replace(/\/$/, '')] || '';
  res.redirect(req.method === 'GET' ? 302 : 303, `${site.accounts}${id ? `/requests/in-${id}` : known}?from=in`);
});

module.exports = { router };
