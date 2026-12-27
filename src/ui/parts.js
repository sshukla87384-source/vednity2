'use strict';
/** Pieces shared by several pages. */
const { html, raw } = require('./html');
const icons = require('./icons');
const { asset } = require('../server/assets');
const { site, whatsappLink } = require('../config');
const c = require('../content');

// Read each time, because the number can change in the admin.
const WA = {
  get general() { return whatsappLink('Hi Vednity, I would like to talk about a project.'); },
  get noSite() { return whatsappLink('Hi Vednity, I do not have a website yet. Here is what my business does:'); },
};

/** A picture with its size written down, so the page never jumps while it loads. */
const picture = (file, width, height, alt = '', { eager = false, className = '' } = {}) => html`<img${className ? raw(` class="${className}"`) : ''} src="${asset(`img/${file}`)}" width="${width}" height="${height}" alt="${alt}"${eager ? raw(' fetchpriority="high"') : raw(' loading="lazy"')} decoding="async">`;

/** The live three-light set. `name` picks the shapes (see js/sets.js); the still shows if 3D is not available. */
const lightSet = (name, className) => {
  const wide = asset(`img/sets/${name}-wide.webp`); const tall = asset(`img/sets/${name}-tall.webp`);
  return html`<div class="${className} set" data-set="${name}" data-wide="${wide}" data-tall="${tall}" data-shapes="${asset('3d/shapes.bin')}" aria-hidden="true"><canvas></canvas><noscript><picture><source media="(min-width: 860px)" srcset="${wide}"><img src="${tall}" alt=""></picture></noscript></div>`;
};

/** A muted loop that plays while it is on screen, with a button to stop it. */
const loop = (file, poster, width, height, label) => html`<div class="loop" data-loop>
  <video src="${asset(`video/${file}`)}" poster="${asset(`img/${poster}`)}" width="${width}" height="${height}" muted loop playsinline preload="none" aria-label="${label}"></video>
  <button class="loop__toggle" type="button" data-loop-toggle aria-label="Pause the film">${icons.pause}${icons.play}</button>
</div>`;

const DAY = { Sunday: 0, Monday: 1, Tuesday: 2, Wednesday: 3, Thursday: 4, Friday: 5, Saturday: 6 };
/** Filled in by the script: whether a call would be answered right now. */
const openNow = () => html`<span class="hours" data-hours data-days="${site.openDays.map((d) => DAY[d]).join(',')}" data-opens="${site.opens}" data-closes="${site.closes}" hidden></span>`;

const faqList = (items, open = -1) => html`<div class="faq">
  ${items.map((item, i) => html`<details class="faq__item"${i === open ? raw(' open') : ''}><summary><span>${item.q}</span>${icons.plus}</summary><p>${item.a}</p></details>`)}
</div>`;

const card = (slug) => {
  const s = c.bySlug(slug);
  return html`<a class="card" href="/services/${s.slug}">
    ${picture(`services/${s.slug}.webp`, 720, 720, '', { className: 'card__image' })}
    <span class="card__name">${s.name}</span>
    <span class="card__text">${s.purpose}</span>
  </a>`;
};

/** Names the place a link leads to, so nobody is surprised. */
const seeIt = (url) => {
  const host = new URL(url).hostname.replace(/^www\./, '');
  if (/youtu\.?be/.test(host)) return 'Watch on YouTube';
  if (/instagram/.test(host)) return 'See it on Instagram';
  return `Visit ${host}`;
};
/** A real client project, added in the admin. */
const clientWork = (p, heading = 'h2') => html`<article class="client">
  <img src="/media/${p.image.file}" width="${p.image.width}" height="${p.image.height}" alt="${p.title}, for ${p.client}" loading="lazy" decoding="async">
  <div class="client__copy">${raw(`<${heading}>`)}${p.client}${raw(`</${heading}>`)}<p class="client__title">${p.title}</p>${p.text ? html`<p>${p.text}</p>` : ''}
    <ul class="client__tags">${p.services.map((slug) => html`<li><a class="tag" href="/services/${slug}">${c.bySlug(slug).name}</a></li>`)}</ul>
    ${p.url ? html`<a class="link" href="${p.url}" target="_blank" rel="noopener">${seeIt(p.url)}</a>` : ''}</div>
</article>`;

const closing = ({ title = 'What are you trying to sell?', text = 'Tell us in one message. A person replies within one working day with what we would do first.' } = {}) => html`
<section class="closing">
  ${lightSet('closing', 'closing__set')}
  <div class="wrap closing__copy">
    <h2 class="huge">${title}</h2>
    <p class="lead">${text}</p>
    <div class="btnrow">
      <a class="btn" href="/contact">Start a project</a>
      <a class="btn btn--line" href="${WA.general}" rel="noopener">${icons.whatsapp}WhatsApp us</a>
    </div>
    ${openNow()}
  </div>
</section>`;

module.exports = { html, raw, icons, asset, site, c, WA, whatsappLink, picture, lightSet, loop, openNow, faqList, card, clientWork, closing };
