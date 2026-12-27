'use strict';
const { html, picture, loop } = require('./parts');

/** What each part of the sample campaign looks like, by its id in content/work.js. */
module.exports = {
  film: () => html`<div class="case__film">${loop('kairi-film.mp4', 'work/film-poster.webp', 720, 900, 'Sample ad film for Kairi Pop. No sound.')}</div>`,
  website: () => html`<div class="case__site">${picture('work/site-desktop.webp', 1440, 900, 'The Kairi Pop website on a computer', { className: 'case__desk' })}${picture('work/site-mobile.webp', 780, 1560, 'The Kairi Pop website on a phone', { className: 'case__phone' })}</div>`,
  app: () => html`<div class="case__app">${picture('work/app.webp', 780, 1560, 'The Kairi Pop order app: reorder screen', { className: 'case__phone' })}${picture('work/app-2.webp', 780, 1560, 'The Kairi Pop order app: delivery on its way', { className: 'case__phone' })}</div>`,
  posts: () => html`<div class="case__posts">${[1, 2, 3].map((n) => picture(`work/post-${n}.webp`, 1080, 1080, ['The top of a cold can, seen from above', 'Fat yellow letters on a green can, covered in drops', 'The can between raw mangoes'][n - 1]))}</div>`,
  search: () => html`<div class="case__search"><p class="query"><span>khatta cold drink near me</span></p><div class="result"><p class="result__ad">Sponsored</p><p class="result__from">kairipop.example</p><p class="result__title">Raw mango soda, cold, in 30 minutes</p><p class="result__text">Raw mango, chilli, a pinch of salt. Six cans for ₹299. Order from the shop nearest you.</p></div></div>`,
  can: () => html`<div class="case__can">${picture('work/can.webp', 1600, 1000, 'The Kairi Pop can standing between raw mangoes on a mango-yellow set')}</div>`,
};
