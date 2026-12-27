'use strict';
/** Static files, and the small files search engines, phones and browsers ask for. */
const fs = require('fs');
const path = require('path');
const express = require('express');
const { site } = require('../config');
const store = require('../features/store');
const { ASSETS } = require('./assets');
const { statics } = require('./statics');
const pages = require('../pages');

const router = express.Router();
const startedAt = new Date();
const DAY = 'public, max-age=86400';

router.use('/assets', statics);
router.get('/favicon.ico', (req, res) => res.set('Cache-Control', 'public, max-age=604800').sendFile(path.join(ASSETS, 'img', 'favicon.ico'), (err) => { if (err && !res.headersSent) res.status(404).end(); }));

const newest = (dir) => Math.max(...fs.readdirSync(dir, { withFileTypes: true }).map((e) => (e.isDirectory() ? newest(path.join(dir, e.name)) : fs.statSync(path.join(dir, e.name)).mtimeMs)));
const lastModified = (() => { try { return new Date(newest(path.join(__dirname, '..', 'content'))); } catch { return startedAt; } })();

router.get('/robots.txt', (req, res) => res.type('text/plain').set('Cache-Control', DAY)
  .send(`User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /thanks\n\nSitemap: ${site.origin}/sitemap.xml\n`));

router.get('/sitemap.xml', (req, res) => {
  const day = lastModified.toISOString().slice(0, 10);
  const urls = [...pages.routes.keys()].map((p) => `  <url><loc>${site.origin}${p}</loc><lastmod>${day}</lastmod></url>`).join('\n');
  res.type('application/xml').set('Cache-Control', DAY)
    .send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
});

router.get('/site.webmanifest', (req, res) => res.type('application/manifest+json').set('Cache-Control', 'public, max-age=3600').send(JSON.stringify({
  name: 'Vednity',
  short_name: 'Vednity',
  description: 'Marketing, video and web agency. India and worldwide.',
  start_url: '/',
  display: 'browser',
  background_color: '#ffffff',
  theme_color: '#ffffff',
  icons: [192, 512].map((size) => ({ src: `/assets/img/icon-${size}.png`, sizes: `${size}x${size}`, type: 'image/png' })),
})));

/** A contact card, so a visitor can keep the number in their phone. */
router.get('/vednity.vcf', (req, res) => {
  const card = [
    'BEGIN:VCARD', 'VERSION:3.0', `FN:${site.name}`, `ORG:${site.name}`, 'TITLE:Marketing, video and web agency',
    `TEL;TYPE=CELL,VOICE:${site.phoneLink}`, `EMAIL;TYPE=WORK:${site.email}`, `URL:${site.origin}`,
    `ADR;TYPE=WORK:;;;${site.city};${site.region};${site.postalCode};India`,
    `NOTE:${site.hours.replace(/,/g, '\\,')}`, 'END:VCARD', '',
  ].join('\r\n');
  res.type('text/vcard').set({ 'Content-Disposition': 'attachment; filename="Vednity.vcf"', 'Cache-Control': DAY }).send(card);
});

router.get('/.well-known/security.txt', (req, res) => {
  const expires = new Date(startedAt.getTime() + 300 * 24 * 3600 * 1000).toISOString();
  res.type('text/plain').set('Cache-Control', DAY)
    .send(`Contact: mailto:${site.email}\nExpires: ${expires}\nPreferred-Languages: en, hi\nCanonical: ${site.origin}/.well-known/security.txt\n`);
});

/** Is the app up, will enquiries outlive a deploy, and how does the hosting layer describe the connection? */
router.get(['/healthz', '/health'], (req, res) => res.set('Cache-Control', 'no-store').json({
  ok: true, storage: store.isDurable() ? 'kept' : 'temporary', uptime: Math.round(process.uptime()), node: process.version, forwardedProto: req.headers['x-forwarded-proto'] || null, secure: req.secure,
}));

module.exports = router;
