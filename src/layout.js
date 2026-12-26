'use strict';
/**
 * Page shell: <head>, masthead, footer and the small SVG marks used everywhere.
 */
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { html, raw, jsonLd } = require('./html');
const { site, settings, whatsappLink } = require('./config');
const { services, hindi, legal } = require('./content');

const PUBLIC_DIR = path.join(__dirname, '..', 'public');

/** Short content hash so browsers can cache CSS and JS for a year. */
function fingerprint(...files) {
  const hash = crypto.createHash('sha256');
  for (const file of files) {
    try { hash.update(fs.readFileSync(path.join(PUBLIC_DIR, file))); } catch { hash.update(file); }
  }
  return hash.digest('hex').slice(0, 10);
}
// Every file under /assets goes into the version stamp, so a changed font, picture or film gets a new address.
const assetFiles = (() => {
  const found = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(path.join(PUBLIC_DIR, dir), { withFileTypes: true })) {
      if (entry.isDirectory()) walk(`${dir}/${entry.name}`); else found.push(`${dir}/${entry.name}`);
    }
  };
  try { walk('assets'); } catch { /* the stamp falls back to file names */ }
  return found.sort();
})();
const assetVersion = fingerprint(...assetFiles);
const asset = (file) => `/assets/${file}?v=${assetVersion}`;

/* ---------- Marks ---------- */

const icons = {
  logo: raw('<svg class="brand__mark" viewBox="0 0 32 32" width="32" height="32" aria-hidden="true"><rect width="32" height="32" fill="currentColor"/><path d="M7.5 15.5l6 8.5L25 7.5" fill="none" stroke="#fff" stroke-width="4.2"/></svg>'),
  pass: raw('<svg class="mark mark--pass" viewBox="0 0 24 24" width="24" height="24" role="img" aria-label="Passed"><path d="M3.5 13.2c2 1.6 3.6 3.6 4.9 6C11 13 15.2 8 20.8 3.6" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'),
  fail: raw('<svg class="mark mark--fail" viewBox="0 0 24 24" width="24" height="24" role="img" aria-label="Failed"><path d="M4.5 4.2c4.6 4.7 9.4 9.8 15 15.5M19.8 3.8C14.6 8.7 9.7 13.9 4.2 20" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/></svg>'),
  warn: raw('<svg class="mark mark--warn" viewBox="0 0 24 24" width="24" height="24" role="img" aria-label="Needs attention"><path d="M3 13.5c2.2-3.4 4.3-3.4 6 0s3.8 3.4 6 0 3.8-3.4 6 0" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/></svg>'),
  seal: raw('<svg class="seal" viewBox="0 0 200 200" width="200" height="200" aria-hidden="true"><defs><path id="seal-top" d="M27 100A73 73 0 0 1 173 100"/><path id="seal-foot" d="M15 100A85 85 0 0 0 185 100"/></defs><circle cx="100" cy="100" r="97" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="100" cy="100" r="91" fill="none" stroke="currentColor" stroke-width="1.2"/><circle cx="100" cy="100" r="66" fill="none" stroke="currentColor" stroke-width="1.2"/><text class="seal__text"><textPath href="#seal-top" startOffset="50%" text-anchor="middle" textLength="192" lengthAdjust="spacing">EVERY RUPEE WRITTEN DOWN</textPath></text><text class="seal__text"><textPath href="#seal-foot" startOffset="50%" text-anchor="middle" textLength="120" lengthAdjust="spacing">VEDNITY, INDIA</textPath></text><path d="M21 96.500l4 4-4 4-4-4zM179 96.500l4 4-4 4-4-4z" fill="currentColor"/><path d="M70 99l21 30 41-59" fill="none" stroke="currentColor" stroke-width="13"/></svg>'),
  cross: raw('<svg class="wont__mark" viewBox="0 0 48 48" width="48" height="48" aria-hidden="true"><path d="M8 7.5c10.5 9.8 20.4 20.2 32.5 33M41.5 6.5C30 17 19.5 28 7 42" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"/></svg>'),
  whatsapp: raw('<svg class="icon" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path fill="currentColor" d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>'),
};

