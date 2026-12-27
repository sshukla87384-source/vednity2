'use strict';
const { html, icons, site, c, picture, lightSet, loop, faqList, card, clientWork, closing, whatsappLink } = require('../ui/parts');
const projects = require('../features/projects');
const { checkForm, scoreCard, resultActions } = require('../ui/forms');
const { shell } = require('../ui/layout');
const schema = require('../ui/schema');

const slider = (id, label, value) => html`<div class="dial"><label for="r-${id}">${label}</label><output for="r-${id}" data-r-out="${id}">${value}</output><input id="r-${id}" type="range" min="0" max="100" value="40" data-r-in="${id}"></div>`;
const line = (key, label, value) => html`<div class="sum__line"><dt>${label}</dt><dd data-r="${key}">${value}</dd></div>`;

const report = () => html`
<section class="money" id="report" data-report>
  <div class="wrap">
    <header class="head"><h2 class="huge">See what your money could bring back.</h2>
      <p class="lead">Every month you get one page like this. Move the sliders until it looks like your business.</p></header>
    <div class="money__grid">
      <div class="money__dials">
        <label class="label" for="r-currency">Currency</label>
        <select class="field field--select" id="r-currency" data-r-currency><option value="INR">Indian rupee ₹</option><option value="USD">US dollar $</option><option value="EUR">Euro €</option><option value="GBP">British pound £</option><option value="AED">UAE dirham</option></select>
        ${slider('budget', 'Ad budget a month', '₹30,000')}
        ${slider('click', 'Cost of one click', '₹18')}
        ${slider('enquire', 'Visitors who enquire', '4 in 100')}
        ${slider('buy', 'Enquiries that buy', '20 in 100')}
        ${slider('sale', 'Average sale', '₹8,000')}
      </div>
      <figure class="sum">
        <figcaption class="sum__head"><span>Your month</span><span class="tag tag--dark">Example</span></figcaption>
        <p class="sum__back"><span data-r="back">₹3.56</span> back for every <span data-r="unit">₹1</span> spent on ads</p>
        <div class="crowd"><svg class="crowd__dots" viewBox="0 0 200 50" aria-hidden="true" data-r-dots></svg>
          <p class="crowd__key"><span class="key key--visit">Out of 100 visitors</span><span class="key key--ask"><b data-r="ask100">4</b> enquire</span><span class="key key--buy"><b data-r="buy100">0.8</b> buy</span></p></div>
        <dl class="sum__lines">
          ${line('clicks', 'Clicks to your website', '1,667')}${line('enquiries', 'Enquiries', '67')}${line('perEnquiry', 'Cost of each enquiry', '₹450')}${line('customers', 'New customers', '13')}${line('sales', 'Sales from them', '₹1,06,667')}
        </dl>
      </figure>
    </div>
    <div class="money__foot"><a class="btn" href="${whatsappLink('Hi Vednity, I tried the calculator on your website and would like a real estimate for my business.')}" rel="noopener" data-r-share>${icons.whatsapp}Send these numbers to us</a>
      <p class="fine">An estimate, not a promise. Real costs depend on your market, your trade and your website. We measure yours in the first month.</p></div>
  </div>
</section>`;

/** Three client projects, once there are three to show. Until then, the sample campaign. */
const clientTeaser = () => html`
<section class="works works--clients" id="work">
  <div class="wrap">
    <header class="head"><h2 class="huge">${c.work.clients.title}</h2><p class="lead">${c.work.clients.lead}</p></header>
    <div class="clients__list">${projects.published().slice(0, 3).map((p) => clientWork(p, 'h3'))}</div>
    <a class="btn btn--white" href="/work">See all our work</a>
  </div>
</section>`;

const workTeaser = () => html`
<section class="works" id="work">
  <div class="wrap">
    <header class="head"><h2 class="huge">${c.work.title}</h2><p class="lead">${c.work.short}</p></header>
    <div class="wall">
      <figure class="tile tile--film">${loop('kairi-film.mp4', 'work/film-poster.webp', 720, 900, 'Sample ad film for Kairi Pop, an invented soda. No sound.')}<figcaption><a href="/services/video-production">The film</a></figcaption></figure>
      <figure class="tile tile--site">${picture('work/site-desktop.webp', 1440, 900, 'Sample website for Kairi Pop: a green can on a mango-yellow page with an order button')}<figcaption><a href="/services/websites">The website</a></figcaption></figure>
      <figure class="tile tile--app">${picture('work/app.webp', 780, 1560, 'Sample order app for Kairi Pop, showing a shop reordering crates and a delivery on its way')}<figcaption><a href="/services/web-apps">The order app</a></figcaption></figure>
      <figure class="tile tile--post">${picture('work/post-1.webp', 1080, 1080, 'Sample social post for Kairi Pop: the top of a cold can seen from above')}<figcaption><a href="/services/social-media">The posts</a></figcaption></figure>
    </div>
    <a class="btn btn--white" href="/work">See the whole campaign</a>
  </div>
</section>`;

