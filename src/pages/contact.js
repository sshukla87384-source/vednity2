'use strict';
const { html, site, icons, WA, openNow } = require('../ui/parts');
const { leadForm } = require('../ui/forms');
const { shell } = require('../ui/layout');
const schema = require('../ui/schema');

function contact({ errors = {}, values = {} } = {}) {
  const body = html`
<section class="talk"><div class="wrap talk__grid">
  <div class="talk__copy"><h1 class="mega mega--page">Start a project.</h1>
    <p class="lead">Tell us what you need in a few lines. A person reads it and replies within ${site.replyTime}, wherever you are.</p>
    <ul class="ways">
      <li><a href="${WA.general}" rel="noopener">${icons.whatsapp}<span>WhatsApp<b>${site.phoneDisplay}</b></span></a></li>
      <li><a href="tel:${site.phoneLink}"><span>Call<b>${site.phoneDisplay}</b></span></a></li>
      <li><a href="mailto:${site.email}"><span>Email<b>${site.email}</b></span></a></li>
      <li><a href="/vednity.vcf" download="Vednity.vcf"><span>Keep our number<b>Save to contacts</b></span></a></li>
    </ul>
    <p class="talk__hours">${site.hours}${openNow()}</p>
    <p class="fine">Office: ${site.city}, ${site.region} ${site.postalCode}, India. We work remotely with clients anywhere and shoot on location across India.</p></div>
  ${leadForm({ errors, values, button: 'Send it' })}
</div></section>`;
  return shell({
    path: '/contact',
    title: 'Start a project | Contact Vednity',
    description: 'Tell us what you need: ads, SEO, a film, a website or a web app. WhatsApp, call, email or send the form. We reply within one working day.',
    body,
    data: [schema.trail([{ name: 'Home', path: '/' }, { name: 'Contact', path: '/contact' }])],
  });
}

function thanks() {
  const body = html`<section class="page-head page-head--tall"><div class="wrap"><h1 class="mega mega--page">Got it. Thank you.</h1>
  <p class="lead">A person will reply within ${site.replyTime}. If it is urgent, WhatsApp reaches us fastest.</p>
  <div class="btnrow"><a class="btn btn--big" href="${WA.general}" rel="noopener">${icons.whatsapp}WhatsApp us</a><a class="btn btn--big btn--line" href="/work">See sample work</a></div></div></section>`;
  return shell({ path: '/thanks', title: 'Enquiry sent | Vednity', description: 'Your enquiry has reached Vednity.', body, noindex: true });
}

module.exports = { contact, thanks };
