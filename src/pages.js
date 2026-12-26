'use strict';
/**
 * Page renderers. Each returns a complete HTML document as a string.
 */
const { html, raw } = require('./html');
const { site, whatsappLink } = require('./config');
const { shell, icons, asset, faqData, breadcrumbData, openNow } = require('./layout');
const c = require('./content');

const WA_GENERAL = whatsappLink('Hi Vednity, I would like to talk about my marketing.');
const WA_NO_SITE = whatsappLink('Hi Vednity, I do not have a website yet. Here is what my business does:');

const rupees = (n) => `₹${Math.round(n).toLocaleString('en-IN')}`;
const cap = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const inWords = (n) => ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'][n] || String(n);

/* ---------- Shared pieces ---------- */

function memoRow({ label, value, status }) {
  return html`<li class="memo__row memo__row--${status || 'plain'}"><span class="memo__label">${label}</span><span class="memo__dots" aria-hidden="true"></span><span class="memo__value">${value}</span>${status ? html`<span class="memo__mark">${icons[status]}</span>` : ''}</li>`;
}

/** The website-check slip. Server-rendered with the example; the script swaps in real results. */
function checkMemo() {
  const ex = c.exampleCheck;
  return html`
<div class="pad">
  <figure class="memo memo--check memo--example" data-memo>
    <figcaption class="memo__head">
      <span class="memo__title">Website check</span>
      <span class="memo__site" data-memo-site>${ex.site}</span>
      <span class="stamp" data-memo-stamp>Example</span>
    </figcaption>
    <ul class="memo__rows" data-memo-rows>
      ${ex.rows.map(memoRow)}
    </ul>
    <div class="memo__foot">
      <p class="memo__total"><span>Passed</span><strong data-memo-total>${ex.total}</strong></p>
      <p class="memo__note" data-memo-note>${ex.note}</p>
    </div>
  </figure>
</div>`;
}

function checkForm({ id, label, compare = false }) {
  const field = html`<input class="field" id="${id}" name="url" type="text" inputmode="url" autocomplete="url" autocapitalize="none" spellcheck="false" placeholder="yourbusiness.com" required>`;
  const button = html`<button class="btn btn--ink" type="submit" data-busy-label="Checking">Check my website</button>`;
  return html`
<form class="checkform" action="/check" method="get" data-check-form novalidate>
  <label class="checkform__label" for="${id}">${label}</label>
  ${compare ? html`${field}
  <label class="checkform__label checkform__label--second" for="${id}-rival">A competitor's website <span class="formrow__optional">optional</span></label>
  <div class="checkform__row">
    <input class="field" id="${id}-rival" name="rival" type="text" inputmode="url" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="theirbusiness.com">
    ${button}
  </div>` : html`<div class="checkform__row">
    ${field}
    ${button}
  </div>`}
  <p class="checkform__status" data-check-status role="status"></p>
  <p class="checkform__hint">About 10 seconds. No sign-up. <a href="${WA_NO_SITE}" rel="noopener">No website yet? Tell us on WhatsApp.</a></p>
</form>`;
}

/** What appears under the slip once a real check has finished. */
function resultAfter({ auditHref, compareLink = false }) {
  return html`
<div class="result" data-memo-after hidden>
  <p class="hero__after">Want a person to go through the rest? <a href="${auditHref}" data-audit-link>Ask for the full audit, free.</a></p>
  <div class="result__actions">
    <a class="btn btn--small btn--plain" href="https://wa.me/" target="_blank" rel="noopener" data-share-wa>Send on WhatsApp</a>
    <button class="btn btn--small btn--plain" type="button" data-print-result>Print or save as PDF</button>
    <button class="btn btn--small btn--plain" type="button" data-copy-link>Copy link</button>
    ${compareLink ? html`<a class="btn btn--small btn--plain" href="/check" data-compare-link>Compare with a competitor</a>` : ''}
  </div>
  <p class="result__status" data-result-status role="status"></p>
</div>`;
}

