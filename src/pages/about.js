'use strict';
const { html, c, site, lightSet, openNow, closing, icons } = require('../ui/parts');
const { shell } = require('../ui/layout');
const schema = require('../ui/schema');

const habits = [
  { title: 'We look before we spend.', text: 'Every job starts with an audit of what you already have. We quote after it, because before it we would be guessing.' },
  { title: 'We count while we spend.', text: 'Calls, forms and WhatsApp clicks are tracked from the first day. If it is not counted, it does not go in the report.' },
  { title: 'We say it plainly.', text: 'One page a month, in plain words, and one person you can call about it. Bad news gets the same size type as good news.' },
];

module.exports = function about() {
  const body = html`
<section class="svc-head">
  ${lightSet('about', 'svc-head__set')}
  <div class="wrap svc-head__copy">
    <h1 class="mega mega--page">Marketers, filmmakers and developers at one table.</h1>
    <p class="lead">Most businesses hire one agency for ads, another for video and a freelancer for the website, then spend their evenings passing messages between them. Vednity is all three.</p>
    <div class="btnrow"><a class="btn btn--big" href="/contact">Start a project</a><a class="btn btn--big btn--line" href="/work">See sample work</a></div>
  </div>
</section>
<section class="habits"><div class="wrap">
  ${habits.map((h) => html`<div class="habit"><h2 class="huge">${h.title}</h2><p class="lead">${h.text}</p></div>`)}
</div></section>
<section class="ask"><div class="wrap ask__grid">
  <div class="founder"><h2 class="big">From the founder</h2>${c.founder.map((p) => html`<p>${p}</p>`)}<p class="founder__name">${site.founder}<span>Founder, Vednity</span></p></div>
  <dl class="facts">
    <div><dt>We work with</dt><dd>${site.serves}</dd></div>
    <div><dt>We shoot</dt><dd>On location, anywhere in India</dd></div>
    <div><dt>We speak</dt><dd>English and Hindi</dd></div>
    <div><dt>We reply within</dt><dd>One working day</dd></div>
    <div><dt>Desk hours</dt><dd>${site.hours}${openNow()}</dd></div>
    <div><dt>Office</dt><dd>${site.city}, ${site.region} ${site.postalCode}, India</dd></div>
  </dl>
</div></section>
<section class="never"><div class="wrap">
  <h2 class="never__title">What you will never get from us</h2>
  <div class="never__list">${c.wonts.map((w) => html`<details class="never__item" name="never"><summary><span>${w.title}</span>${icons.plus}</summary><p>${w.text}</p></details>`)}</div>
</div></section>
${closing()}`;
  return shell({
    path: '/about',
    title: 'About Vednity | One team for ads, films and websites',
    description: 'Marketers, filmmakers and developers working as one team for businesses across India and worldwide. We audit before we spend and report every month.',
    body,
    data: [schema.trail([{ name: 'Home', path: '/' }, { name: 'About', path: '/about' }])],
  });
};
