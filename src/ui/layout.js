'use strict';
/** The page shell: head, header, menu, footer. */
const { html, raw, icons, asset, site, c, WA, openNow } = require('./parts');
const { jsonLd } = require('./html');
const { settings } = require('../config');
const { version } = require('../server/assets');
const schema = require('./schema');

const NAV = [
  { href: '/work', label: 'Work' },
  { href: '/services', label: 'Services' },
  { href: '/about', label: 'About' },
  { href: '/check', label: 'Free website check' },
];

const current = (href, path) => raw(href === path || path.startsWith(`${href}/`) ? ` aria-current="${href === path ? 'page' : 'true'}"` : '');
const brand = () => html`<a class="brand" href="/" aria-label="Vednity home">${icons.mark}<span class="brand__name">Vednity</span></a>`;

const header = (path) => html`<header class="top">
  <div class="wrap top__row">
    ${brand()}
    <nav class="top__nav" aria-label="Main"><ul>${NAV.map((n) => html`<li><a href="${n.href}"${current(n.href, path)}>${n.label}</a></li>`)}</ul></nav>
    <a class="top__person" href="${site.accounts}?from=in">${icons.person}<span>Account</span></a>
    <a class="btn btn--small top__cta" href="/contact"${current('/contact', path)}>Start a project</a>
    <a class="top__menu" href="#site-map" role="button" data-menu-open>${icons.menu}<span>Menu</span></a>
  </div>
</header>`;

const menu = (path) => html`<dialog class="menu" data-menu aria-label="Menu">
  <div class="menu__top">${brand()}<button class="top__menu" type="button" data-menu-close>${icons.close}<span>Close</span></button></div>
  <nav class="menu__nav" aria-label="Menu">
    <ul class="menu__main">${[...NAV, { href: '/contact', label: 'Start a project' }, { href: `${site.accounts}?from=in`, label: 'Your account' }].map((n) => html`<li><a href="${n.href}"${current(n.href, path)}>${n.label}</a></li>`)}</ul>
    <div class="menu__groups">${c.groups.map((g) => html`<div class="menu__group menu__group--${g.id}"><p>${g.name}</p><ul>${g.slugs.map((slug) => html`<li><a href="/services/${slug}">${c.bySlug(slug).name}</a></li>`)}</ul></div>`)}</div>
  </nav>
</dialog>`;

const footer = () => html`<footer class="foot" id="site-map">
  <div class="wrap">
    <div class="foot__grid">
      ${c.groups.map((g) => html`<div class="foot__col foot__col--${g.id}"><h2>${g.name}</h2><ul>${g.slugs.map((slug) => html`<li><a href="/services/${slug}">${c.bySlug(slug).name}</a></li>`)}</ul></div>`)}
      <div class="foot__col"><h2>Vednity</h2><ul>
        <li><a href="/work">Work</a></li><li><a href="/services">Services</a></li><li><a href="/about">About</a></li><li><a href="/check">Free website check</a></li><li><a href="/contact">Contact</a></li><li><a href="${site.accounts}?from=in">Your account</a></li>
      </ul></div>
      <div class="foot__col foot__col--reach"><h2>Reach us</h2><ul>
        <li><a href="${WA.general}" rel="noopener">WhatsApp</a></li>
        <li><a href="tel:${site.phoneLink}">${site.phoneDisplay}</a></li>
        <li><a href="mailto:${site.email}">${site.email}</a></li>
        ${site.social.map((s) => html`<li><a href="${s.url}" rel="noopener">${s.label}</a></li>`)}
        <li>${site.hours}${openNow()}</li>
        <li>Office: ${site.city}, ${site.region} ${site.postalCode}</li>
      </ul></div>
    </div>
    <p class="foot__word" aria-hidden="true">Vednity</p>
    <div class="foot__end"><p>© ${new Date().getFullYear()} Vednity. Working across India and worldwide.</p>
      <ul>${c.legal.pages.map((p) => html`<li><a href="/${p.slug}">${p.nav}</a></li>`)}</ul></div>
  </div>
</footer>`;

/** Reachable with a thumb on phones, once the first screen has scrolled away. */
const thumbBar = (path) => (path === '/contact' || path === '/thanks' ? '' : html`<div class="thumb" data-thumb><a class="btn btn--line" href="${WA.general}" rel="noopener">${icons.whatsapp}WhatsApp</a><a class="btn" href="/contact">Start a project</a></div>`);

const consent = ({ ga4, metaPixel } = settings.analytics) => (ga4 || metaPixel ? html`<div class="consent" data-consent data-ga4="${ga4}" data-pixel="${metaPixel}" role="region" aria-label="Visit counting" hidden><p>May we count visits to improve this site? <a href="/cookies">Cookie policy</a></p><div class="btnrow"><button class="btn btn--small" type="button" data-consent-yes>Yes, count</button><button class="btn btn--small btn--line" type="button" data-consent-no>No</button></div></div>` : '');

function shell({ path, title, description, body, data = [], noindex = false, tone = '' }) {
  const url = `${site.origin}${path}`;
  const blocks = [schema.business(), ...(path === '/' ? [schema.website()] : []), ...data];
  return `<!doctype html>\n${html`<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title>
<meta name="description" content="${description}">
${noindex ? raw('<meta name="robots" content="noindex">') : html`<link rel="canonical" href="${url}">`}
<meta name="theme-color" content="#ffffff">
<meta name="color-scheme" content="light">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Vednity">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${site.origin}${asset('img/og.png')}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Vednity. Everything your customer sees, made by one team.">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${asset('img/favicon.svg')}" type="image/svg+xml">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="apple-touch-icon" href="${asset('img/apple-touch-icon.png')}">
<link rel="manifest" href="/site.webmanifest">
<link rel="preload" href="${asset('fonts/special-gothic.woff2')}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${asset('css/site.css')}">
<script type="module" src="${asset('js/main.js')}"></script>
${blocks.map((block) => html`<script type="application/ld+json">${jsonLd(block)}</script>`)}
</head>
<body${tone ? raw(` class="${tone}"`) : ''} data-v="${version}">
<a class="skip" href="#main">Skip to content</a>
${header(path)}
${menu(path)}
<main id="main">
${body}
</main>
${footer()}
${thumbBar(path)}
${consent()}
</body>
</html>`}`;
}

module.exports = { shell };