function leadForm({ heading, need = '', button = 'Send enquiry', compact = false, values = {} }) {
  const v = (key) => String(values[key] || '').slice(0, 2000);
  const chosen = v('need') || need;
  return html`
<form class="leadform${compact ? ' leadform--compact' : ''}" action="/contact" method="post" data-lead-form novalidate>
  ${heading ? html`<h2 class="leadform__title">${heading}</h2>` : ''}
  <div class="leadform__grid">
    <div class="formrow">
      <label for="lead-name">Your name</label>
      <input class="field" id="lead-name" name="name" type="text" autocomplete="name" required maxlength="80" value="${v('name')}">
      <p class="formrow__error" data-error-for="name"></p>
    </div>
    <div class="formrow">
      <label for="lead-phone">Phone or WhatsApp number</label>
      <input class="field" id="lead-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" required maxlength="24" value="${v('phone')}">
      <p class="formrow__error" data-error-for="phone"></p>
    </div>
    <div class="formrow">
      <label for="lead-email">Email <span class="formrow__optional">if you prefer it</span></label>
      <input class="field" id="lead-email" name="email" type="email" autocomplete="email" maxlength="120" value="${v('email')}">
      <p class="formrow__error" data-error-for="email"></p>
    </div>
    <div class="formrow">
      <label for="lead-business">Business name or website <span class="formrow__optional">optional</span></label>
      <input class="field" id="lead-business" name="business" type="text" autocomplete="organization" maxlength="140" value="${v('business')}">
    </div>
    <div class="formrow">
      <label for="lead-need">What do you need?</label>
      <select class="field" id="lead-need" name="need">
        ${c.needs.map((item) => html`<option${item === chosen ? raw(' selected') : ''}>${item}</option>`)}
      </select>
    </div>
    <div class="formrow formrow--wide">
      <label for="lead-message">Anything we should know <span class="formrow__optional">optional</span></label>
      <textarea class="field" id="lead-message" name="message" rows="4" maxlength="2000">${v('message')}</textarea>
    </div>
  </div>
  <div class="formrow formrow--trap" aria-hidden="true">
    <label for="lead-ref">Leave this box empty</label>
    <input id="lead-ref" name="ref_code" type="text" tabindex="-1" autocomplete="off">
  </div>
  <input type="hidden" name="t" value="" data-form-token>
  <input type="hidden" name="checked_site" value="" data-checked-site>
  <input type="hidden" name="checked_score" value="" data-checked-score>
  <div class="leadform__actions">
    <button class="btn btn--ink" type="submit" data-busy-label="Sending">${button}</button>
    <p class="leadform__privacy">We use this only to reply to you. <a href="/privacy">Privacy</a></p>
  </div>
  <p class="leadform__status" data-lead-status role="status"></p>
</form>`;
}

function faqList(items, openIndex = -1) {
  return html`<div class="faq">${items.map((item, index) => html`<details class="faq__item"${index === openIndex ? raw(' open') : ''}><summary>${item.q}</summary><p>${item.a}</p></details>`)}</div>`;
}

function closing({ title = 'Find out where your marketing money goes.' } = {}) {
  return html`
<section class="sheet sheet--ink closing">
  <div class="wrap closing__grid">
    <div class="closing__head">
      ${icons.seal}
      <h2 class="title title--big">${title}</h2>
    </div>
    <div class="closing__side">
      <p>Start with the free check. If it finds something worth fixing, a person will go through the rest with you.</p>
      <div class="btnrow">
        <a class="btn btn--yellow" href="/check">Check my website</a>
        <a class="btn btn--onink" href="${WA_GENERAL}" rel="noopener">WhatsApp us</a>
      </div>
      <p class="closing__reach"><a href="tel:${site.phoneLink}">${site.phoneDisplay}</a><br><a href="mailto:${site.email}">${site.email}</a></p>
      ${openNow()}
    </div>
  </div>
</section>`;
}

/** The 21-second brand film. It has no sound, so what it says is also written beside it. */
function filmSection({ title, text }) {
  return html`
<section class="sheet sheet--ink" id="film">
  <div class="wrap film">
    <div class="film__copy">
      <h2 class="title">${title}</h2>
      <p>${text}</p>
      <p class="film__said">No sound. On screen: “Where did the money go?”, a report full of numbers and no sales, the statement we send instead, and “Every marketing rupee, written down.”</p>
    </div>
    <div class="pad pad--quiet film__frame">
      <video class="film__video" controls playsinline preload="none" poster="${asset('img/film-poster.jpg')}" width="720" height="1280" aria-label="Vednity brand film, 21 seconds, no sound">
        <source src="${asset('video/vednity-film.mp4')}" type="video/mp4">
      </video>
    </div>
  </div>
</section>`;
}

/* ---------- Statement (the calculator on the home page) ---------- */

const STATEMENT_DEFAULTS = { budget: 30000, cpc: 18, enquiry: 4, close: 20, sale: 8000 };

function statementMaths({ budget, cpc, enquiry, close, sale }) {
  const clicks = budget / cpc;
  const enquiries = clicks * (enquiry / 100);
  const customers = enquiries * (close / 100);
  const sales = customers * sale;
  return {
    clicks: Math.round(clicks),
    enquiries: Math.round(enquiries),
    perEnquiry: enquiries >= 0.5 ? budget / enquiries : 0,
    customers: Math.round(customers),
    sales,
    back: budget ? sales / budget : 0,
  };
}

function statementVerdict(back) {
  if (back < 1) return 'Losing money. We would pause this and fix the page before spending more.';
  if (back < 2) return 'Roughly break-even once costs are counted. Fix before scaling.';
  if (back < 4) return 'Healthy. Worth growing, slowly.';
  return 'Strong on paper. Check the enquiry numbers are real before celebrating.';
}

