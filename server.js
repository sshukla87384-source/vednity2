'use strict';
/**
 * Vednity website server.
 *
 *   GET  /, /services, /services/:slug, /check, /about, /contact, /privacy, /terms
 *   POST /api/check   { url }   -> website check result
 *   POST /api/lead    { ... }   -> enquiry (also POST /contact for browsers without JavaScript)
 *   GET  /healthz               -> uptime probe
 *
 * Pages are rendered once at start-up and served from memory.
 */
const fs = require('fs');
const path = require('path');
const express = require('express');
const helmet = require('helmet');
const compression = require('compression');

const { site, settings } = require('./src/config');
const pages = require('./src/pages');
const { assetVersion } = require('./src/layout');
const { checkWebsite } = require('./src/check');
const leads = require('./src/leads');

const PUBLIC_DIR = path.join(__dirname, 'public');
const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1);

/* ---------- Canonical host and HTTPS ---------- */
app.use((req, res, next) => {
  if (!settings.production) return next();
  const host = String(req.headers.host || '').toLowerCase();
  const www = host === `www.${site.domain}`;
  const insecure = settings.forceHttps && req.headers['x-forwarded-proto'] === 'http' && (host === site.domain || www);
  if (insecure || www) return res.redirect(301, `${site.origin}${req.originalUrl}`);
  return next();
});

// Any other address this app answers on (a temporary Hostinger link, for example) stays out of Google.
app.use((req, res, next) => {
  const host = String(req.headers.host || '').toLowerCase().replace(/:\d+$/, '');
  if (settings.production && host !== site.domain && host !== `www.${site.domain}`) res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  next();
});

// One address per page: /services/ goes to /services.
app.use((req, res, next) => {
  if ((req.method === 'GET' || req.method === 'HEAD') && req.path.length > 1 && req.path.endsWith('/')) {
    const query = req.originalUrl.slice(req.path.length);
    return res.redirect(301, req.path.replace(/\/+$/, '') + query);
  }
  return next();
});