/** Shown only once the script has worked out whether a call would be answered right now. */
const DAY_INDEX = { Sunday: 0, Monday: 1, Tuesday: 2, Wednesday: 3, Thursday: 4, Friday: 5, Saturday: 6 };
const openNow = () => html`<span class="hours" data-hours data-days="${site.openDays.map((day) => DAY_INDEX[day]).join(',')}" data-opens="${site.opens}" data-closes="${site.closes}" hidden></span>`;

/* ---------- Structured data ---------- */

const businessData = () => ({
  '@context': 'https://schema.org',
  '@type': 'ProfessionalService',
  '@id': `${site.origin}/#business`,
  name: site.name,
  url: `${site.origin}/`,
  description: 'Digital marketing agency working with businesses across India and abroad: SEO, Google and Meta ads, social media, video production, YouTube growth, websites, web apps and branding, reported in a monthly statement.',
  image: `${site.origin}/assets/img/og.png`,
  logo: `${site.origin}/assets/img/icon-512.png`,
  telephone: site.phoneLink,
  email: site.email,
  address: {
    '@type': 'PostalAddress',
    addressLocality: site.city,
    addressRegion: site.region,
    postalCode: site.postalCode,
    addressCountry: 'IN',
  },
  areaServed: [{ '@type': 'Country', name: 'India' }, 'Worldwide'],
  openingHoursSpecification: [{
    '@type': 'OpeningHoursSpecification',
    dayOfWeek: site.openDays,
    opens: site.opens,
    closes: site.closes,
  }],
  founder: { '@type': 'Person', name: site.founder },
  knowsLanguage: ['en', 'hi'],
  ...(site.social.length ? { sameAs: site.social.map((s) => s.url) } : {}),
});

const websiteData = () => ({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: site.name,
  alternateName: 'Vednity digital marketing',
  url: `${site.origin}/`,
  inLanguage: 'en-IN',
});

const faqData = (items) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: items.map((item) => ({
    '@type': 'Question',
    name: item.q,
    acceptedAnswer: { '@type': 'Answer', text: item.a },
  })),
});

const breadcrumbData = (trail) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: trail.map((crumb, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: crumb.name,
    item: `${site.origin}${crumb.path}`,
  })),
});

/* ---------- Shell ---------- */

const NAV = [
  { href: '/services', label: 'Services' },
  { href: '/check', label: 'Free check' },
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Contact' },
];

const isCurrent = (href, current) => current === href || (href !== '/' && current.startsWith(`${href}/`));

function masthead(current) {
  return html`
<header class="masthead">
  <div class="wrap masthead__row">
    <a class="brand" href="/" aria-label="Vednity home">${icons.logo}<span class="brand__name">Vednity</span></a>
    <nav class="nav" aria-label="Main">
      <ul class="nav__list">
        ${NAV.map((item) => html`<li><a class="nav__link" href="${item.href}"${isCurrent(item.href, current) ? raw(' aria-current="page"') : ''}>${item.label}</a></li>`)}
      </ul>
    </nav>
    <a class="btn btn--yellow masthead__cta" href="${whatsappLink('Hi Vednity, I would like to talk about my marketing.')}" rel="noopener">${icons.whatsapp}<span>WhatsApp us</span></a>
  </div>
</header>`;
}