function statementSection() {
  const d = STATEMENT_DEFAULTS;
  const m = statementMaths(d);
  const dial = (name, label, min, max, step, value, shown) => html`
      <div class="dial">
        <label for="dial-${name}">${label}</label>
        <output class="dial__value" for="dial-${name}" data-dial-out="${name}">${shown}</output>
        <input id="dial-${name}" name="${name}" type="range" min="${min}" max="${max}" step="${step}" value="${value}">
      </div>`;
  return html`
<section class="sheet sheet--yellow" id="statement">
  <div class="wrap">
    <header class="sheet__head">
      <h2 class="title">A month, written down.</h2>
      <p class="hindi" lang="hi">${c.hindi.statement}</p>
    </header>
    <div class="statement">
      <div class="statement__dials">
        <p class="statement__intro">This is the statement you would get from us at the end of every month. These numbers are made up. Move the sliders until they look like your business.</p>
        <form data-statement-form>
          ${dial('budget', 'Monthly ad budget', 5000, 300000, 1000, d.budget, rupees(d.budget))}
          ${dial('cpc', 'Cost of one click', 2, 150, 1, d.cpc, rupees(d.cpc))}
          ${dial('enquiry', 'Visitors who enquire', 0.5, 15, 0.5, d.enquiry, `${d.enquiry} in 100`)}
          ${dial('close', 'Enquiries that buy', 2, 60, 1, d.close, `${d.close} in 100`)}
          ${dial('sale', 'Average sale', 500, 200000, 500, d.sale, rupees(d.sale))}
        </form>
      </div>
      <div class="pad pad--quiet">
        <figure class="memo memo--statement" aria-live="polite">
          <figcaption class="memo__head">
            <span class="memo__title">Statement for the month</span>
            <span class="stamp">Example</span>
          </figcaption>
          <ul class="memo__rows">
            <li class="memo__row"><span class="memo__label">Ad spend, paid direct by you</span><span class="memo__dots" aria-hidden="true"></span><span class="memo__value" data-s="budget">${rupees(d.budget)}</span></li>
            <li class="memo__row"><span class="memo__label">Clicks to your website</span><span class="memo__dots" aria-hidden="true"></span><span class="memo__value" data-s="clicks">${m.clicks.toLocaleString('en-IN')}</span></li>
            <li class="memo__row"><span class="memo__label">Enquiries: calls, forms, WhatsApp</span><span class="memo__dots" aria-hidden="true"></span><span class="memo__value" data-s="enquiries">${m.enquiries.toLocaleString('en-IN')}</span></li>
            <li class="memo__row"><span class="memo__label">Cost of each enquiry</span><span class="memo__dots" aria-hidden="true"></span><span class="memo__value" data-s="perEnquiry">${rupees(m.perEnquiry)}</span></li>
            <li class="memo__row"><span class="memo__label">New customers</span><span class="memo__dots" aria-hidden="true"></span><span class="memo__value" data-s="customers">${m.customers.toLocaleString('en-IN')}</span></li>
            <li class="memo__row"><span class="memo__label">Sales from those customers</span><span class="memo__dots" aria-hidden="true"></span><span class="memo__value" data-s="sales">${rupees(m.sales)}</span></li>
          </ul>
          <div class="memo__foot">
            <p class="memo__total"><span>Back for every ₹1 spent</span><strong data-s="back">₹${m.back.toFixed(2)}</strong></p>
            <p class="memo__note" data-s="verdict">${statementVerdict(m.back)}</p>
          </div>
        </figure>
      </div>
    </div>
    <div class="statement__after">
      <div class="btnrow">
        <a class="btn btn--ink" href="${whatsappLink('Hi Vednity, I tried the statement on your website and would like a real estimate for my business.')}" rel="noopener" data-statement-wa>Send these numbers on WhatsApp</a>
        <a class="btn btn--plain" href="/contact">Ask for a real estimate</a>
      </div>
      <p class="smallprint">An estimate, not a promise. Real click costs and enquiry rates depend on your market, your trade and your website. We measure yours in the first month.</p>
    </div>
  </div>
</section>`;
}

/* ---------- Home ---------- */

const costQuestion = {
  q: 'What does it cost?',
  a: 'The website check and the full audit are free. After the audit you get a written monthly quote for exactly the work your business needs. Nothing starts until you agree to it, and it runs month to month. Your ad budget is separate: it goes straight from you to Google or Meta, and you can see every rupee in your own account.',
};

