'use strict';
/** The list of enquiries, and one enquiry. */
const { html, raw, icons, shell, token, input } = require('./shell');
const { STAGES, unread } = require('../features/leads');
const { phoneDigits } = require('../features/details');
const { site } = require('../config');
const when = require('./when');
const thread = require('../ui/thread');

const stageOf = (id) => STAGES.find((s) => s.id === id) || STAGES[0];
const firstName = (lead) => { const name = lead.name.split(/\s+/)[0]; return name.charAt(0).toUpperCase() + name.slice(1); };
const chat = (lead) => (lead.phone ? `https://wa.me/${phoneDigits(lead.phone)}?text=${encodeURIComponent(`Hi ${firstName(lead)}, this is ${site.founder.split(' ')[0]} from Vednity. Thank you for writing to us${lead.need && lead.need !== 'Not sure yet' ? ` about ${lead.need}` : ''}.`)}` : '');

const VIEWS = [{ id: 'open', label: 'Open' }, ...STAGES.slice(2), { id: 'all', label: 'All' }, { id: 'spam', label: 'Spam' }];
const inView = (lead, view) => view === 'all' || (view === 'open' ? ['new', 'talking'].includes(lead.stage) || unread(lead, 'owner') : lead.stage === view);
const found = (lead, words) => { const text = [lead.name, lead.phone, lead.phone.replace(/\D/g, ''), lead.email, lead.business, lead.need, lead.message, lead.note].join(' ').toLowerCase(); return words.toLowerCase().split(/\s+/).every((word) => text.includes(word)); };

function list({ leads, spam, view, query, notice, mailReady, durable, csrf }) {
  const fresh = leads.filter((l) => l.stage === 'new').length;
  const pool = view === 'spam' ? spam : leads.filter((l) => query || inView(l, view));
  const shown = query ? pool.filter((l) => found(l, query)) : pool;
  const count = (id) => (id === 'spam' ? spam.length : leads.filter((l) => inView(l, id)).length);
  const empty = query ? `Nothing matches "${query}".`
    : { open: leads.length ? 'Nothing is waiting for an answer.' : 'No enquiries yet. When someone fills in the form on your website, it appears here.', won: 'Mark an enquiry as won and it moves here.', done: 'Work you have delivered moves here.', lost: 'Enquiries you close move here.', all: 'No enquiries yet.', spam: 'Nothing was filtered.' }[view];
  const body = html`<header class="title"><h1 class="huge">Enquiries</h1>${leads.length ? html`<a class="link" href="/admin/enquiries.csv">Download for Excel</a>` : ''}</header>
${durable ? '' : html`<p class="notice notice--bad">The server is keeping enquiries in a temporary place, so an update to the site could clear them. Download them, and tell your developer.</p>`}
${mailReady ? '' : html`<p class="notice notice--ask">New enquiries appear here, but no copy is emailed to you yet. <a href="/admin/site#email">Set up the email</a></p>`}
${leads.length + spam.length ? html`<nav class="views" aria-label="Show"><ul>${VIEWS.map((v) => html`<li><a href="/admin${v.id === 'open' ? '' : `?view=${v.id}`}"${!query && v.id === view ? raw(' aria-current="page"') : ''}>${v.label} <span>${count(v.id)}</span></a></li>`)}</ul></nav>
<form class="find" method="get" action="/admin" role="search">${view === 'spam' ? html`<input type="hidden" name="view" value="spam">` : ''}<label class="only-read" for="q">Search enquiries</label><input class="field" id="q" name="q" type="search" value="${query}" placeholder="Name, phone or a word they used"><button class="btn btn--line" type="submit">Search</button></form>` : ''}
${shown.length ? html`<ul class="leads">${shown.map((l) => html`<li class="lead-row${l.stage === 'new' && !l.isSpam ? ' is-new' : ''}">
  <a class="lead-row__open" href="/admin/enquiries/${l.id}"><span class="lead-row__top"><b>${l.name}</b><time datetime="${l.at}">${when.short(l.at)}</time></span>
    <span class="lead-row__need">${l.need}${l.business ? `, ${l.business}` : ''}</span>
    ${l.message || l.note ? html`<span class="lead-row__text">${l.note || l.message}</span>` : ''}
    ${l.isSpam ? '' : html`<span class="marks"><span class="stage stage--${l.stage}">${stageOf(l.stage).label}</span>${unread(l, 'owner') ? html`<span class="stage stage--wrote">New message</span>` : ''}</span>`}</a>
  ${l.phone && !l.isSpam ? html`<a class="lead-row__chat" href="${chat(l)}" target="_blank" rel="noopener" aria-label="Reply to ${l.name} on WhatsApp">${icons.whatsapp}</a>` : ''}
</li>`)}</ul>` : html`<p class="empty big">${empty}</p>`}
${view === 'spam' && spam.length && !query ? html`<form method="post" action="/admin/spam/erase" data-sure="Erase everything in spam? This cannot be undone.">${token(csrf)}<button class="btn btn--line" type="submit">Erase all spam</button></form>` : ''}`;
  return shell({ title: 'Enquiries', tab: 'enquiries', body, notice, fresh });
}

