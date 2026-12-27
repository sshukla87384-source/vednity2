'use strict';
/** Every page on the site and the address it lives at. The server, the sitemap and the tests all read this list. */
const { html, lightSet } = require('../ui/parts');
const { shell } = require('../ui/layout');
const c = require('../content');
const home = require('./home');
const { index: servicesIndex, service } = require('./services');
const work = require('./work');
const check = require('./check');
const about = require('./about');
const { contact, thanks } = require('./contact');
const legal = require('./legal');

const simple = ({ title, text, code }) => shell({
  path: '/', title: `${title.replace(/\.$/, '')} | Vednity`, description: text, noindex: true,
  body: html`<section class="svc-head">${lightSet('lost', 'svc-head__set')}<div class="wrap svc-head__copy"><p class="crumb">${code}</p><h1 class="mega mega--page">${title}</h1><p class="lead">${text}</p>
  <div class="btnrow"><a class="btn btn--big" href="/">Go to the home page</a><a class="btn btn--big btn--line" href="/contact">Contact us</a></div></div></section>`,
});

const legalSlugs = c.legal.pages.map((page) => page.slug);

const routes = new Map([
  ['/', home],
  ['/services', servicesIndex],
  ...c.services.map((s) => [`/services/${s.slug}`, () => service(s.slug)]),
  ['/work', work],
  ['/check', check],
  ['/about', about],
  ['/contact', contact],
  ...legalSlugs.map((slug) => [`/${slug}`, () => legal(slug)]),
]);

module.exports = {
  routes,
  legalSlugs,
  contact,
  thanks,
  notFound: () => simple({ code: 'Error 404', title: 'We looked. It is not here.', text: 'The page may have moved, or the address may have a typing mistake in it.' }),
  serverError: () => simple({ code: 'Error 500', title: 'Something broke on our side.', text: 'It is not you. Try again in a minute, or message us on WhatsApp.' }),
};