function home() {
  const body = html`
<section class="sheet hero">
  <div class="wrap hero__grid">
    <div class="hero__copy">
      <h1 class="display"><span class="display__line">Every marketing rupee,</span> <span class="display__line">written down.</span></h1>
      <p class="hindi hero__hindi" lang="hi">${c.hindi.hero}</p>
      <p class="lead">Vednity is a digital marketing agency for businesses across India and abroad. We run your search, ads, social media, video and website, and at the end of every month you get one page that says what was spent and what came back.</p>
      ${checkForm({ id: 'hero-url', label: 'Start with a free check of your website' })}
      <ul class="assurances">
        <li>The audit is free</li>
        <li>Work runs month to month</li>
        <li>Every account stays in your name</li>
      </ul>
    </div>
    <div class="hero__memo">
      <p class="printhead">Website check by Vednity. Run yours free at ${site.domain}/check</p>
      ${checkMemo()}
      ${resultAfter({ auditHref: '/contact?need=Full+audit', compareLink: true })}
    </div>
  </div>
</section>

<section class="sheet" id="services">
  <div class="wrap">
    <header class="sheet__head">
      <h2 class="title">${cap(inWords(c.services.length))} things we do, and what each one reports back.</h2>
    </header>
    <table class="ratecard">
      <thead>
        <tr><th scope="col">What we do</th><th scope="col">What it is for</th><th scope="col">On your statement</th></tr>
      </thead>
      <tbody>
        ${c.services.map((s) => html`<tr>
          <th scope="row"><a class="ratecard__link" href="/services/${s.slug}">${s.name}</a></th>
          <td data-label="What it is for">${s.purpose}</td>
          <td data-label="On your statement">${s.reports}</td>
        </tr>`)}
      </tbody>
    </table>
  </div>
</section>

<section class="sheet sheet--ink" id="where">
  <div class="wrap where">
    <div class="where__copy">
      <h2 class="title title--big">We work wherever you are.</h2>
      <p class="hindi" lang="hi">${c.hindi.footer}</p>
      <p>Most of our work needs a clear brief and a good connection, not a meeting room. So we work with businesses across India and abroad, and we travel when a camera has to.</p>
    </div>
    <div class="pad pad--quiet">
      <figure class="memo">
        <figcaption class="memo__head"><span class="memo__title">Where the work is done</span></figcaption>
        <ul class="memo__rows">
          ${c.whereLines.map((line) => memoRow({ label: line.label, value: line.value }))}
        </ul>
      </figure>
    </div>
  </div>
</section>

${statementSection()}

<section class="sheet" id="first-90-days">
  <div class="wrap">
    <header class="sheet__head">
      <h2 class="title">The first 90 days.</h2>
      <p class="hindi" lang="hi">${c.hindi.steps}</p>
    </header>
    <ol class="steps">
      ${c.steps.map((step) => html`<li class="step"><p class="step__when">${step.when}</p><h3 class="step__title">${step.title}</h3><p class="step__text">${step.text}</p></li>`)}
    </ol>
  </div>
</section>

<section class="sheet sheet--pink" id="wont">
  <div class="wrap">
    <header class="sheet__head">
      <h2 class="title">Six things we will not do.</h2>
      <p class="hindi" lang="hi">${c.hindi.wonts}</p>
    </header>
    <ul class="wonts">
      ${c.wonts.map((item) => html`<li class="wont">${icons.cross}<div><h3 class="wont__title">${item.title}</h3><p class="wont__text">${item.text}</p></div></li>`)}
    </ul>
  </div>
</section>

<section class="sheet" id="who">
  <div class="wrap note">
    <div class="note__body">
      <h2 class="title">Who you will be talking to.</h2>
      ${c.founderNote.map((para) => html`<p class="note__para">${para}</p>`)}
      <p class="note__sign"><span class="note__signature">${site.founder}</span><span class="note__role">Founder, Vednity</span></p>
    </div>
    <dl class="facts">
      <div><dt>We work with</dt><dd>${site.serves}</dd></div>
      <div><dt>Office</dt><dd>${site.city}, ${site.region}</dd></div>
      <div><dt>We reply within</dt><dd>${cap(site.replyTime)}</dd></div>
      <div><dt>We speak</dt><dd>Hindi and English</dd></div>
      <div><dt>Hours</dt><dd>${site.hours}${openNow()}</dd></div>
    </dl>
  </div>
</section>

<section class="sheet" id="questions">
  <div class="wrap">
    <header class="sheet__head">
      <h2 class="title">Questions people ask before they call.</h2>
    </header>
    <div class="asked">
      ${faqList([costQuestion, ...c.faqs], 0)}
      <div class="pad pad--quiet asked__card">
        <figure class="memo memo--cost">
          <figcaption class="memo__head"><span class="memo__title">Rate card</span></figcaption>
          <ul class="memo__rows">
            ${c.costLines.map((line) => memoRow({ label: line.label, value: line.value }))}
          </ul>
        </figure>
      </div>
    </div>
  </div>
</section>

${closing()}`;

  return shell({
    path: '/',
    title: 'Vednity | Digital marketing agency, India and worldwide',
    description: 'SEO, ads, social media, video, websites and web apps for businesses in India and abroad. Every month, one page says what was spent and what came back.',
    body,
    data: [faqData([costQuestion, ...c.faqs])],
  });
}

