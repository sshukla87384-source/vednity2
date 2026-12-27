'use strict';
const { html, c, closing } = require('../ui/parts');
const samples = require('../ui/samples');
const { shell } = require('../ui/layout');
const schema = require('../ui/schema');

module.exports = function work() {
  const w = c.work;
  const body = html`
<section class="page-head"><div class="wrap">
  <h1 class="mega mega--page">${w.title}</h1>
  <p class="lead">${w.lead}</p>
</div></section>
<div class="cases">
  ${w.parts.map((part) => html`<section class="case case--${part.id}" id="${part.id}"><div class="wrap case__grid">
    <div class="case__copy"><h2 class="huge">${part.title}</h2><p>${part.text}</p><a class="link" href="/services/${part.service}">${c.bySlug(part.service).name}</a></div>
    ${samples[part.id]()}
  </div></section>`)}
</div>
<div class="honest"><div class="wrap"><p class="big">Kairi Pop is a sample, not a client. We made it so you can judge our work before you pay for any.</p></div></div>
${closing({ title: 'Now give us your brand.' })}`;
  return shell({
    path: '/work',
    title: 'Work: one sample brand on every screen | Vednity',
    description: 'A full sample campaign for an invented soda: can, ad film, website, order app, social posts and search ad, all made by the Vednity team.',
    body,
    data: [schema.trail([{ name: 'Home', path: '/' }, { name: 'Work', path: '/work' }])],
  });
};
