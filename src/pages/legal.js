'use strict';
const { html, c, site } = require('../ui/parts');
const { shell } = require('../ui/layout');
const schema = require('../ui/schema');

const slugify = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

module.exports = function legal(slug) {
  const doc = c.legal.pages.find((page) => page.slug === slug);
  if (!doc) return null;
  const sections = [...doc.sections, { title: 'Contact', contact: true }];
  const body = html`
<section class="page-head"><div class="wrap"><h1 class="mega mega--page">${doc.heading}</h1><p class="lead">${doc.intro}</p><p class="fine">Last updated ${c.legal.updated}.</p></div></section>
<div class="law"><div class="wrap law__grid">
  <nav class="law__index" aria-label="On this page"><p class="label">On this page</p><ol>${sections.map((s) => html`<li><a href="#${slugify(s.title)}">${s.title}</a></li>`)}</ol></nav>
  <div class="law__body">${sections.map((s) => html`<section id="${slugify(s.title)}"><h2 class="big">${s.title}</h2>
    ${(s.body || []).map((p) => html`<p>${p}</p>`)}
    ${s.list ? html`<ul class="plain">${s.list.map((item) => html`<li>${item}</li>`)}</ul>` : ''}
    ${(s.after || []).map((p) => html`<p>${p}</p>`)}
    ${s.reset ? html`<p><button class="btn btn--small btn--line" type="button" data-consent-reset>Clear my choice</button> <span data-consent-reset-status role="status"></span></p>` : ''}
    ${s.contact ? html`<p>Vednity, ${site.city}, ${site.region} ${site.postalCode}, India.<br>Email <a href="mailto:${site.email}">${site.email}</a><br>Phone and WhatsApp <a href="tel:${site.phoneLink}">${site.phoneDisplay}</a>, ${site.hours}.</p>` : ''}
  </section>`)}</div>
</div></div>
<nav class="law-more" aria-label="Other policies"><div class="wrap"><h2 class="big">The other policies</h2><ul>${c.legal.pages.filter((p) => p.slug !== slug).map((p) => html`<li><a href="/${p.slug}">${p.nav}</a></li>`)}</ul></div></nav>`;
  return shell({
    path: `/${slug}`, title: doc.metaTitle, description: doc.metaDescription, body,
    data: [schema.trail([{ name: 'Home', path: '/' }, { name: doc.nav, path: `/${slug}` }])],
  });
};