/* ---------- Services ---------- */

function servicesIndex() {
  const body = html`
<section class="sheet pagehead">
  <div class="wrap">
    <h1 class="display display--page">What we do.</h1>
    <p class="hindi" lang="hi">${c.hindi.services}</p>
    <p class="lead">${cap(inWords(c.services.length))} kinds of work. Each one has a job to do for your business and a line on your statement that shows whether it did it.</p>
  </div>
</section>
<div class="sheet sheet--flush">
  <div class="wrap">
    <table class="ratecard">
      <thead>
        <tr><th scope="col">What we do</th><th scope="col">What it is for</th><th scope="col">On your statement</th></tr>
      </thead>
      <tbody>
        ${c.services.map((s) => html`<tr>
          <th scope="row"><a class="ratecard__link" href="/services/${s.slug}">${s.name}</a></th>
          <td data-label="What it is for">${s.purpose}</td>
          <td data-label="On your statement">${s.reports}</td>
        </tr>`)}
      </tbody>
    </table>
  </div>
</div>
<section class="sheet sheet--yellow" id="start">
  <div class="wrap">
    <header class="sheet__head">
      <h2 class="title">Not sure where to start? Start from the problem.</h2>
    </header>
    <ul class="symptoms">
      ${c.problems.map((item) => html`<li class="symptom">
        <p class="symptom__said">“${item.said}”</p>
        <div>
          <h3 class="symptom__start"><a href="${item.href}">${item.start}</a></h3>
          <p class="symptom__why">${item.why}</p>
        </div>
      </li>`)}
    </ul>
    <div class="btnrow btnrow--spaced">
      <a class="btn btn--ink" href="/check">Check my website</a>
      <a class="btn btn--plain" href="/contact?need=Full+audit">Ask for the full audit</a>
    </div>
  </div>
</section>
${closing()}`;
  return shell({
    path: '/services',
    title: 'Digital marketing, video and web services | Vednity',
    description: 'SEO, Google Ads, Meta Ads, social media, video, YouTube growth, websites and branding. Each has a job to do and a line on your statement.',
    body,
    data: [breadcrumbData([{ name: 'Home', path: '/' }, { name: 'Services', path: '/services' }])],
  });
}

function servicePage(slug) {
  const s = c.services.find((item) => item.slug === slug);
  if (!s) return null;
  const others = c.services.filter((item) => item.slug !== slug);
  const body = html`
<section class="sheet pagehead">
  <div class="wrap">
    <p class="crumbs"><a href="/services">Services</a> / ${s.longName}</p>
    <h1 class="display display--page">${s.promise}</h1>
    <p class="lead">${s.intro}</p>
  </div>
</section>
<section class="sheet sheet--flush">
  <div class="wrap service">
    <div class="service__main">
      ${s.blocks.map((block) => html`
      <div class="service__block">
        <h2 class="subtitle">${block.title}</h2>
        <ul class="ticks">${block.items.map((item) => html`<li>${item}</li>`)}</ul>
      </div>`)}
      <div class="service__block">
        <h2 class="subtitle">What we need from you</h2>
        <ul class="ticks ticks--plain">${s.need.map((item) => html`<li>${item}</li>`)}</ul>
      </div>
      <div class="service__block">
        <h2 class="subtitle">An honest timeline</h2>
        <p>${s.timeline}</p>
      </div>
    </div>
    <aside class="service__side">
      <div class="pad pad--quiet">
        <figure class="memo memo--cost">
          <figcaption class="memo__head"><span class="memo__title">On your statement</span></figcaption>
          <ul class="memo__list">${s.statement.map((item) => html`<li>${item}</li>`)}</ul>
        </figure>
      </div>
    </aside>
  </div>
</section>
${s.slug === 'video-production' ? filmSection({ title: 'The film we made for ourselves.', text: 'Twenty-one seconds, written and animated to say one thing. Yours would say your one thing, in every size your ads need.' }) : ''}
<section class="sheet sheet--pink">
  <div class="wrap">
    <header class="sheet__head"><h2 class="title">Asked about ${s.mention}.</h2></header>
    ${faqList(s.faqs)}
    <div class="btnrow btnrow--spaced">
      <a class="btn btn--ink" href="/contact?need=${encodeURIComponent(s.need_label)}">Talk to us about ${s.mention}</a>
      <a class="btn btn--plain" href="/check">Check my website first</a>
    </div>
  </div>
</section>
<section class="sheet">
  <div class="wrap">
    <header class="sheet__head"><h2 class="title">The other ${inWords(others.length)}.</h2></header>
    <ul class="others">
      ${others.map((o) => html`<li><a href="/services/${o.slug}"><span class="others__name">${o.name}</span><span class="others__what">${o.purpose}</span></a></li>`)}
    </ul>
  </div>
</section>
${closing()}`;
  return shell({
    path: `/services/${s.slug}`,
    title: s.metaTitle,
    description: s.metaDescription,
    body,
    data: [
      {
        '@context': 'https://schema.org',
        '@type': 'Service',
        name: s.longName,
        serviceType: s.longName,
        description: s.metaDescription,
        provider: { '@id': `${site.origin}/#business` },
        areaServed: [{ '@type': 'Country', name: 'India' }, 'Worldwide'],
        url: `${site.origin}/services/${s.slug}`,
      },
      faqData(s.faqs),
      breadcrumbData([{ name: 'Home', path: '/' }, { name: 'Services', path: '/services' }, { name: s.longName, path: `/services/${s.slug}` }]),
    ],
  });
}


