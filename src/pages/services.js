'use strict';
const { html, c, lightSet, faqList, card, closing, icons } = require('../ui/parts');
const samples = require('../ui/samples');
const { shell } = require('../ui/layout');
const schema = require('../ui/schema');

function index() {
  const body = html`
<section class="page-head"><div class="wrap">
  <h1 class="mega mega--page">What we do.</h1>
  <p class="lead">Take one service or all nine. They are planned together, so your ad, your film and your website never argue with each other.</p>
</div></section>
<div class="jobs jobs--index">
  ${c.groups.map((g) => html`<article class="job job--${g.id}" id="${g.id}"><div class="wrap job__grid">
    <header class="job__head"><h2 class="job__name">${g.name}</h2><p>${g.line}</p></header>
    <ul class="job__cards">${g.slugs.map((slug) => html`<li>${card(slug)}</li>`)}</ul>
  </div></article>`)}
</div>
<section class="start" id="start"><div class="wrap">
  <header class="head"><h2 class="huge">Not sure? Start from the problem.</h2></header>
  <ul class="said">${c.problems.map((p) => html`<li><a href="${p.href}"><span class="said__words">${p.said}</span><span class="said__why">${p.why}</span><span class="said__go said__go--${c.groupOf(p.href.split('/').pop()).id}">${p.start}</span></a></li>`)}</ul>
</div></section>
${closing({ title: 'Tell us what is not working.' })}`;
  return shell({
    path: '/services',
    title: 'Services: marketing, video, websites and web apps | Vednity',
    description: 'SEO, Google and Meta ads, video production, YouTube growth, social media, websites, web apps and branding for businesses in India and worldwide.',
    body,
    data: [schema.trail([{ name: 'Home', path: '/' }, { name: 'Services', path: '/services' }])],
  });
}

function service(slug) {
  const s = c.bySlug(slug);
  if (!s) return null;
  const g = c.groupOf(slug);
  const inWork = c.work.parts.find((part) => part.service === slug);
  const others = g.slugs.filter((other) => other !== slug);
  const next = c.groups[(c.groups.indexOf(g) + 1) % c.groups.length].slugs[0];
  const body = html`
<section class="svc-head svc-head--${g.id}">
  ${lightSet(slug, 'svc-head__set')}
  <div class="wrap svc-head__copy">
    <p class="crumb"><a href="/services">Services</a><span aria-hidden="true">/</span><span>${s.name}</span></p>
    <h1 class="mega mega--page">${s.promise}</h1>
    <p class="lead">${s.intro}</p>
    <div class="btnrow"><a class="btn btn--big" href="/contact?need=${encodeURIComponent(s.need_label).replace(/%20/g, '+')}">Ask about ${s.mention}</a><a class="btn btn--big btn--line" href="/check">Check my website</a></div>
  </div>
</section>
<section class="does does--${g.id}"><div class="wrap does__grid">
  ${s.blocks.map((b) => html`<div class="does__block"><h2 class="big">${b.title}</h2><ul class="ticks">${b.items.map((item) => html`<li>${icons.pass}<span>${item}</span></li>`)}</ul></div>`)}
</div></section>
<section class="terms"><div class="wrap terms__grid">
  <div><h2 class="big">What you hear from us</h2><ul class="plain">${s.report.map((item) => html`<li>${item}</li>`)}</ul></div>
  <div><h2 class="big">What we need from you</h2><ul class="plain">${s.need.map((item) => html`<li>${item}</li>`)}</ul></div>
  <div><h2 class="big">How long it takes</h2><p>${s.timeline}</p></div>
</div></section>
${inWork ? html`<section class="case case--${inWork.id}"><div class="wrap case__grid">
  <div class="case__copy"><h2 class="huge">A sample: ${inWork.title.toLowerCase()}</h2><p>${inWork.text}</p><p>Kairi Pop is a brand we invented to show our work.</p><a class="link" href="/work#${inWork.id}">See the whole campaign</a></div>
  ${samples[inWork.id]()}
</div></section>` : ''}
<section class="ask ask--single"><div class="wrap"><h2 class="big">Asked about ${s.mention}</h2>${faqList(s.faqs, 0)}</div></section>
<section class="more"><div class="wrap"><h2 class="big">Works well with</h2><ul class="job__cards">${[...others, next].map((other) => html`<li>${card(other)}</li>`)}</ul></div></section>
${closing()}`;
  return shell({
    path: `/services/${slug}`,
    title: s.metaTitle,
    description: s.metaDescription,
    body,
    data: [schema.service(s), schema.faq(s.faqs), schema.trail([{ name: 'Home', path: '/' }, { name: 'Services', path: '/services' }, { name: s.name, path: `/services/${slug}` }])],
  });
}

module.exports = { index, service };