function colophon() {
  return html`
<footer class="colophon">
  <div class="wrap">
    <div class="colophon__top">
      <p class="colophon__name">Vednity</p>
      <p class="hindi colophon__hindi" lang="hi">${hindi.footer}</p>
    </div>
    <div class="colophon__cols">
      <div>
        <h2 class="colophon__head">Services</h2>
        <ul class="colophon__list">
          ${services.map((s) => html`<li><a href="/services/${s.slug}">${s.name}</a></li>`)}
        </ul>
      </div>
      <div>
        <h2 class="colophon__head">Vednity</h2>
        <ul class="colophon__list">
          <li><a href="/check">Free website check</a></li>
          <li><a href="/about">About</a></li>
          <li><a href="/contact">Contact</a></li>
        </ul>
      </div>
      <div>
        <h2 class="colophon__head">Legal</h2>
        <ul class="colophon__list">
          ${legal.pages.map((page) => html`<li><a href="/${page.slug}">${page.nav}</a></li>`)}
        </ul>
      </div>
      <div>
        <h2 class="colophon__head">Reach us</h2>
        <ul class="colophon__list">
          <li><a href="tel:${site.phoneLink}">${site.phoneDisplay}</a></li>
          <li><a href="${whatsappLink('Hi Vednity, I would like to talk about my marketing.')}" rel="noopener">WhatsApp</a></li>
          <li><a href="mailto:${site.email}">${site.email}</a></li>
          <li>${site.city}, ${site.region} ${site.postalCode}</li>
          <li>${site.hours}${openNow()}</li>
          ${site.social.map((s) => html`<li><a href="${s.url}" rel="noopener">${s.label}</a></li>`)}
        </ul>
      </div>
    </div>
    <p class="colophon__small">© ${new Date().getFullYear()} Vednity. Figures marked as examples on this site are illustrations, not client results.</p>
  </div>
</footer>`;
}

function consentBar() {
  const { ga4, metaPixel } = settings.analytics;
  if (!ga4 && !metaPixel) return '';
  return html`
<div class="consent" data-consent hidden>
  <p>We would like to count visits to this site so we can improve it. No ads follow you around unless you agree.</p>
  <div class="consent__actions">
    <button class="btn btn--ink btn--small" type="button" data-consent-accept>Allow counting</button>
    <button class="btn btn--plain btn--small" type="button" data-consent-decline>No thanks</button>
  </div>
</div>`;
}

/**
 * @param {object} page
 * @param {string} page.path        canonical path, for example "/services/seo"
 * @param {string} page.title       <title>
 * @param {string} page.description meta description
 * @param {object} page.body        html`` result
 * @param {object[]} [page.data]    extra JSON-LD blocks
 * @param {boolean} [page.noindex]
 */
function shell({ path: pagePath, title, description, body, data = [], noindex = false }) {
  const canonical = `${site.origin}${pagePath === '/' ? '/' : pagePath}`;
  const { ga4, metaPixel } = settings.analytics;
  const blocks = [businessData(), ...(pagePath === '/' ? [websiteData()] : []), ...data];
  return `<!doctype html>\n${html`<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${description}">
${noindex ? raw('<meta name="robots" content="noindex">') : html`<link rel="canonical" href="${canonical}">`}
<meta name="theme-color" content="#1524a3">
<meta name="color-scheme" content="light">
<meta name="format-detection" content="telephone=no">
<link rel="preload" href="${asset('fonts/anek-latin.woff2')}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${asset('css/site.css')}">
<link rel="icon" href="/assets/img/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Vednity">
<meta property="og:locale" content="en_IN">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${site.origin}/assets/img/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Vednity. Every marketing rupee, written down.">
<meta name="twitter:card" content="summary_large_image">
${ga4 ? html`<meta name="vednity:ga4" content="${ga4}">` : ''}
${metaPixel ? html`<meta name="vednity:pixel" content="${metaPixel}">` : ''}
${blocks.map((block) => html`<script type="application/ld+json">${jsonLd(block)}</script>`)}
<script src="${asset('js/site.js')}" defer></script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
${masthead(pagePath)}
<main id="main">
${body}
</main>
${colophon()}
<a class="wa-float" href="${whatsappLink('Hi Vednity, I would like to talk about my marketing.')}" rel="noopener" aria-label="Chat with Vednity on WhatsApp">${icons.whatsapp}</a>
${consentBar()}
</body>
</html>`}\n`;
}

module.exports = { shell, icons, asset, assetVersion, faqData, breadcrumbData, openNow };
