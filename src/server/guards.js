'use strict';
/** What every request passes through first: one address per page, HTTPS, and the security headers. */
const helmet = require('helmet');
const { site, settings } = require('../config');

const hostOf = (req) => String(req.headers.host || '').toLowerCase();

/** http and www both lead to https://vednity.in. */
function canonicalHost(req, res, next) {
  if (!settings.production) return next();
  const host = hostOf(req);
  const www = host === `www.${site.domain}`;
  const insecure = settings.forceHttps && req.headers['x-forwarded-proto'] === 'http' && (host === site.domain || www);
  if (insecure || www) return res.redirect(301, `${site.origin}${req.originalUrl}`);
  return next();
}

/** Any other address this app answers on (the hostingersite.com preview) stays out of Google. */
function hidePreview(req, res, next) {
  const host = hostOf(req).replace(/:\d+$/, '');
  if (settings.production && host !== site.domain && host !== `www.${site.domain}`) res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  next();
}

/** /services/ goes to /services. */
function noTrailingSlash(req, res, next) {
  const full = req.originalUrl.split('?')[0];
  if ((req.method === 'GET' || req.method === 'HEAD') && full.length > 1 && full.endsWith('/')) {
    // One slash at the start, however many were typed: two would name another website.
    return res.redirect(301, `/${full.replace(/^\/+|\/+$/g, '')}${req.originalUrl.slice(full.length)}`);
  }
  return next();
}

/** What the browser may load. Visit counting is switched on in the admin, so the list is made for the current choice. */
const headersFor = (ga4, metaPixel) => {
  const tracking = ga4 || metaPixel;
  return helmet({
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
  });
};
const made = new Map();
function headers(req, res, next) {
  const { ga4, metaPixel } = /^\/(admin|account)(\/|$)/.test(req.originalUrl.split('?')[0]) ? {} : settings.analytics;
  const key = `${Boolean(ga4)} ${Boolean(metaPixel)}`;
  if (!made.has(key)) made.set(key, headersFor(Boolean(ga4), Boolean(metaPixel)));
  return made.get(key)(req, res, next);
}
function permissions(req, res, next) {
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  next();
}

module.exports = [canonicalHost, hidePreview, noTrailingSlash, headers, permissions];