function one({ lead, person, messages = [], notice, fresh, csrf }) {
  const fact = (name, value) => (value ? html`<div><dt>${name}</dt><dd>${value}</dd></div>` : '');
  const checked = /^https?:\/\//i.test(lead.checkedSite || '') ? html`<a href="${lead.checkedSite}" target="_blank" rel="noopener noreferrer">${lead.checkedSite.replace(/^https?:\/\/|\/$/g, '')}</a>, ${lead.checkedScore || 'no score'}` : '';
  const body = html`<p class="back"><a href="/admin${lead.isSpam ? '?view=spam' : ''}">All ${lead.isSpam ? 'spam' : 'enquiries'}</a></p>
<header class="title title--lead"><h1 class="huge">${lead.name}</h1><p>${lead.need}</p></header>
<div class="reply">
  ${lead.phone ? html`<a class="btn btn--big btn--wa" href="${chat(lead)}" target="_blank" rel="noopener">${icons.whatsapp}WhatsApp</a><a class="btn btn--big" href="tel:+${phoneDigits(lead.phone)}">Call</a>` : ''}
  ${lead.email ? html`<a class="btn btn--big btn--line" href="mailto:${lead.email}?subject=${encodeURIComponent('Your enquiry to Vednity')}">Email</a>` : ''}
</div>
<div class="split">
  <div>${lead.message ? html`<p class="said">${lead.message}</p>` : html`<p class="fine">No message was written.</p>`}
    <dl class="facts">${fact('Phone', lead.phone)}${fact('Email', lead.email)}${fact('Business', lead.business)}${fact('When', lead.when)}${fact('Budget', lead.budget)}${fact('Website check', checked)}${fact('Received', when.full(lead.at))}${fact('Sent from', lead.page === '/account/new' ? 'Their account' : lead.page)}${lead.isSpam ? fact('Why it was filtered', (lead.spam || []).join(', ')) : ''}</dl></div>
  ${lead.isSpam ? html`<section class="panel"><h2>Is this a real person?</h2><p>Move it and it joins your enquiries.</p><form method="post" action="/admin/enquiries/${lead.id}/restore">${token(csrf)}<button class="btn" type="submit">Not spam</button></form></section>`
    : html`<form class="panel" method="post" action="/admin/enquiries/${lead.id}">${token(csrf)}
    <fieldset class="stages"><legend class="label">Where is this one?</legend>${STAGES.map((s) => html`<label class="chip chip--${s.id}"><input type="radio" name="stage" value="${s.id}"${s.id === lead.stage ? raw(' checked') : ''}><span>${s.label}</span></label>`)}</fieldset>
    <div class="row-field"><label class="label" for="note">Your note <span class="label__note">only you see this</span></label><textarea class="field" id="note" name="note" rows="4" maxlength="4000" placeholder="What you agreed, when to call back">${lead.note}</textarea></div>
    <button class="btn" type="submit" data-busy="Saving">Save</button></form>`}
</div>
${person ? html`<section class="talkbox" id="price"><h2 class="big">Price</h2>${lead.quote ? html`<p class="price__sum">${lead.quote.amount}</p><p class="said">${lead.quote.covers}</p><p class="notice${lead.quote.agreed ? '' : ' notice--ask'}">${lead.quote.agreed ? `${firstName({ name: person.name })} said yes on ${when.full(lead.quote.agreed)}.` : `Sent ${when.full(lead.quote.at)}. No answer yet.`}</p>` : html`<p class="fine">${firstName({ name: person.name })} sees it in the account, gets an email, and can say yes with one tap.</p>`}
<details class="fold"${lead.quote ? '' : raw(' open')}><summary><span><b>${lead.quote ? 'Send a new price' : 'Write a price'}</b></span>${icons.plus}</summary><div class="fold__in"><form class="stack" method="post" action="/admin/enquiries/${lead.id}/price">${token(csrf)}
  ${input({ name: 'amount', label: 'Amount', value: lead.quote ? lead.quote.amount : '', attrs: 'maxlength="40" required autocomplete="off" placeholder="₹45,000 or ₹12,000 a month"' })}
  <div class="row-field"><label class="label" for="f-covers">What it covers</label><textarea class="field" id="f-covers" name="covers" rows="5" maxlength="1500" required placeholder="What they get, by when, the advance, and what is not included">${lead.quote ? lead.quote.covers : ''}</textarea></div>
  <button class="btn" type="submit" data-busy="Sending">Send the price</button></form></div></details></section>
<div class="talkbox">${thread({ messages, side: 'owner', them: firstName({ name: person.name }), action: `/admin/enquiries/${lead.id}/say`, csrf, empty: `${firstName({ name: person.name })} has an account and sees what you write here.` })}<p class="fine"><a href="/admin/clients/${person.id}">Open ${firstName({ name: person.name })}'s account</a></p></div>` : ''}
<form class="erase" method="post" action="/admin/enquiries/${lead.id}/erase" data-sure="Erase this enquiry? This cannot be undone.">${token(csrf)}<button class="link" type="submit">Erase this enquiry</button></form>`;
  return shell({ title: lead.name, tab: 'enquiries', body, notice, fresh });
}

/** Opens in Excel as it is. A cell that Excel would run as a formula gets a quote mark in front. */
function csv(leads) {
  const cell = (value) => { let text = String(value || ''); if (/^[=@\t\r]/.test(text) || (/^[+-]/.test(text) && !/^\+?[\d\s()-]+$/.test(text))) text = `'${text}`; return `"${text.replace(/"/g, '""')}"`; };
  const head = ['Received (India time)', 'Stage', 'Name', 'Phone', 'Email', 'Business', 'Needs', 'Message', 'Your note', 'Website checked', 'Score'];
  const rows = leads.map((l) => [when.stamp(l.at), stageOf(l.stage).label, l.name, l.phone, l.email, l.business, l.need, l.message, l.note, l.checkedSite, l.checkedScore]);
  return `\ufeff${[head, ...rows].map((row) => row.map(cell).join(',')).join('\r\n')}\r\n`;
}

module.exports = { list, one, csv, VIEWS };