/* ---------- Check ---------- */

function check() {
  const body = html`
<section class="sheet hero hero--check">
  <div class="wrap hero__grid">
    <div class="hero__copy">
      <h1 class="display display--page">Check your website.</h1>
      <p class="hindi hero__hindi" lang="hi">${c.hindi.check}</p>
      <p class="lead">Type your address. In about ten seconds you will see twelve things that decide whether your site brings enquiries or loses them. Add a competitor and you will see the two side by side.</p>
      ${checkForm({ id: 'check-url', label: 'Your website address', compare: true })}
      <noscript><p class="notice">The check needs JavaScript. If it is switched off, message us on WhatsApp and a person will check your site instead.</p></noscript>
    </div>
    <div class="hero__memo">
      <p class="printhead">Website check by Vednity. Run yours free at ${site.domain}/check</p>
      ${checkMemo()}
      ${resultAfter({ auditHref: '#audit' })}
    </div>
  </div>
</section>
<section class="sheet sheet--pink" data-versus hidden>
  <div class="wrap">
    <header class="sheet__head"><h2 class="title">You against them.</h2></header>
    <table class="versus">
      <thead><tr><th scope="col">Check</th><th scope="col"><span class="versus__who">Your website</span><span data-versus-you></span></th><th scope="col"><span class="versus__who">Their website</span><span data-versus-them></span></th></tr></thead>
      <tbody data-versus-rows></tbody>
      <tfoot><tr><th scope="row">Passed</th><td data-versus-you-total></td><td data-versus-them-total></td></tr></tfoot>
    </table>
    <p class="versus__verdict" data-versus-verdict></p>
  </div>
</section>
<section class="sheet" data-fixes hidden>
  <div class="wrap">
    <header class="sheet__head"><h2 class="title">What to fix, in order.</h2></header>
    <ol class="fixes" data-fixes-list></ol>
  </div>
</section>
<section class="sheet sheet--yellow">
  <div class="wrap">
    <header class="sheet__head"><h2 class="title">What the check looks at, and why it matters.</h2></header>
    <dl class="glossary">
      ${c.checkExplainers.map((item) => html`<div><dt>${item.label}</dt><dd>${item.why}</dd></div>`)}
    </dl>
  </div>
</section>
<section class="sheet" id="audit">
  <div class="wrap audit">
    <div class="audit__copy">
      <h2 class="title">What a person adds.</h2>
      <p>A machine can read your page. It cannot tell you why a competitor gets the calls and you do not. The full audit is done by someone on our team and is free.</p>
      <ul class="ticks">${c.auditAdds.map((item) => html`<li>${item}</li>`)}</ul>
    </div>
    <div class="audit__form">
      ${leadForm({ heading: 'Ask for the full audit', need: 'Full audit', button: 'Request my audit', compact: true })}
    </div>
  </div>
</section>`;
  return shell({
    path: '/check',
    title: 'Free website check | Vednity',
    description: 'Type your website address and see in ten seconds how it does on twelve things that bring enquiries. Add a competitor to compare. Free, no sign-up.',
    body,
    data: [breadcrumbData([{ name: 'Home', path: '/' }, { name: 'Free website check', path: '/check' }])],
  });
}

/* ---------- About ---------- */

