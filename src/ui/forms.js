'use strict';
/** The website check form and result, and the enquiry form. Both work without JavaScript where they can. */
const { html, raw, icons, c, WA, site } = require('./parts');

function checkForm({ id, compare = false }) {
  const attrs = raw('type="text" inputmode="url" autocapitalize="none" spellcheck="false"');
  return html`<form class="check__form" action="/check" method="get" data-check-form novalidate>
  <label class="label" for="${id}">Your website address</label>
  <input class="field" id="${id}" name="url" ${attrs} autocomplete="url" placeholder="yourbusiness.com" required>
  ${compare ? html`<label class="label" for="${id}-rival">A competitor to compare with <span class="label__note">optional</span></label>
  <input class="field" id="${id}-rival" name="rival" ${attrs} autocomplete="off" placeholder="theirbusiness.com">` : ''}
  <button class="btn" type="submit" data-busy="Checking">Check my website</button>
  <p class="check__status" data-check-status role="status"></p>
  <p class="fine">Free, no sign-up, about ten seconds. <a href="${WA.noSite}" rel="noopener">No website yet?</a></p>
</form>`;
}

/** The result: a ring with one segment per check, and the checks listed under it. */
function scoreCard() {
  const e = c.example;
  return html`<figure class="score" data-score>
  <figcaption class="score__head"><span class="score__site" data-score-site>${e.site}</span><span class="tag" data-score-tag>Example</span></figcaption>
  <div class="score__top">
    <svg class="ring" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true" data-score-ring></svg>
    <p class="score__count"><strong data-score-count>${e.passed}</strong> of <span data-score-total>${e.total}</span> passed</p>
    <p class="score__note" data-score-note>${e.note}</p>
  </div>
  <ul class="score__rows" data-score-rows>
    ${e.rows.map((row) => html`<li class="row row--${row.status}"><span class="row__mark">${icons[row.status]}</span><span class="row__label">${row.label}</span><span class="row__value">${row.value}</span></li>`)}
  </ul>
</figure>`;
}

const resultActions = ({ auditHref, compareLink = false }) => html`<div class="after" data-after hidden>
  <a class="btn" href="${auditHref}" data-audit-link>Get the full audit, free</a>
  <a class="btn btn--line" href="https://wa.me/" target="_blank" rel="noopener" data-share-wa>${icons.whatsapp}Share</a>
  <button class="btn btn--line" type="button" data-copy-link>Copy link</button>
  <button class="btn btn--line" type="button" data-print-result>Print</button>
  ${compareLink ? html`<a class="btn btn--line" href="/check" data-compare-link>Compare with a competitor</a>` : ''}
  <p class="check__status" data-result-status role="status"></p>
</div>`;

function leadForm({ need = [], button = 'Send', values = {}, errors = {} } = {}) {
  const v = (key) => (typeof values[key] === 'string' ? values[key].slice(0, 2000) : '');
  const chosen = [].concat(values.need || need);
  const error = (key) => html`<p class="error" id="error-${key}" data-error-for="${key}">${errors[key] || ''}</p>`;
  const bad = (key) => raw(errors[key] ? ` aria-invalid="true" aria-describedby="error-${key}"` : ` aria-describedby="error-${key}"`);
  return html`<form class="lead-form" action="/contact" method="post" data-lead-form novalidate>
  ${Object.keys(errors).length ? html`<p class="alert" role="alert">${errors.form || 'Check the boxes marked below and send again.'}</p>` : ''}
  <fieldset class="chips">
    <legend class="label">What do you need? <span class="label__note">Tick as many as you like</span></legend>
    ${c.needs.map((item, i) => html`<label class="chip"><input type="checkbox" name="need" value="${item}" id="need-${i}"${chosen.includes(item) ? raw(' checked') : ''}><span>${item}</span></label>`)}
  </fieldset>
  <div class="lead-form__row"><label class="label" for="lead-message">Tell us about it <span class="label__note">optional</span></label>
    <textarea class="field" id="lead-message" name="message" rows="4" maxlength="2000" placeholder="What you sell, who buys it, and what you want to happen">${v('message')}</textarea></div>
  <div class="lead-form__row"><label class="label" for="lead-name">Your name</label>
    <input class="field" id="lead-name" name="name" type="text" autocomplete="name" required maxlength="80" value="${v('name')}"${bad('name')}>${error('name')}</div>
  <div class="lead-form__row"><label class="label" for="lead-phone">Phone or WhatsApp, with country code</label>
    <input class="field" id="lead-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="24" value="${v('phone')}"${bad('phone')}>${error('phone')}</div>
  <div class="lead-form__row"><label class="label" for="lead-email">Email <span class="label__note">if you prefer it</span></label>
    <input class="field" id="lead-email" name="email" type="email" autocomplete="email" maxlength="120" value="${v('email')}"${bad('email')}>${error('email')}</div>
  <div class="lead-form__row"><label class="label" for="lead-business">Business name or website <span class="label__note">optional</span></label>
    <input class="field" id="lead-business" name="business" type="text" autocomplete="organization" maxlength="140" value="${v('business')}"></div>
  <div class="trap" aria-hidden="true"><label for="lead-ref">Leave this box empty</label><input id="lead-ref" name="ref_code" type="text" tabindex="-1" autocomplete="off"></div>
  <input type="hidden" name="t" value="" data-form-token>
  <input type="hidden" name="checked_site" value="" data-checked-site>
  <input type="hidden" name="checked_score" value="" data-checked-score>
  <div class="lead-form__send"><button class="btn btn--big" type="submit" data-busy="Sending">${button}</button>
  <p class="fine">We reply within ${site.replyTime} and use this only to do that. <a href="/privacy">Privacy</a></p></div>
  <p class="check__status" data-lead-status role="status"></p>
</form>`;
}

module.exports = { checkForm, scoreCard, resultActions, leadForm };