const world = () => html`
<section class="world" data-world data-opens="${site.opens}" data-closes="${site.closes}" data-days-text="${site.daysText}">
  <div class="wrap">
    <header class="head"><h2 class="huge">We work where you work.</h2>
      <p class="lead">Websites, web apps, ads, SEO and editing are done remotely, for clients in any country. When a film needs a camera, we shoot on location anywhere in India.</p></header>
    <div class="day">
      <p class="day__now" data-world-line>Our desk is open ${site.hours}.</p>
      <div class="day__bar" data-world-bar aria-hidden="true"></div>
      <p class="day__key"><span class="key key--desk">Our desk, in your time</span><span class="key key--you">Your working day, 9 to 6</span></p>
    </div>
  </div>
</section>`;

module.exports = function home() {
  const [first, second] = c.hero.title.split(', ');
  const body = html`
<section class="hero" data-hero>
  ${lightSet('hero', 'hero__set')}
  <div class="wrap hero__copy">
    <h1 class="mega"><span class="cast" data-text="${first},">${first},</span> <span class="cast" data-text="${second}">${second}</span></h1>
    <p class="lead">${c.hero.lead}</p>
    <div class="btnrow"><a class="btn btn--big" href="/contact">Start a project</a><a class="btn btn--big btn--line" href="#check">Check my website</a></div>
  </div>
</section>

<section class="jobs" id="services">
  <div class="wrap jobs__head"><h2 class="huge">Nine services, pulling in one direction.</h2></div>
  ${c.groups.map((g) => html`<article class="job job--${g.id}"><div class="wrap job__grid">
    <header class="job__head"><h3 class="job__name">${g.name}</h3><p>${g.line}</p></header>
    <ul class="job__cards">${g.slugs.map((slug) => html`<li>${card(slug)}</li>`)}</ul>
  </div></article>`)}
</section>

${projects.published().length >= 3 ? clientTeaser() : workTeaser()}

<section class="check" id="check">
  <div class="wrap check__grid">
    <div class="check__copy"><h2 class="huge">Is your website losing you customers?</h2>
      <p class="lead">Type the address. We read the page the way Google and a hurried customer do, and tell you what to fix first.</p>
      ${checkForm({ id: 'home-url' })}</div>
    <div class="check__result">${scoreCard()}${resultActions({ auditHref: '/contact?need=Full+audit', compareLink: true })}</div>
  </div>
</section>

${report()}

<section class="plan" id="plan">
  <div class="wrap">
    <header class="head"><h2 class="huge">The first 90 days.</h2></header>
    <ol class="steps">${c.steps.map((s) => html`<li class="step"><p class="step__when">${s.when}</p><h3>${s.title}</h3><p>${s.text}</p></li>`)}</ol>
  </div>
</section>

<section class="never">
  <div class="wrap">
    <h2 class="never__title">What you will never get from us</h2>
    <div class="never__list">${c.wonts.map((w) => html`<details class="never__item" name="never"><summary><span>${w.title}</span>${icons.plus}</summary><p>${w.text}</p></details>`)}</div>
  </div>
</section>

${world()}

<section class="ask">
  <div class="wrap ask__grid">
    <div class="founder"><h2 class="big">From the founder</h2>${c.founder.map((p) => html`<p>${p}</p>`)}<p class="founder__name">${site.founder}<span>Founder, Vednity</span></p></div>
    <div><h2 class="big">Questions people ask first</h2>${faqList(c.faqs)}</div>
  </div>
</section>

${closing()}`;
  return shell({
    path: '/',
    title: 'Vednity | Marketing, video and web agency, India and worldwide',
    description: 'Ads, SEO, ad films, YouTube, social media, websites and web apps, made by one team for businesses across India and worldwide. Check your website free.',
    body,
    data: [schema.faq(c.faqs)],
  });
};