function about() {
  const body = html`
<section class="sheet pagehead">
  <div class="wrap">
    <h1 class="display display--page">An agency that keeps accounts.</h1>
    <p class="hindi" lang="hi">${c.hindi.about}</p>
    <p class="lead">Vednity is a team of strategists, designers, film-makers, developers and media buyers, working with businesses across India and abroad. We started from a single belief, that marketing should be measurable.</p>
  </div>
</section>
<div class="sheet sheet--flush">
  <div class="wrap prose prose--wide">
    <p class="prose__big">So we work the way a careful shopkeeper keeps books. Before we spend, we check. While we spend, we count. At the end of the month we write it down and show you.</p>
  </div>
</div>
<section class="sheet sheet--yellow">
  <div class="wrap">
    <header class="sheet__head"><h2 class="title">Three habits.</h2></header>
    <ol class="steps steps--three">
      <li class="step"><p class="step__when">First</p><h3 class="step__title">Look before spending.</h3><p class="step__text">Every engagement starts with an audit of what you already have. We quote after it, because before it we would be guessing.</p></li>
      <li class="step"><p class="step__when">Always</p><h3 class="step__title">Count everything.</h3><p class="step__text">Tracking is set up properly from the first day: calls, forms, WhatsApp clicks. If it is not counted, it does not go on the statement.</p></li>
      <li class="step"><p class="step__when">Every month</p><h3 class="step__title">Say it plainly.</h3><p class="step__text">One page, plain language, one person you can call about it. Good news and bad news get the same size type.</p></li>
    </ol>
  </div>
</section>
${filmSection({ title: 'Vednity in 21 seconds.', text: 'One question, one report that dodges it, and the page we send instead.' })}
<section class="sheet">
  <div class="wrap note">
    <div class="note__body">
      <h2 class="title">From the founder.</h2>
      ${c.founderNote.map((para) => html`<p class="note__para">${para}</p>`)}
      <p class="note__sign"><span class="note__signature">${site.founder}</span><span class="note__role">Founder, Vednity</span></p>
    </div>
    <dl class="facts">
      <div><dt>We work with</dt><dd>${site.serves}</dd></div>
      <div><dt>Office</dt><dd>${site.city}, ${site.region} ${site.postalCode}</dd></div>
      <div><dt>We reply within</dt><dd>${cap(site.replyTime)}</dd></div>
      <div><dt>We speak</dt><dd>Hindi and English</dd></div>
      <div><dt>Hours</dt><dd>${site.hours}${openNow()}</dd></div>
    </dl>
  </div>
</section>
<section class="sheet sheet--pink">
  <div class="wrap">
    <header class="sheet__head">
      <h2 class="title">Six things we will not do.</h2>
      <p class="hindi" lang="hi">${c.hindi.wonts}</p>
    </header>
    <ul class="wonts">
      ${c.wonts.map((item) => html`<li class="wont">${icons.cross}<div><h3 class="wont__title">${item.title}</h3><p class="wont__text">${item.text}</p></div></li>`)}
    </ul>
  </div>
</section>
${closing({ title: 'Ask us for the hisaab.' })}`;
  return shell({
    path: '/about',
    title: 'About Vednity | Digital marketing agency',
    description: 'A digital marketing team that audits before it spends and reports every month in one plain page, for businesses across India and abroad.',
    body,
    data: [breadcrumbData([{ name: 'Home', path: '/' }, { name: 'About', path: '/about' }])],
  });
}

/* ---------- Contact ---------- */

function contact({ need = '', errors = null, values = null } = {}) {
  const chosen = c.needs.includes(need) ? need : '';
  const body = html`
<section class="sheet pagehead">
  <div class="wrap">
    <h1 class="display display--page">Talk to us.</h1>
    <p class="hindi" lang="hi">${c.hindi.contact}</p>
    <p class="lead">WhatsApp is fastest. Wherever you are and whichever way you write, a person replies within ${site.replyTime}.</p>
  </div>
</section>
<div class="sheet sheet--flush">
  <div class="wrap contact">
    <div class="contact__ways">
      <a class="way" href="${WA_GENERAL}" rel="noopener"><span class="way__label">WhatsApp</span><span class="way__value">${site.phoneDisplay}</span></a>
      <a class="way" href="tel:${site.phoneLink}"><span class="way__label">Call</span><span class="way__value">${site.phoneDisplay}</span></a>
      <a class="way" href="mailto:${site.email}"><span class="way__label">Email</span><span class="way__value">${site.email}</span></a>
      <div class="way way--static"><span class="way__label">Office</span><span class="way__value">${site.city}, ${site.region} ${site.postalCode}</span><span class="way__extra">${site.hours}</span>${openNow()}</div>
      <div class="way way--static"><span class="way__label">Where we work</span><span class="way__value">India and worldwide</span><span class="way__extra">Remote work for clients anywhere. Shoots on location anywhere in India.</span></div>
      <a class="way" href="/vednity.vcf" download="Vednity.vcf"><span class="way__label">Keep our number</span><span class="way__value">Save Vednity to your contacts</span></a>
    </div>
    <div class="contact__form">
      ${errors ? html`<p class="notice notice--error" role="alert">${Object.values(errors)[0]}</p>` : ''}
      ${leadForm({ heading: 'Or write to us here', need: chosen, values: values || {} })}
    </div>
  </div>
</div>`;
  return shell({
    path: '/contact',
    title: 'Contact Vednity | WhatsApp, phone and email',
    description: `Talk to Vednity on WhatsApp, by phone or by email. A person replies within ${site.replyTime}.`,
    body,
    data: [breadcrumbData([{ name: 'Home', path: '/' }, { name: 'Contact', path: '/contact' }])],
  });
}