/* ---------- Security headers ---------- */
const { ga4, metaPixel } = settings.analytics;
const tracking = Boolean(ga4 || metaPixel);
app.use(helmet({
  contentSecurityPolicy: {
    useDefaults: false,
    directives: {
      defaultSrc: ["'self'"],
      baseUri: ["'self'"],
      objectSrc: ["'none'"],
      frameAncestors: ["'self'"],
      formAction: ["'self'"],
      scriptSrc: ["'self'", ...(ga4 ? ['https://www.googletagmanager.com'] : []), ...(metaPixel ? ['https://connect.facebook.net'] : [])],
      scriptSrcAttr: ["'none'"],
      styleSrc: ["'self'"],
      fontSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', ...(tracking ? ['https://www.google-analytics.com', 'https://www.googletagmanager.com', 'https://www.facebook.com'] : [])],
      connectSrc: ["'self'", ...(tracking ? ['https://*.google-analytics.com', 'https://*.analytics.google.com', 'https://www.googletagmanager.com', 'https://www.facebook.com'] : [])],
      ...(settings.production ? { upgradeInsecureRequests: [] } : {}),
    },
  },
  strictTransportSecurity: settings.production ? { maxAge: 15552000, includeSubDomains: false } : false,
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  // Link previews and other sites may show our share image and icons.
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));
app.use((req, res, next) => {
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  next();
});

app.use(compression());

/* ---------- Static files ---------- */
// CSS, JS and fonts are requested with a content hash (?v=...), so they can be cached for a year.
// The stylesheet is served from memory with the same hash stamped onto its font addresses.
const stylesheet = fs.readFileSync(path.join(PUBLIC_DIR, 'assets', 'css', 'site.css'), 'utf8')
  .replace(/url\("\.\.\/fonts\/([a-z0-9-]+\.woff2)"\)/g, `url("../fonts/$1?v=${assetVersion}")`);
app.get('/assets/css/site.css', (req, res) => {
  res.type('text/css').set('Cache-Control', 'public, max-age=31536000, immutable').send(stylesheet);
});
app.use('/assets', express.static(path.join(PUBLIC_DIR, 'assets'), {
  index: false,
  fallthrough: false,
  setHeaders(res, filePath) {
    const versioned = /\.(css|js|woff2)$/.test(filePath);
    res.setHeader('Cache-Control', versioned ? 'public, max-age=31536000, immutable' : 'public, max-age=604800');
  },
}));

app.get('/favicon.ico', (req, res) => {
  res.set('Cache-Control', 'public, max-age=604800');
  res.sendFile(path.join(PUBLIC_DIR, 'assets', 'img', 'favicon.ico'), (err) => { if (err && !res.headersSent) res.status(404).end(); });
});

/* ---------- Pages ---------- */
const startedAt = new Date();
const lastModified = (() => {
  try {
    const files = ['content.js', 'pages.js', 'layout.js'].map((f) => fs.statSync(path.join(__dirname, 'src', f)).mtime);
    return new Date(Math.max(...files));
  } catch { return startedAt; }
})();

const rendered = new Map();
function page(key, render) {
  if (!rendered.has(key)) rendered.set(key, render());
  return rendered.get(key);
}
function sendPage(res, markup, status = 200) {
  res.status(status).set({
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': status === 200 ? 'public, max-age=0, must-revalidate' : 'no-store',
  }).send(markup);
}

app.get('/', (req, res) => sendPage(res, page('/', pages.home)));
app.get('/services', (req, res) => sendPage(res, page('/services', pages.servicesIndex)));
app.get('/services/:slug', (req, res, next) => {
  const key = `/services/${req.params.slug}`;
  if (!pages.sitemapPaths().includes(key)) return next();
  return sendPage(res, page(key, () => pages.servicePage(req.params.slug)));
});
app.get('/check', (req, res) => sendPage(res, page('/check', pages.check)));
app.get('/about', (req, res) => sendPage(res, page('/about', pages.about)));
app.get('/contact', (req, res) => sendPage(res, page('/contact', pages.contact)));
app.get('/thanks', (req, res) => sendPage(res, page('/thanks', pages.thanks)));
for (const slug of pages.legalSlugs()) {
  app.get(`/${slug}`, (req, res) => sendPage(res, page(`/${slug}`, () => pages.legalPage(slug))));
}

// Addresses from the previous site.
const moved = {
  '/index.html': '/', '/privacy.html': '/privacy', '/terms.html': '/terms', '/404.html': '/',
  '/privacy-policy': '/privacy', '/terms-and-conditions': '/terms', '/refund-policy': '/refunds', '/cookie-policy': '/cookies',
};
app.get(Object.keys(moved), (req, res) => res.redirect(301, moved[req.path]));

app.get('/robots.txt', (req, res) => {
  res.type('text/plain').set('Cache-Control', 'public, max-age=86400')
    .send(`User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /thanks\n\nSitemap: ${site.origin}/sitemap.xml\n`);
});

app.get('/sitemap.xml', (req, res) => {
  const day = lastModified.toISOString().slice(0, 10);
  const urls = pages.sitemapPaths().map((p) => `  <url><loc>${site.origin}${p}</loc><lastmod>${day}</lastmod></url>`).join('\n');
  res.type('application/xml').set('Cache-Control', 'public, max-age=86400')
    .send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
});

app.get('/site.webmanifest', (req, res) => {
  res.type('application/manifest+json').set('Cache-Control', 'public, max-age=86400').send(JSON.stringify({
    name: 'Vednity',
    short_name: 'Vednity',
    description: 'Digital marketing agency. India and worldwide.',
    start_url: '/',
    display: 'browser',
    background_color: '#ffffff',
    theme_color: '#1524a3',
    icons: [
      { src: '/assets/img/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/assets/img/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  }));
});

// Also reports how the hosting layer describes the connection, which is what the HTTPS redirect relies on.
// A contact card, so a visitor can keep the number in their phone.
app.get('/vednity.vcf', (req, res) => {
  const card = [
    'BEGIN:VCARD', 'VERSION:3.0', `FN:${site.name}`, `ORG:${site.name}`, 'TITLE:Digital marketing agency',
    `TEL;TYPE=CELL,VOICE:${site.phoneLink}`, `EMAIL;TYPE=WORK:${site.email}`, `URL:${site.origin}`,
    `ADR;TYPE=WORK:;;;${site.city};${site.region};${site.postalCode};India`,
    `NOTE:${site.hours.replace(/,/g, '\\,')}`, 'END:VCARD', '',
  ].join('\r\n');
  res.type('text/vcard').set({ 'Content-Disposition': 'attachment; filename="Vednity.vcf"', 'Cache-Control': 'public, max-age=86400' }).send(card);
});

app.get('/.well-known/security.txt', (req, res) => {
  const expires = new Date(startedAt.getTime() + 300 * 24 * 3600 * 1000).toISOString();
  res.type('text/plain').set('Cache-Control', 'public, max-age=86400')
    .send(`Contact: mailto:${site.email}\nExpires: ${expires}\nPreferred-Languages: en, hi\nCanonical: ${site.origin}/.well-known/security.txt\n`);
});

const health = (req, res) => res.set('Cache-Control', 'no-store').json({
  ok: true,
  uptime: Math.round(process.uptime()),
  node: process.version,
  forwardedProto: req.headers['x-forwarded-proto'] || null,
  secure: req.secure,
});
app.get('/healthz', health);
app.get('/health', health);

/* ---------- API ---------- */
const clientIp = (req) => req.ip || String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || (req.socket && req.socket.remoteAddress) || 'unknown';
const allowCheck = leads.rateLimiter({ windowMs: 10 * 60 * 1000, max: 8 });
const allowCheckGlobal = leads.rateLimiter({ windowMs: 60 * 1000, max: 40 });
const allowLead = leads.rateLimiter({ windowMs: 10 * 60 * 1000, max: 5 });

const api = express.Router();
api.use(express.json({ limit: '20kb' }));
api.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });

api.get('/form-token', (req, res) => res.json({ token: leads.issueToken() }));

let checksRunning = 0;
api.post('/check', async (req, res) => {
  if (!allowCheck(clientIp(req)) || !allowCheckGlobal('all')) {
    return res.status(429).json({ ok: false, message: 'That is a lot of checks in a short time. Try again in a few minutes.' });
  }
  if (checksRunning >= 6) {
    return res.status(503).json({ ok: false, message: 'The checker is busy right now. Try again in a few seconds.' });
  }
  checksRunning += 1;
  try {
    const result = await checkWebsite(req.body && req.body.url);
    return res.json(result);
  } catch (err) {
    if (err && err.friendly) return res.status(422).json({ ok: false, code: err.code, message: err.message });
    console.error('[check]', err);
    return res.status(500).json({ ok: false, message: 'The check did not finish. Try again in a minute.' });
  } finally {
    checksRunning -= 1;
  }
});

api.post('/lead', async (req, res) => {
  if (!allowLead(clientIp(req))) {
    return res.status(429).json({ ok: false, message: 'You have sent several enquiries already. Message us on WhatsApp instead.' });
  }
  try {
    const result = await leads.submit(req.body || {}, { ip: clientIp(req) });
    if (!result.ok) return res.status(422).json({ ok: false, errors: result.errors, message: 'Check the highlighted boxes and send again.' });
    return res.json(result);
  } catch (err) {
    console.error('[lead]', err);
    return res.status(500).json({ ok: false, message: 'We could not save that. Message us on WhatsApp instead.' });
  }
});

api.use((req, res) => res.status(404).json({ ok: false, message: 'Not found' }));
app.use('/api', api);

// The enquiry form still works with JavaScript switched off.
app.post('/contact', express.urlencoded({ extended: false, limit: '20kb' }), async (req, res, next) => {
  try {
    if (!allowLead(clientIp(req))) return sendPage(res, pages.contact({ errors: { form: 'You have sent several enquiries already. Message us on WhatsApp instead.' } }), 429);
    const result = await leads.submit(req.body || {}, { ip: clientIp(req) });
    if (!result.ok) return sendPage(res, pages.contact({ errors: result.errors, values: req.body || {} }), 422);
    return res.redirect(303, '/thanks');
  } catch (err) {
    return next(err);
  }
});

/* ---------- Not found and errors ---------- */
app.use((req, res) => sendPage(res, page('404', pages.notFound), 404));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  const status = err.status || err.statusCode || 500;
  if (status === 404) {
    if (req.path.startsWith('/assets/')) return res.status(404).type('text/plain').send('Not found');
    return sendPage(res, page('404', pages.notFound), 404);
  }
  if (status >= 500) console.error('[server]', err);
  if (req.path.startsWith('/api/')) return res.status(status).json({ ok: false, message: status === 413 ? 'That message is too long.' : 'Something went wrong.' });
  return sendPage(res, page('500', pages.serverError), status >= 400 && status < 600 ? status : 500);
});

/* ---------- Start ---------- */
// Render every page now so the first visitor is not the one who waits.
try {
  pages.sitemapPaths().forEach((p) => {
    if (p.startsWith('/services/')) page(p, () => pages.servicePage(p.split('/')[2]));
  });
  [['/', pages.home], ['/services', pages.servicesIndex], ['/check', pages.check], ['/about', pages.about], ['/contact', pages.contact], ['404', pages.notFound]]
    .forEach(([key, render]) => page(key, render));
  pages.legalSlugs().forEach((slug) => page(`/${slug}`, () => pages.legalPage(slug)));
} catch (err) {
  console.error('[server] a page failed to render at start-up:', err);
}

// Tests start their own listener; everywhere else the app listens straight away.
// (No `require.main` guard: Hostinger loads this file through its own launcher.)
if (process.env.NODE_ENV !== 'test') {
  const server = app.listen(settings.port, () => {
    console.log(`Vednity site ready on port ${settings.port} (${settings.production ? 'production' : 'development'})`);
  });
  server.keepAliveTimeout = 65000;
  server.headersTimeout = 66000;
  for (const signal of ['SIGTERM', 'SIGINT']) {
    process.on(signal, () => {
      server.close(() => process.exit(0));
      setTimeout(() => process.exit(0), 5000).unref();
    });
  }
}
process.on('unhandledRejection', (err) => console.error('[unhandledRejection]', err));

module.exports = app;