function thanks() {
  const body = html`
<section class="sheet pagehead">
  <div class="wrap">
    <h1 class="display display--page">Enquiry sent.</h1>
    <p class="lead">A person will reply within ${site.replyTime}. If it is urgent, WhatsApp reaches us fastest.</p>
    <div class="btnrow">
      <a class="btn btn--yellow" href="${WA_GENERAL}" rel="noopener">WhatsApp us</a>
      <a class="btn btn--plain" href="/">Back to the home page</a>
    </div>
  </div>
</section>`;
  return shell({ path: '/thanks', title: 'Enquiry sent | Vednity', description: 'Your enquiry has reached Vednity.', body, noindex: true });
}

/* ---------- Legal and errors ---------- */

const slugify = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function legalPage(slug) {
  const doc = c.legal.pages.find((page) => page.slug === slug);
  if (!doc) return null;
  const sections = [...doc.sections, { title: 'Contact', contact: true }];
  const body = html`
<section class="sheet pagehead">
  <div class="wrap">
    <h1 class="display display--page">${doc.heading}</h1>
    <p class="lead">${doc.intro}</p>
    <p class="smallprint">Last updated ${c.legal.updated}.</p>
  </div>
</section>
<div class="sheet sheet--flush">
  <div class="wrap legal">
    <nav class="legal__index" aria-label="On this page">
      <p class="legal__label">On this page</p>
      <ol>
        ${sections.map((section) => html`<li><a href="#${slugify(section.title)}">${section.title}</a></li>`)}
      </ol>
    </nav>
    <div class="legal__body">
      ${sections.map((section) => html`
      <section class="legal__section" id="${slugify(section.title)}">
        <h2 class="subtitle">${section.title}</h2>
        ${(section.body || []).map((para) => html`<p>${para}</p>`)}
        ${section.list ? html`<ul class="ticks ticks--plain">${section.list.map((item) => html`<li>${item}</li>`)}</ul>` : ''}
        ${(section.after || []).map((para) => html`<p>${para}</p>`)}
        ${section.reset ? html`<p><button class="btn btn--plain btn--small" type="button" data-consent-reset>Clear my choice</button> <span class="legal__status" data-consent-reset-status role="status"></span></p>` : ''}
        ${section.contact ? html`<p>Vednity, ${site.city}, ${site.region} ${site.postalCode}, India.<br>Email <a href="mailto:${site.email}">${site.email}</a><br>Phone and WhatsApp <a href="tel:${site.phoneLink}">${site.phoneDisplay}</a>, ${site.hours}.</p>` : ''}
      </section>`)}
    </div>
  </div>
</div>
<section class="sheet">
  <div class="wrap">
    <header class="sheet__head"><h2 class="title">The other policies.</h2></header>
    <ul class="others">
      ${c.legal.pages.filter((page) => page.slug !== slug).map((page) => html`<li><a href="/${page.slug}"><span class="others__name">${page.nav}</span><span class="others__what">${page.intro}</span></a></li>`)}
    </ul>
  </div>
</section>`;
  return shell({
    path: `/${doc.slug}`,
    title: doc.metaTitle,
    description: doc.metaDescription,
    body,
    data: [breadcrumbData([{ name: 'Home', path: '/' }, { name: doc.nav, path: `/${doc.slug}` }])],
  });
}

function notFound() {
  const body = html`
<section class="sheet pagehead pagehead--lost">
  <div class="wrap">
    ${icons.seal}
    <h1 class="display display--page">This page is not in our books.</h1>
    <p class="lead">The address may be old or mistyped. These are the pages people usually want.</p>
    <div class="btnrow">
      <a class="btn btn--ink" href="/">Home</a>
      <a class="btn btn--plain" href="/services">Services</a>
      <a class="btn btn--plain" href="/check">Free website check</a>
      <a class="btn btn--plain" href="/contact">Contact</a>
    </div>
  </div>
</section>`;
  return shell({ path: '/404', title: 'Page not found | Vednity', description: 'That page does not exist.', body, noindex: true });
}

function serverError() {
  const body = html`
<section class="sheet pagehead">
  <div class="wrap">
    <h1 class="display display--page">Something broke on our side.</h1>
    <p class="lead">It is not your connection. Try again in a minute, or reach us directly.</p>
    <div class="btnrow">
      <a class="btn btn--yellow" href="${WA_GENERAL}" rel="noopener">WhatsApp us</a>
      <a class="btn btn--plain" href="/">Home</a>
    </div>
  </div>
</section>`;
  return shell({ path: '/500', title: 'Something broke | Vednity', description: 'An error occurred.', body, noindex: true });
}

const legalSlugs = () => c.legal.pages.map((page) => page.slug);
const sitemapPaths = () => ['/', '/services', ...c.services.map((s) => `/services/${s.slug}`), '/check', '/about', '/contact', ...legalSlugs().map((slug) => `/${slug}`)];

module.exports = {
  home, servicesIndex, servicePage, check, about, contact, thanks, legalPage, legalSlugs, notFound, serverError, sitemapPaths,
  STATEMENT_DEFAULTS,
};
